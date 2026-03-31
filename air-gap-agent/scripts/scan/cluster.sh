#!/bin/bash
# cluster.sh — Phase 2: Cluster file signatures into pattern groups
# Takes one or more signature reports and groups by pattern dimensions.
#
# Usage:
#   ./cluster.sh <signature-report-file> [--type=fe|be]              # Single file
#   ./cluster.sh <file1> <file2> <file3> [--type=fe|be]              # Multiple files (merged)
#   ./cluster.sh --dir <analysis-dir> [--type=fe|be]                 # All sig-*.md files in a directory
#
# Output: Cluster report to stdout

set -euo pipefail

FILE_TYPE="auto"
REPORT_FILES=()
SCAN_DIR=""

# Parse arguments
for arg in "$@"; do
  case "$arg" in
    --type=*) FILE_TYPE="${arg#--type=}" ;;
    --dir=*) SCAN_DIR="${arg#--dir=}" ;;
    --dir) ;; # handled by next iteration
    *)
      # Check if previous arg was --dir
      if [ -n "$SCAN_DIR" ] && [ "$SCAN_DIR" = "__pending__" ]; then
        SCAN_DIR="$arg"
      elif [ -f "$arg" ]; then
        REPORT_FILES+=("$arg")
      fi
      ;;
  esac
done

# Handle --dir <value> pattern
ARGS=("$@")
for ((i=0; i<${#ARGS[@]}; i++)); do
  if [ "${ARGS[$i]}" = "--dir" ] && [ $((i+1)) -lt ${#ARGS[@]} ]; then
    SCAN_DIR="${ARGS[$((i+1))]}"
  fi
done

# If --dir specified, find all sig-*.md files in that directory
if [ -n "$SCAN_DIR" ] && [ -d "$SCAN_DIR" ]; then
  while IFS= read -r f; do
    REPORT_FILES+=("$f")
  done < <(find "$SCAN_DIR" -name "sig-*.md" -type f 2>/dev/null | sort)
fi

# Validate we have at least one file
if [ ${#REPORT_FILES[@]} -eq 0 ]; then
  # Try first positional arg
  FIRST_ARG="${1:-}"
  if [ -f "$FIRST_ARG" ]; then
    REPORT_FILES=("$FIRST_ARG")
  else
    echo "ERROR: No report files found." >&2
    echo "Usage: cluster.sh <file> [--type=fe|be]" >&2
    echo "       cluster.sh --dir <analysis-dir> [--type=fe|be]" >&2
    exit 1
  fi
fi

# Merge all report files into a single temp file for processing
MERGED_FILE=$(mktemp /tmp/cluster-merged-XXXXXX.md)
trap 'rm -f "$MERGED_FILE"' EXIT

for f in "${REPORT_FILES[@]}"; do
  cat "$f" >> "$MERGED_FILE"
  echo "" >> "$MERGED_FILE"
done

# For backward compatibility, set REPORT_FILE to merged file
REPORT_FILE="$MERGED_FILE"

# Auto-detect type from report content
if [ "$FILE_TYPE" = "auto" ]; then
  if grep -q "Frontend Signature Report" "$REPORT_FILE" 2>/dev/null; then
    FILE_TYPE="fe"
  elif grep -q "Backend Signature Report" "$REPORT_FILE" 2>/dev/null; then
    FILE_TYPE="be"
  else
    echo "ERROR: Cannot detect report type. Use --type=fe or --type=be" >&2
    exit 1
  fi
fi

echo "--- Clustering $FILE_TYPE signatures from ${#REPORT_FILES[@]} file(s)..." >&2

# ============================================================
# Helper: Extract dimension values from signature report
# ============================================================
# Each file block starts with "### <filepath>"
# We extract key-value pairs per file and group by dimension

extract_dimension() {
  local dimension="$1"
  # Extracts lines like "- **dimension**: value" and pairs with preceding "### filepath"
  awk -v dim="$dimension" '
    /^### / { file = $2 }
    $0 ~ "\\*\\*" dim "\\*\\*" {
      val = $0
      sub(/.*\*\*:?\s*/, "", val)
      gsub(/^\s+|\s+$/, "", val)
      if (val != "" && val != "none" && val != "unknown") {
        print val "\t" file
      }
    }
  ' "$REPORT_FILE"
}

# ============================================================
# Helper: Group and count a dimension
# ============================================================
cluster_dimension() {
  local name="$1"
  local dimension="$2"

  echo "### $name"
  echo ""

  local data
  data=$(extract_dimension "$dimension")

  if [ -z "$data" ]; then
    echo "No data found for dimension: $dimension"
    echo ""
    return
  fi

  # Count by value
  echo "| Pattern | Count | Example Files |"
  echo "|---------|-------|---------------|"

  echo "$data" | cut -f1 | sort | uniq -c | sort -rn | while read -r count pattern; do
    # Get up to 3 example files for this pattern
    examples=$(echo "$data" | grep "^$pattern	" | cut -f2 | head -3 | tr '\n' ', ' | sed 's/,$//')
    echo "| $pattern | $count | $examples |"
  done

  echo ""
}

# ============================================================
# Main: Generate cluster report
# ============================================================
echo "# Cluster Analysis Report"
echo ""
echo "**Source**: $REPORT_FILE"
echo "**Type**: $FILE_TYPE"
echo "**Date**: $(date +%Y-%m-%d)"
echo ""

if [ "$FILE_TYPE" = "fe" ]; then
  echo "## Vue Component Clusters"
  echo ""

  cluster_dimension "Script Type" "script_type"
  cluster_dimension "TypeScript Usage" "typescript"
  cluster_dimension "State Management" "store"
  cluster_dimension "API Call Pattern" "api_pattern"
  cluster_dimension "Template Root Element" "template_root"

  echo "## Module Clusters"
  echo ""

  cluster_dimension "Module Role" "role"

  # ============================================================
  # Import pattern clustering (more complex)
  # ============================================================
  echo "### Import Patterns"
  echo ""
  echo "Top import sources by frequency:"
  echo ""
  echo "| Import Source | Count |"
  echo "|--------------|-------|"

  # Extract all imports, get the 'from' part, count
  grep -A50 '^\*\*imports\*\*' "$REPORT_FILE" 2>/dev/null \
    | grep -oE "from ['\"]([^'\"]+)['\"]" \
    | sed "s/from ['\"]//;s/['\"]$//" \
    | sort | uniq -c | sort -rn | head -20 \
    | while read -r count source; do
      echo "| \`$source\` | $count |"
    done
  echo ""

  # Detect import alias patterns
  echo "### Import Path Patterns"
  echo ""
  ALIAS_COUNT=$(grep -oE "from ['\"]@/" "$REPORT_FILE" 2>/dev/null | wc -l | tr -d ' ')
  RELATIVE_COUNT=$(grep -oE "from ['\"]\.\.?/" "$REPORT_FILE" 2>/dev/null | wc -l | tr -d ' ')
  echo "- **Alias imports** (\`@/\`): $ALIAS_COUNT"
  echo "- **Relative imports** (\`./\`, \`../\`): $RELATIVE_COUNT"
  echo ""

elif [ "$FILE_TYPE" = "be" ]; then
  echo "## Java Class Clusters"
  echo ""

  cluster_dimension "Role/Layer" "role"
  cluster_dimension "Dependency Injection" "injection"
  cluster_dimension "Lombok Usage" "lombok"
  cluster_dimension "Exception Handling" "exception_handling"
  cluster_dimension "Transaction" "transactional"

  # ============================================================
  # Controller-specific clusters
  # ============================================================
  echo "## Controller Patterns"
  echo ""

  cluster_dimension "Return Type Pattern" "return_types"
  cluster_dimension "Mapping Style" "mapping_style"

  # ============================================================
  # Package structure analysis
  # ============================================================
  echo "## Package Structure"
  echo ""
  echo "| Base Package | File Count |"
  echo "|-------------|------------|"

  extract_dimension "package" \
    | cut -f1 \
    | awk -F'.' '{
        if (NF >= 3) print $1"."$2"."$3;
        else print $0
      }' \
    | sort | uniq -c | sort -rn | head -15 \
    | while read -r count pkg; do
      echo "| \`$pkg\` | $count |"
    done
  echo ""
fi

# ============================================================
# Summary: Recommended focus scan targets
# ============================================================
echo "## Recommended Focus Scan Targets"
echo ""
echo "Files to read in full for each major pattern variant:"
echo ""

if [ "$FILE_TYPE" = "fe" ]; then
  # For each script_type variant, pick 1 example
  echo "### By Script Type"
  extract_dimension "script_type" | cut -f1 | sort -u | while read -r pattern; do
    example=$(extract_dimension "script_type" | grep "^$pattern	" | cut -f2 | head -1)
    echo "- **$pattern**: \`$example\`"
  done
  echo ""

  # For each store variant
  echo "### By State Management"
  extract_dimension "store" | cut -f1 | sort -u | while read -r pattern; do
    example=$(extract_dimension "store" | grep "^$pattern	" | cut -f2 | head -1)
    echo "- **$pattern**: \`$example\`"
  done
  echo ""

elif [ "$FILE_TYPE" = "be" ]; then
  # For each role + injection combination
  echo "### By Role x Injection Style"
  paste <(extract_dimension "role") <(extract_dimension "injection") 2>/dev/null \
    | awk -F'\t' '{print $1 "+" $3 "\t" $2}' \
    | sort -t$'\t' -k1,1 -u \
    | while IFS=$'\t' read -r combo file; do
      echo "- **$combo**: \`$file\`"
    done
  echo ""
fi

echo "--- Clustering complete." >&2
