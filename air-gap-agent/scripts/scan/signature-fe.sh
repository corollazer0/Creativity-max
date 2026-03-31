#!/bin/bash
# signature-fe.sh — Phase 2: Extract Vue/TS/JS file signatures
# Extracts structural signatures (imports, exports, declarations) without reading full code.
# Usage: ./signature-fe.sh <project-root>
# Output: Structured text report to stdout

set -euo pipefail

PROJECT_ROOT="${1:?Usage: signature-fe.sh <project-root>}"
PROJECT_ROOT="$(cd "$PROJECT_ROOT" && pwd)"

# Optional filter: only scan specific subdirectory
SUBDIR="${2:-}"

SCAN_PATH="$PROJECT_ROOT"
if [ -n "$SUBDIR" ]; then
  SCAN_PATH="$PROJECT_ROOT/$SUBDIR"
fi

echo "--- Scanning Vue/TS/JS signatures in $SCAN_PATH ..." >&2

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
# Main: Scan all frontend files
# ============================================================
echo "# Frontend Signature Report"
echo ""
echo "**Scan Path**: $SCAN_PATH"
echo "**Scan Date**: $(date +%Y-%m-%d)"
echo ""

# --- Vue files ---
echo "## Vue Components"
echo ""
VUE_FILES=$(find "$SCAN_PATH" -name "*.vue" \
  -not -path '*/node_modules/*' \
  -not -path '*/dist/*' \
  -not -path '*/.git/*' \
  -type f 2>/dev/null | sort)

VUE_TOTAL=$(echo "$VUE_FILES" | grep -c '.' || echo 0)
echo "**Total**: $VUE_TOTAL files"
echo ""

while IFS= read -r file; do
  [ -z "$file" ] && continue
  extract_vue_signature "$file"
done <<< "$VUE_FILES"

# --- TS/JS files (non-vue) ---
echo "## TypeScript/JavaScript Modules"
echo ""
TS_FILES=$(find "$SCAN_PATH" \( -name "*.ts" -o -name "*.js" -o -name "*.tsx" -o -name "*.jsx" \) \
  -not -path '*/node_modules/*' \
  -not -path '*/dist/*' \
  -not -path '*/.git/*' \
  -not -name "*.d.ts" \
  -not -name "*.config.*" \
  -not -name "*.test.*" \
  -not -name "*.spec.*" \
  -type f 2>/dev/null | sort)

TS_TOTAL=$(echo "$TS_FILES" | grep -c '.' || echo 0)
echo "**Total**: $TS_TOTAL files"
echo ""

while IFS= read -r file; do
  [ -z "$file" ] && continue
  extract_ts_signature "$file"
done <<< "$TS_FILES"

echo "--- Frontend signature scan complete. Vue=$VUE_TOTAL, TS/JS=$TS_TOTAL" >&2
