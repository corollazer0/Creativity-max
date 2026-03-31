#!/bin/bash
# focus.sh — Phase 3: Read full representative files per cluster
# Takes cluster report and reads the recommended focus scan targets in full.
# Usage: ./focus.sh <cluster-report-file> <project-root> [--max-lines=200]
# Output: Full file contents with cluster context headers to stdout

set -euo pipefail

CLUSTER_FILE="${1:?Usage: focus.sh <cluster-report-file> <project-root> [--max-lines=200]}"
PROJECT_ROOT="${2:?Usage: focus.sh <cluster-report-file> <project-root>}"
PROJECT_ROOT="$(cd "$PROJECT_ROOT" && pwd)"

MAX_LINES=300
for arg in "$@"; do
  case "$arg" in
    --max-lines=*) MAX_LINES="${arg#--max-lines=}" ;;
  esac
done

echo "--- Focus scan: reading representative files (max $MAX_LINES lines each)..." >&2

echo "# Focus Scan Report"
echo ""
echo "**Project Root**: $PROJECT_ROOT"
echo "**Max Lines Per File**: $MAX_LINES"
echo "**Date**: $(date +%Y-%m-%d)"
echo ""

# ============================================================
# Extract recommended files from cluster report
# ============================================================
# Lines in the cluster report that look like: - **pattern**: `filepath`
TARGETS=$(grep -E '^\s*-\s+\*\*.*\*\*:\s*`' "$CLUSTER_FILE" 2>/dev/null \
  | sed -E 's/.*`([^`]+)`.*/\1/' \
  | sort -u)

if [ -z "$TARGETS" ]; then
  echo "WARNING: No focus scan targets found in cluster report." >&2
  echo "Attempting to extract from table example files..." >&2

  # Fallback: extract from table cells
  TARGETS=$(grep -oE '[a-zA-Z0-9_./-]+\.(vue|ts|js|java)' "$CLUSTER_FILE" 2>/dev/null \
    | sort -u | head -20)
fi

TOTAL=$(echo "$TARGETS" | grep -c '.' || echo 0)
echo "**Files to read**: $TOTAL"
echo ""

# ============================================================
# Token budget tracking
# ============================================================
TOTAL_CHARS=0
MAX_CHARS=180000  # Rough limit (~45k tokens at 4 chars/token)

# ============================================================
# Read each target file
# ============================================================
FILE_NUM=0
while IFS= read -r target; do
  [ -z "$target" ] && continue

  # Resolve full path
  full_path="$PROJECT_ROOT/$target"
  if [ ! -f "$full_path" ]; then
    # Try without leading ./
    full_path="$PROJECT_ROOT/${target#./}"
  fi

  if [ ! -f "$full_path" ]; then
    echo "## $target"
    echo ""
    echo "**WARNING**: File not found, skipping."
    echo ""
    continue
  fi

  FILE_NUM=$((FILE_NUM + 1))

  # Check token budget
  file_chars=$(wc -c < "$full_path" | tr -d ' ')
  if [ $((TOTAL_CHARS + file_chars)) -gt $MAX_CHARS ]; then
    echo "## !! TOKEN BUDGET EXCEEDED !!"
    echo ""
    echo "Stopped after $FILE_NUM files. Remaining files skipped to stay within context limit."
    echo "Skipped: $target (${file_chars} chars)"
    echo ""
    break
  fi

  # Determine what cluster this file represents
  cluster_context=$(grep -B1 "\`$target\`" "$CLUSTER_FILE" 2>/dev/null \
    | grep -E '^\s*-\s+\*\*' | sed -E 's/.*\*\*([^*]+)\*\*.*/\1/' | head -1)

  lines=$(wc -l < "$full_path" | tr -d ' ')

  echo "## File $FILE_NUM: $target"
  echo ""
  echo "- **Cluster**: ${cluster_context:-unknown}"
  echo "- **Lines**: $lines"
  echo "- **Showing**: first $MAX_LINES lines (of $lines)"
  echo ""
  echo '```'

  # Detect language for syntax highlighting
  case "$target" in
    *.vue) echo "vue" ;;
    *.ts|*.tsx) echo "typescript" ;;
    *.js|*.jsx) echo "javascript" ;;
    *.java) echo "java" ;;
    *) echo "" ;;
  esac

  head -n "$MAX_LINES" "$full_path"

  if [ "$lines" -gt "$MAX_LINES" ]; then
    echo ""
    echo "// ... ($((lines - MAX_LINES)) more lines truncated)"
  fi

  echo '```'
  echo ""

  TOTAL_CHARS=$((TOTAL_CHARS + file_chars))

done <<< "$TARGETS"

# ============================================================
# Summary
# ============================================================
echo "## Summary"
echo ""
echo "- Files read: $FILE_NUM / $TOTAL"
echo "- Total characters: $TOTAL_CHARS"
echo "- Estimated tokens: $((TOTAL_CHARS / 4))"
echo ""

echo "--- Focus scan complete. Read $FILE_NUM files, ~$((TOTAL_CHARS / 4)) tokens." >&2
