#!/bin/bash
# signature-be.sh — Phase 2: Extract Java/Spring Boot file signatures
# Extracts structural signatures (annotations, class/method declarations) without reading full code.
#
# Usage:
#   ./signature-be.sh <project-root>                                # Full scan → stdout
#   ./signature-be.sh <project-root> --layer=controller             # Single layer → stdout
#   ./signature-be.sh <project-root> --split --outdir <dir>         # Auto-split by layer → files
#
# Output:
#   Default: Structured text report to stdout
#   --split: One .md file per layer in <outdir>, plus _index.md

set -euo pipefail

PROJECT_ROOT="${1:?Usage: signature-be.sh <project-root> [--layer=...] [--split --outdir <dir>]}"
PROJECT_ROOT="$(cd "$PROJECT_ROOT" && pwd)"

LAYER="all"
SPLIT_MODE=false
OUT_DIR=""

shift
for arg in "$@"; do
  case "$arg" in
    --layer=*) LAYER="${arg#--layer=}" ;;
    --split) SPLIT_MODE=true ;;
    --outdir=*) OUT_DIR="${arg#--outdir=}" ;;
    --outdir) ;; # handled by next arg
    *) [ -z "$OUT_DIR" ] && [ "$SPLIT_MODE" = true ] && OUT_DIR="$arg" ;;
  esac
done

# Re-parse for --outdir <value> pattern
ARGS=("$@")
for ((i=0; i<${#ARGS[@]}; i++)); do
  if [ "${ARGS[$i]}" = "--outdir" ] && [ $((i+1)) -lt ${#ARGS[@]} ]; then
    OUT_DIR="${ARGS[$((i+1))]}"
  fi
done

echo "--- Scanning Java signatures (layer=$LAYER, split=$SPLIT_MODE) in $PROJECT_ROOT ..." >&2

# ============================================================
# Helper: Extract signature from a single .java file
# ============================================================
extract_java_signature() {
  local file="$1"
  local relative
  relative=$(echo "$file" | sed "s|$PROJECT_ROOT/||")
  local lines
  lines=$(wc -l < "$file" | tr -d ' ')

  # Package
  local package
  package=$(grep -m1 '^package ' "$file" 2>/dev/null | sed 's/package //;s/;//' || echo "unknown")

  # Imports (deduplicated common prefixes)
  local imports
  imports=$(grep '^import ' "$file" 2>/dev/null | sed 's/import //;s/;//' | head -30)

  # Class-level annotations
  local class_annotations
  class_annotations=$(grep -B20 'class \|interface \|enum ' "$file" 2>/dev/null \
    | grep -E '^\s*@\w+' | sed 's/^\s*//' | head -10)

  # Class declaration
  local class_decl
  class_decl=$(grep -E '^\s*(public\s+|abstract\s+|final\s+)*(class|interface|enum|record)\s+\w+' "$file" 2>/dev/null \
    | sed 's/^\s*//' | sed -E 's/\{.*$//' | head -3)

  # Detect layer/role from annotations
  local role="unknown"
  if grep -q '@RestController\|@Controller' "$file" 2>/dev/null; then
    role="controller"
  elif grep -q '@Service' "$file" 2>/dev/null; then
    role="service"
  elif grep -q '@Repository\|@Mapper' "$file" 2>/dev/null; then
    role="repository"
  elif grep -q '@Entity\|@Table' "$file" 2>/dev/null; then
    role="entity"
  elif grep -q '@Configuration\|@EnableWebSecurity' "$file" 2>/dev/null; then
    role="config"
  elif grep -q '@Component' "$file" 2>/dev/null; then
    role="component"
  elif echo "$relative" | grep -qi 'dto\|vo\|request\|response'; then
    role="dto"
  elif echo "$relative" | grep -qi 'mapper\|Mapper'; then
    role="mapper"
  fi

  # Method signatures with annotations
  local methods
  methods=$(awk '
    /^\s*@/ { ann = ann (ann ? " " : "") $0 }
    /^\s*(public|protected|private)\s+/ {
      if (match($0, /\{/)) {
        sub(/\{.*/, "", $0)
      }
      gsub(/^\s+/, "", $0)
      if (ann != "") {
        gsub(/^\s+/, "", ann)
        print ann
        ann = ""
      }
      print $0
      print ""
    }
    /^\s*[^@]/ && !/^\s*(public|protected|private)/ { ann = "" }
  ' "$file" 2>/dev/null | head -80)

  # Field declarations (for entity/dto)
  local fields=""
  if [ "$role" = "entity" ] || [ "$role" = "dto" ]; then
    fields=$(grep -E '^\s*(private|protected|public)\s+\w+\s+\w+' "$file" 2>/dev/null \
      | sed 's/^\s*//' | sed -E 's/\s*=.*$/;/' | head -30)
  fi

  # Dependency injection style
  local injection_style="none"
  if grep -q '@Autowired' "$file" 2>/dev/null; then
    if grep -q '@Autowired' "$file" 2>/dev/null | grep -q 'constructor\|public.*(' 2>/dev/null; then
      injection_style="constructor-autowired"
    else
      injection_style="field-autowired"
    fi
  fi
  if grep -q '@RequiredArgsConstructor\|@AllArgsConstructor' "$file" 2>/dev/null; then
    injection_style="lombok-constructor"
  fi
  if [ "$injection_style" = "none" ]; then
    local has_final_fields
    has_final_fields=$(grep -c 'private\s\+final\s' "$file" 2>/dev/null || echo 0)
    if [ "$has_final_fields" -gt 0 ]; then
      injection_style="constructor-manual"
    fi
  fi

  # Return type pattern (for controllers)
  local return_pattern=""
  if [ "$role" = "controller" ]; then
    return_pattern=$(grep -oE '(ResponseEntity|ResponseDTO|ApiResponse|CommonResponse|BaseResponse|Map|void|String|ModelAndView)\s*(<[^>]*>)?' "$file" 2>/dev/null \
      | sort | uniq -c | sort -rn | head -5 | sed 's/^\s*//')
  fi

  # Request mapping style
  local mapping_style=""
  if [ "$role" = "controller" ]; then
    mapping_style=$(grep -oE '@(GetMapping|PostMapping|PutMapping|DeleteMapping|PatchMapping|RequestMapping)' "$file" 2>/dev/null \
      | sort | uniq -c | sort -rn | sed 's/^\s*//' | head -5)
  fi

  # Lombok usage
  local lombok="none"
  local lombok_annotations
  lombok_annotations=$(grep -oE '@(Data|Getter|Setter|Builder|NoArgsConstructor|AllArgsConstructor|RequiredArgsConstructor|ToString|EqualsAndHashCode|Value|Slf4j|Log4j2|Log)' "$file" 2>/dev/null \
    | sort | uniq | tr '\n' ',' | sed 's/,$//')
  if [ -n "$lombok_annotations" ]; then
    lombok="$lombok_annotations"
  fi

  # Exception handling
  local exception_handling=""
  if grep -q '@ExceptionHandler\|@ControllerAdvice\|@RestControllerAdvice' "$file" 2>/dev/null; then
    exception_handling="advice"
  elif grep -q 'try\s*{' "$file" 2>/dev/null; then
    local try_count
    try_count=$(grep -c 'try\s*{' "$file" 2>/dev/null || echo 0)
    exception_handling="try-catch(${try_count})"
  fi

  # Transaction
  local transactional=""
  if grep -q '@Transactional' "$file" 2>/dev/null; then
    transactional=$(grep -c '@Transactional' "$file" 2>/dev/null || echo 0)
    transactional="@Transactional(${transactional})"
  fi

  cat <<EOF
### $relative
- **lines**: $lines
- **package**: $package
- **role**: $role
- **injection**: $injection_style
- **lombok**: $lombok
- **exception_handling**: ${exception_handling:-none}
- **transactional**: ${transactional:-none}
- **class_annotations**:
$(echo "$class_annotations" | sed 's/^/  /')
- **class_declaration**:
$(echo "$class_decl" | sed 's/^/  /')
- **methods**:
$(echo "$methods" | sed 's/^/  /')
$([ -n "$fields" ] && echo "- **fields**:" && echo "$fields" | sed 's/^/  /')
$([ -n "$return_pattern" ] && echo "- **return_types**:" && echo "$return_pattern" | sed 's/^/  /')
$([ -n "$mapping_style" ] && echo "- **mapping_style**:" && echo "$mapping_style" | sed 's/^/  /')

EOF
}

# ============================================================
# Helper: Find all Java source files
# ============================================================
find_java_files() {
  local search_path="$1"
  # Try standard Maven/Gradle structure first
  local files
  files=$(find "$search_path" \
    -path "*/src/main/java/*.java" \
    -not -path '*/target/*' \
    -not -path '*/.git/*' \
    -not -path '*/generated/*' \
    -type f 2>/dev/null | sort)

  # Fallback to all .java files
  if [ -z "$files" ]; then
    files=$(find "$search_path" -name "*.java" \
      -not -path '*/target/*' \
      -not -path '*/.git/*' \
      -not -path '*/node_modules/*' \
      -not -path '*/test/*' \
      -not -path '*/generated/*' \
      -type f 2>/dev/null | sort)
  fi

  echo "$files"
}

# ============================================================
# Helper: Filter files by layer
# ============================================================
filter_by_layer() {
  local layer="$1"
  while IFS= read -r file; do
    [ -z "$file" ] && continue
    case "$layer" in
      controller) grep -q '@RestController\|@Controller' "$file" 2>/dev/null && echo "$file" ;;
      service) grep -q '@Service' "$file" 2>/dev/null && echo "$file" ;;
      repository) grep -q '@Repository\|@Mapper' "$file" 2>/dev/null && echo "$file" ;;
      entity) grep -q '@Entity\|@Table' "$file" 2>/dev/null && echo "$file" ;;
      dto) echo "$file" | grep -qi 'dto\|vo\|request\|response' && echo "$file" ;;
      mapper) echo "$file" | grep -qi 'mapper' && echo "$file" ;;
      config) grep -q '@Configuration' "$file" 2>/dev/null && echo "$file" ;;
      all) echo "$file" ;;
    esac
  done
}

# ============================================================
# Helper: Scan files and produce report
# ============================================================
scan_java_files() {
  local files="$1"
  local label="$2"

  echo "# Backend Signature Report"
  echo ""
  echo "**Scan Path**: $PROJECT_ROOT"
  echo "**Label**: $label"
  echo "**Scan Date**: $(date +%Y-%m-%d)"
  echo ""

  local total
  total=$(echo "$files" | grep -c '.' || echo 0)
  echo "**Total Java files**: $total"
  echo ""

  # Role distribution
  declare -A role_counts
  while IFS= read -r file; do
    [ -z "$file" ] && continue
    if grep -q '@RestController\|@Controller' "$file" 2>/dev/null; then
      role_counts[controller]=$(( ${role_counts[controller]:-0} + 1 ))
    elif grep -q '@Service' "$file" 2>/dev/null; then
      role_counts[service]=$(( ${role_counts[service]:-0} + 1 ))
    elif grep -q '@Repository\|@Mapper' "$file" 2>/dev/null; then
      role_counts[repository]=$(( ${role_counts[repository]:-0} + 1 ))
    elif grep -q '@Entity\|@Table' "$file" 2>/dev/null; then
      role_counts[entity]=$(( ${role_counts[entity]:-0} + 1 ))
    fi
  done <<< "$files"

  echo "## Role Distribution"
  echo "| Role | Count |"
  echo "|------|-------|"
  for role in "${!role_counts[@]}"; do
    echo "| $role | ${role_counts[$role]} |"
  done
  echo ""

  # Extract signatures
  echo "## File Signatures"
  echo ""

  while IFS= read -r file; do
    [ -z "$file" ] && continue
    extract_java_signature "$file"
  done <<< "$files"

  echo "--- Scanned $label: Total=$total" >&2
}

# ============================================================
# SPLIT MODE: Auto-split by layer and generate per-layer reports
# ============================================================
if $SPLIT_MODE; then
  if [ -z "$OUT_DIR" ]; then
    echo "ERROR: --split requires --outdir <directory>" >&2
    exit 1
  fi

  mkdir -p "$OUT_DIR"

  echo "--- Split mode: scanning all Java files and splitting by layer..." >&2

  ALL_JAVA_FILES=$(find_java_files "$PROJECT_ROOT")
  ALL_TOTAL=$(echo "$ALL_JAVA_FILES" | grep -c '.' || echo 0)
  echo "--- Found $ALL_TOTAL Java source files total." >&2

  LAYERS=("controller" "service" "repository" "entity" "dto" "mapper" "config")
  GENERATED_FILES=""
  TOTAL_TOKENS=0
  CLASSIFIED_FILES=""

  for layer in "${LAYERS[@]}"; do
    layer_files=$(echo "$ALL_JAVA_FILES" | filter_by_layer "$layer")
    layer_count=$(echo "$layer_files" | grep -c '.' || echo 0)

    if [ "$layer_count" -eq 0 ]; then
      echo "--- Skipping layer $layer (no files)" >&2
      continue
    fi

    echo "--- Scanning layer $layer ($layer_count files)..." >&2
    OUT_FILE="$OUT_DIR/sig-be-${layer}.md"
    scan_java_files "$layer_files" "layer:$layer" > "$OUT_FILE"

    CHARS=$(wc -c < "$OUT_FILE" | tr -d ' ')
    TOKENS=$((CHARS * 10 / 35))
    TOTAL_TOKENS=$((TOTAL_TOKENS + TOKENS))

    GENERATED_FILES="$GENERATED_FILES|sig-be-${layer}.md|${layer}|${layer_count}|${TOKENS}"

    # Track classified files to find unclassified ones
    CLASSIFIED_FILES="$CLASSIFIED_FILES$layer_files"$'\n'
  done

  # Find unclassified files
  UNCLASSIFIED=$(comm -23 <(echo "$ALL_JAVA_FILES" | sort) <(echo "$CLASSIFIED_FILES" | grep -v '^$' | sort) 2>/dev/null)
  UNCLASS_COUNT=$(echo "$UNCLASSIFIED" | grep -c '.' || echo 0)

  if [ "$UNCLASS_COUNT" -gt 0 ]; then
    echo "--- Scanning unclassified files ($UNCLASS_COUNT files)..." >&2
    OUT_FILE="$OUT_DIR/sig-be-other.md"
    scan_java_files "$UNCLASSIFIED" "other (unclassified)" > "$OUT_FILE"

    CHARS=$(wc -c < "$OUT_FILE" | tr -d ' ')
    TOKENS=$((CHARS * 10 / 35))
    TOTAL_TOKENS=$((TOTAL_TOKENS + TOKENS))

    GENERATED_FILES="$GENERATED_FILES|sig-be-other.md|other|${UNCLASS_COUNT}|${TOKENS}"
  fi

  # Generate index file
  INDEX_FILE="$OUT_DIR/_index-be.md"
  cat > "$INDEX_FILE" <<INDEXEOF
# Backend Signature Scan Index

**Project Root**: $PROJECT_ROOT
**Scan Date**: $(date +%Y-%m-%d)
**Scan Mode**: split (per-layer)
**Total Java Files**: $ALL_TOTAL
**Total Estimated Tokens**: $TOTAL_TOKENS

## Generated Files

| File | Layer | File Count | Est. Tokens |
|------|-------|------------|-------------|
INDEXEOF

  echo "$GENERATED_FILES" | tr '|' '\n' | paste - - - - - | tail -n +2 | while IFS=$'\t' read -r _ file layer count tokens; do
    echo "| [$file]($file) | \`$layer\` | $count | ~$tokens |" >> "$INDEX_FILE"
  done

  cat >> "$INDEX_FILE" <<INDEXEOF

## Usage

The orchestrator should:
1. Read this index to understand the split structure.
2. Load individual sig-be-*.md files as needed (by priority or token budget).
3. Pass each file to cluster.sh, or merge multiple files before clustering.

### Recommended loading order (by typical importance):
1. Controller (sig-be-controller.md) — API entry points
2. Service (sig-be-service.md) — business logic
3. Repository (sig-be-repository.md) — data access
4. Entity (sig-be-entity.md) — data models
5. DTO (sig-be-dto.md) — data transfer objects
6. Mapper (sig-be-mapper.md) — object mapping
7. Config (sig-be-config.md) — configuration
8. Other (sig-be-other.md) — unclassified

### Merging for cluster analysis:
\`\`\`bash
# Merge specific layers before clustering
cat sig-be-controller.md sig-be-service.md > sig-be-merged.md
bash cluster.sh sig-be-merged.md --type=be
\`\`\`
INDEXEOF

  echo "" >> "$INDEX_FILE"
  echo "--- Split scan complete. Total=$ALL_TOTAL, ~$TOTAL_TOKENS tokens." >&2
  echo "Index: $INDEX_FILE" >&2

# ============================================================
# NORMAL MODE: Single report to stdout
# ============================================================
else
  ALL_JAVA_FILES=$(find_java_files "$PROJECT_ROOT")

  # Apply layer filter
  if [ "$LAYER" != "all" ]; then
    ALL_JAVA_FILES=$(echo "$ALL_JAVA_FILES" | filter_by_layer "$LAYER")
  fi

  scan_java_files "$ALL_JAVA_FILES" "layer:$LAYER"
  echo "--- Backend signature scan complete." >&2
fi
