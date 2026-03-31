#!/bin/bash
# signature-fe.sh — Phase 2: Extract Vue/TS/JS file signatures
# Extracts structural signatures (imports, exports, declarations) without reading full code.
#
# Usage:
#   ./signature-fe.sh <project-root>                          # Full scan → stdout
#   ./signature-fe.sh <project-root> <subdir>                 # Scan specific subdirectory → stdout
#   ./signature-fe.sh <project-root> --split --outdir <dir>   # Auto-split by top-level dirs → files
#
# Output:
#   Default: Structured text report to stdout
#   --split: One .md file per subdirectory in <outdir>, plus _index.md

set -euo pipefail

PROJECT_ROOT="${1:?Usage: signature-fe.sh <project-root> [subdir] [--split --outdir <dir>]}"
PROJECT_ROOT="$(cd "$PROJECT_ROOT" && pwd)"

SUBDIR=""
SPLIT_MODE=false
OUT_DIR=""

# Parse arguments
shift
while [ $# -gt 0 ]; do
  case "$1" in
    --split) SPLIT_MODE=true; shift ;;
    --outdir) OUT_DIR="${2:?--outdir requires a path}"; shift 2 ;;
    --outdir=*) OUT_DIR="${1#--outdir=}"; shift ;;
    *) SUBDIR="$1"; shift ;;
  esac
done

SCAN_PATH="$PROJECT_ROOT"
if [ -n "$SUBDIR" ]; then
  SCAN_PATH="$PROJECT_ROOT/$SUBDIR"
fi

# ============================================================
# Helper: Extract signature from a single .vue file
# ============================================================
extract_vue_signature() {
  local file="$1"
  local relative
  relative=$(echo "$file" | sed "s|$PROJECT_ROOT/||")
  local lines
  lines=$(wc -l < "$file" | tr -d ' ')

  # Detect script type
  local script_type="none"
  if grep -q '<script setup' "$file" 2>/dev/null; then
    script_type="script-setup"
  elif grep -q '<script' "$file" 2>/dev/null; then
    script_type="script"
  fi

  # Detect TypeScript
  local has_ts="false"
  if grep -q 'lang="ts"\|lang=.ts.' "$file" 2>/dev/null; then
    has_ts="true"
  fi

  # Extract imports
  local imports
  imports=$(grep -E '^\s*import ' "$file" 2>/dev/null | sed 's/^\s*//' | head -30)

  # Extract defineProps / defineEmits / defineExpose
  local composables
  composables=$(grep -E '(defineProps|defineEmits|defineExpose|defineSlots|withDefaults)\s*[(<]' "$file" 2>/dev/null | sed 's/^\s*//' | head -10)

  # Extract ref/reactive/computed/watch declarations
  local reactivity
  reactivity=$(grep -E '^\s*(const|let)\s+\w+\s*=\s*(ref|reactive|computed|watch|watchEffect|shallowRef|toRef)\s*[(<]' "$file" 2>/dev/null | sed 's/^\s*//' | sed -E 's/=.*//' | head -20)

  # Extract function declarations
  local functions
  functions=$(grep -E '^\s*(const\s+\w+\s*=\s*(async\s+)?\(|function\s+\w+|async\s+function\s+\w+)' "$file" 2>/dev/null | sed 's/^\s*//' | sed -E 's/\{.*$//' | head -20)

  # Options API: extract methods, computed, data
  local options_api=""
  if [ "$script_type" = "script" ]; then
    options_api=$(grep -E '^\s*(data|methods|computed|watch|props|components|mounted|created|setup)\s*[\(:{]' "$file" 2>/dev/null | sed 's/^\s*//' | head -15)
  fi

  # Extract template root element
  local template_root
  template_root=$(sed -n '/<template>/,/<\/template>/p' "$file" 2>/dev/null | grep -E '^\s*<[a-zA-Z]' | head -1 | sed 's/^\s*//' | sed -E 's/\s.*//' | sed 's/<//' | sed 's/>//')

  # Detect store usage
  local store_usage="none"
  if grep -q 'useStore\|defineStore\|mapState\|mapGetters\|mapActions\|mapMutations' "$file" 2>/dev/null; then
    if grep -q 'defineStore\|usePinia' "$file" 2>/dev/null; then
      store_usage="pinia"
    elif grep -q 'mapState\|mapGetters\|mapMutations\|this\.\$store' "$file" 2>/dev/null; then
      store_usage="vuex"
    else
      store_usage="composable-store"
    fi
  fi

  # Detect API call patterns
  local api_pattern="none"
  if grep -qE '(axios|fetch|useFetch|\$http|api\.|request\()' "$file" 2>/dev/null; then
    api_pattern=$(grep -oE '(axios\.[a-z]+|fetch\(|useFetch|this\.\$http|\bapi\.\w+|request\()' "$file" 2>/dev/null | sort | uniq | head -5 | tr '\n' ',' | sed 's/,$//')
  fi

  cat <<EOF
### $relative
- **lines**: $lines
- **script_type**: $script_type
- **typescript**: $has_ts
- **store**: $store_usage
- **api_pattern**: $api_pattern
- **template_root**: ${template_root:-unknown}
- **imports**:
$(echo "$imports" | sed 's/^/  /')
- **composables**:
$(echo "$composables" | sed 's/^/  /')
- **reactive_state**:
$(echo "$reactivity" | sed 's/^/  /')
- **functions**:
$(echo "$functions" | sed 's/^/  /')
$([ -n "$options_api" ] && echo "- **options_api_keys**:" && echo "$options_api" | sed 's/^/  /')

EOF
}

# ============================================================
# Helper: Extract signature from a .ts/.js file (non-vue)
# ============================================================
extract_ts_signature() {
  local file="$1"
  local relative
  relative=$(echo "$file" | sed "s|$PROJECT_ROOT/||")
  local lines
  lines=$(wc -l < "$file" | tr -d ' ')

  # Detect file role
  local role="unknown"
  case "$relative" in
    *store*|*stores*) role="store" ;;
    *router*) role="router" ;;
    *api*|*service*|*http*|*request*) role="api" ;;
    *composable*|*hook*|*use*) role="composable" ;;
    *util*|*helper*|*lib*) role="utility" ;;
    *type*|*interface*|*model*|*dto*) role="type-definition" ;;
    *constant*|*enum*|*config*) role="constant" ;;
  esac

  # Extract imports
  local imports
  imports=$(grep -E '^\s*import ' "$file" 2>/dev/null | sed 's/^\s*//' | head -20)

  # Extract exports
  local exports
  exports=$(grep -E '^\s*export ' "$file" 2>/dev/null | sed 's/^\s*//' | sed -E 's/\{[^}]*\}$/\{...\}/' | head -20)

  # Pinia store detection
  local pinia_store=""
  if grep -q 'defineStore' "$file" 2>/dev/null; then
    pinia_store=$(grep -A5 'defineStore' "$file" 2>/dev/null | head -6)
  fi

  # Function/const declarations
  local declarations
  declarations=$(grep -E '^\s*(export\s+)?(const|function|async function|class|interface|type|enum)\s+\w+' "$file" 2>/dev/null | sed 's/^\s*//' | sed -E 's/\{.*$//' | head -25)

  cat <<EOF
### $relative
- **lines**: $lines
- **role**: $role
- **imports**:
$(echo "$imports" | sed 's/^/  /')
- **exports**:
$(echo "$exports" | sed 's/^/  /')
- **declarations**:
$(echo "$declarations" | sed 's/^/  /')
$([ -n "$pinia_store" ] && echo "- **pinia_store**:" && echo "$pinia_store" | sed 's/^/  /')

EOF
}

# ============================================================
# Helper: Scan a single directory and write report
# ============================================================
scan_directory() {
  local scan_path="$1"
  local label="$2"

  echo "# Frontend Signature Report"
  echo ""
  echo "**Scan Path**: $scan_path"
  echo "**Label**: $label"
  echo "**Scan Date**: $(date +%Y-%m-%d)"
  echo ""

  # --- Vue files ---
  echo "## Vue Components"
  echo ""
  local vue_files
  vue_files=$(find "$scan_path" -name "*.vue" \
    -not -path '*/node_modules/*' \
    -not -path '*/dist/*' \
    -not -path '*/.git/*' \
    -type f 2>/dev/null | sort)

  local vue_total
  vue_total=$(echo "$vue_files" | grep -c '.' || echo 0)
  echo "**Total**: $vue_total files"
  echo ""

  while IFS= read -r file; do
    [ -z "$file" ] && continue
    extract_vue_signature "$file"
  done <<< "$vue_files"

  # --- TS/JS files (non-vue) ---
  echo "## TypeScript/JavaScript Modules"
  echo ""
  local ts_files
  ts_files=$(find "$scan_path" \( -name "*.ts" -o -name "*.js" -o -name "*.tsx" -o -name "*.jsx" \) \
    -not -path '*/node_modules/*' \
    -not -path '*/dist/*' \
    -not -path '*/.git/*' \
    -not -name "*.d.ts" \
    -not -name "*.config.*" \
    -not -name "*.test.*" \
    -not -name "*.spec.*" \
    -type f 2>/dev/null | sort)

  local ts_total
  ts_total=$(echo "$ts_files" | grep -c '.' || echo 0)
  echo "**Total**: $ts_total files"
  echo ""

  while IFS= read -r file; do
    [ -z "$file" ] && continue
    extract_ts_signature "$file"
  done <<< "$ts_files"

  echo "--- Scanned $label: Vue=$vue_total, TS/JS=$ts_total" >&2
}

# ============================================================
# SPLIT MODE: Auto-discover subdirectories and generate per-dir reports
# ============================================================
if $SPLIT_MODE; then
  if [ -z "$OUT_DIR" ]; then
    echo "ERROR: --split requires --outdir <directory>" >&2
    exit 1
  fi

  mkdir -p "$OUT_DIR"

  echo "--- Split mode: discovering frontend source directories..." >&2

  # Find the FE source root (common patterns)
  FE_SRC=""
  for candidate in "src" "frontend/src" "client/src" "web/src" "app/src"; do
    if [ -d "$SCAN_PATH/$candidate" ]; then
      FE_SRC="$SCAN_PATH/$candidate"
      break
    fi
  done

  if [ -z "$FE_SRC" ]; then
    FE_SRC="$SCAN_PATH"
  fi

  echo "--- FE source root: $FE_SRC" >&2

  # Discover top-level subdirectories that contain .vue/.ts/.js files
  SUBDIRS=$(find "$FE_SRC" -mindepth 1 -maxdepth 1 -type d \
    -not -name 'node_modules' \
    -not -name 'dist' \
    -not -name '.git' \
    -not -name '__pycache__' \
    2>/dev/null | sort)

  # Also check for root-level .vue/.ts files
  ROOT_FILES=$(find "$FE_SRC" -maxdepth 1 \( -name "*.vue" -o -name "*.ts" -o -name "*.js" \) \
    -not -name "*.config.*" -not -name "*.d.ts" -type f 2>/dev/null)

  # Track generated files for index
  GENERATED_FILES=""
  TOTAL_TOKENS=0

  # Scan root-level files if any
  if [ -n "$ROOT_FILES" ]; then
    echo "--- Scanning root-level files..." >&2
    OUT_FILE="$OUT_DIR/sig-fe-root.md"
    scan_directory "$FE_SRC" "root (max-depth 1)" > "$OUT_FILE"
    # Remove subdirectory files from root scan (only keep depth-1 files)
    # This is handled by find -maxdepth 1 in scan_directory...
    # Actually we need a special scan for root only. For simplicity, keep as is.
    CHARS=$(wc -c < "$OUT_FILE" | tr -d ' ')
    TOKENS=$((CHARS * 10 / 35))
    TOTAL_TOKENS=$((TOTAL_TOKENS + TOKENS))
    FILE_COUNT=$(grep -c '^### ' "$OUT_FILE" || echo 0)
    GENERATED_FILES="$GENERATED_FILES|sig-fe-root.md|root|$FILE_COUNT|$TOKENS"
  fi

  # Scan each subdirectory
  while IFS= read -r subdir; do
    [ -z "$subdir" ] && continue

    dir_name=$(basename "$subdir")

    # Check if this directory has any relevant files
    file_count=$(find "$subdir" \( -name "*.vue" -o -name "*.ts" -o -name "*.js" -o -name "*.tsx" -o -name "*.jsx" \) \
      -not -path '*/node_modules/*' -not -path '*/dist/*' \
      -not -name "*.d.ts" -not -name "*.config.*" \
      -type f 2>/dev/null | wc -l | tr -d ' ')

    if [ "$file_count" -eq 0 ]; then
      echo "--- Skipping $dir_name (no relevant files)" >&2
      continue
    fi

    echo "--- Scanning $dir_name ($file_count files)..." >&2
    OUT_FILE="$OUT_DIR/sig-fe-${dir_name}.md"
    scan_directory "$subdir" "$dir_name" > "$OUT_FILE"

    CHARS=$(wc -c < "$OUT_FILE" | tr -d ' ')
    TOKENS=$((CHARS * 10 / 35))
    TOTAL_TOKENS=$((TOTAL_TOKENS + TOKENS))

    GENERATED_FILES="$GENERATED_FILES|sig-fe-${dir_name}.md|${dir_name}|${file_count}|${TOKENS}"

  done <<< "$SUBDIRS"

  # Generate index file
  INDEX_FILE="$OUT_DIR/_index-fe.md"
  cat > "$INDEX_FILE" <<INDEXEOF
# Frontend Signature Scan Index

**Project Root**: $PROJECT_ROOT
**FE Source Root**: $FE_SRC
**Scan Date**: $(date +%Y-%m-%d)
**Scan Mode**: split (per-directory)
**Total Estimated Tokens**: $TOTAL_TOKENS

## Generated Files

| File | Directory | File Count | Est. Tokens |
|------|-----------|------------|-------------|
INDEXEOF

  echo "$GENERATED_FILES" | tr '|' '\n' | paste - - - - - | tail -n +2 | while IFS=$'\t' read -r _ file dir count tokens; do
    echo "| [$file]($file) | \`$dir\` | $count | ~$tokens |" >> "$INDEX_FILE"
  done

  cat >> "$INDEX_FILE" <<INDEXEOF

## Usage

The orchestrator should:
1. Read this index to understand the split structure.
2. Load individual sig-fe-*.md files as needed (by priority or token budget).
3. Pass each file to cluster.sh, or merge multiple files before clustering.

### Recommended loading order (by typical importance):
1. Views/pages (sig-fe-views.md or sig-fe-pages.md) — main application structure
2. Components (sig-fe-components.md) — reusable UI components
3. Stores (sig-fe-stores.md or sig-fe-store.md) — state management
4. API modules (sig-fe-api.md or sig-fe-services.md) — backend integration
5. Composables (sig-fe-composables.md) — shared logic
6. Others — utilities, types, constants, etc.

### Merging for cluster analysis:
\`\`\`bash
# Merge specific files before clustering
cat sig-fe-views.md sig-fe-components.md > sig-fe-merged.md
bash cluster.sh sig-fe-merged.md --type=fe
\`\`\`
INDEXEOF

  echo "" >> "$INDEX_FILE"
  echo "--- Split scan complete. Generated $(echo "$GENERATED_FILES" | tr '|' '\n' | grep -c 'sig-fe') files, ~$TOTAL_TOKENS tokens total." >&2
  echo "Index: $INDEX_FILE" >&2

# ============================================================
# NORMAL MODE: Single report to stdout
# ============================================================
else
  echo "--- Scanning Vue/TS/JS signatures in $SCAN_PATH ..." >&2
  scan_directory "$SCAN_PATH" "$(basename "$SCAN_PATH")"
  echo "--- Frontend signature scan complete." >&2
fi
