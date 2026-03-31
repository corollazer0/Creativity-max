#!/bin/bash
# signature-be.sh — Phase 2: Extract Java/Spring Boot file signatures
# Extracts structural signatures (annotations, class/method declarations) without reading full code.
# Usage: ./signature-be.sh <project-root> [--layer=controller|service|repository|entity|all]
# Output: Structured text report to stdout

set -euo pipefail

PROJECT_ROOT="${1:?Usage: signature-be.sh <project-root> [--layer=controller|service|repository|entity|all]}"
PROJECT_ROOT="$(cd "$PROJECT_ROOT" && pwd)"

LAYER="all"
for arg in "$@"; do
  case "$arg" in
    --layer=*) LAYER="${arg#--layer=}" ;;
  esac
done

echo "--- Scanning Java signatures (layer=$LAYER) in $PROJECT_ROOT ..." >&2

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
  # Check for manual constructor injection (no @Autowired but has final fields + constructor)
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
# Main: Scan Java files
# ============================================================
echo "# Backend Signature Report"
echo ""
echo "**Scan Path**: $PROJECT_ROOT"
echo "**Layer Filter**: $LAYER"
echo "**Scan Date**: $(date +%Y-%m-%d)"
echo ""

# Find Java source files (exclude test, target, generated)
JAVA_FILES=$(find "$PROJECT_ROOT" \
  -path "*/src/main/java/*.java" \
  -not -path '*/target/*' \
  -not -path '*/.git/*' \
  -not -path '*/generated/*' \
  -type f 2>/dev/null | sort)

# If no standard Maven/Gradle structure, fallback to all .java files
if [ -z "$JAVA_FILES" ]; then
  JAVA_FILES=$(find "$PROJECT_ROOT" -name "*.java" \
    -not -path '*/target/*' \
    -not -path '*/.git/*' \
    -not -path '*/node_modules/*' \
    -not -path '*/test/*' \
    -not -path '*/generated/*' \
    -type f 2>/dev/null | sort)
fi

# Apply layer filter
if [ "$LAYER" != "all" ]; then
  FILTERED=""
  while IFS= read -r file; do
    [ -z "$file" ] && continue
    case "$LAYER" in
      controller)
        grep -q '@RestController\|@Controller' "$file" 2>/dev/null && FILTERED="$FILTERED$file"$'\n'
        ;;
      service)
        grep -q '@Service' "$file" 2>/dev/null && FILTERED="$FILTERED$file"$'\n'
        ;;
      repository)
        grep -q '@Repository\|@Mapper' "$file" 2>/dev/null && FILTERED="$FILTERED$file"$'\n'
        ;;
      entity)
        grep -q '@Entity\|@Table' "$file" 2>/dev/null && FILTERED="$FILTERED$file"$'\n'
        ;;
      mapper)
        echo "$file" | grep -qi 'mapper\|Mapper' && FILTERED="$FILTERED$file"$'\n'
        ;;
    esac
  done <<< "$JAVA_FILES"
  JAVA_FILES="$FILTERED"
fi

TOTAL=$(echo "$JAVA_FILES" | grep -c '.' || echo 0)
echo "**Total Java files**: $TOTAL"
echo ""

# Group by detected role
declare -A ROLE_COUNTS
while IFS= read -r file; do
  [ -z "$file" ] && continue
  if grep -q '@RestController\|@Controller' "$file" 2>/dev/null; then
    ROLE_COUNTS[controller]=$(( ${ROLE_COUNTS[controller]:-0} + 1 ))
  elif grep -q '@Service' "$file" 2>/dev/null; then
    ROLE_COUNTS[service]=$(( ${ROLE_COUNTS[service]:-0} + 1 ))
  elif grep -q '@Repository\|@Mapper' "$file" 2>/dev/null; then
    ROLE_COUNTS[repository]=$(( ${ROLE_COUNTS[repository]:-0} + 1 ))
  elif grep -q '@Entity\|@Table' "$file" 2>/dev/null; then
    ROLE_COUNTS[entity]=$(( ${ROLE_COUNTS[entity]:-0} + 1 ))
  fi
done <<< "$JAVA_FILES"

echo "## Role Distribution"
echo "| Role | Count |"
echo "|------|-------|"
for role in "${!ROLE_COUNTS[@]}"; do
  echo "| $role | ${ROLE_COUNTS[$role]} |"
done
echo ""

# Extract signatures
echo "## File Signatures"
echo ""

while IFS= read -r file; do
  [ -z "$file" ] && continue
  extract_java_signature "$file"
done <<< "$JAVA_FILES"

echo "--- Backend signature scan complete. Total=$TOTAL" >&2
