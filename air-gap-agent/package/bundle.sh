#!/bin/bash
# bundle.sh — Package air-gap-agent for air-gap deployment
# Usage: ./bundle.sh [--output <filename>]
# Output: Creates a .tar.gz archive ready for transfer to air-gapped network

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"

OUTPUT_NAME="air-gap-agent-$(date +%Y%m%d)"
OUTPUT_DIR="$REPO_ROOT"

for arg in "$@"; do
  case "$arg" in
    --output=*) OUTPUT_NAME="${arg#--output=}" ;;
  esac
done

OUTPUT_FILE="$OUTPUT_DIR/$OUTPUT_NAME.tar.gz"

echo "=== Air-Gap Agent Bundler ==="
echo ""
echo "Source:  $REPO_ROOT"
echo "Output:  $OUTPUT_FILE"
echo ""

# Create a manifest of included files
echo "Creating manifest..."
cd "$REPO_ROOT"

MANIFEST=$(cat <<'EOF'
.claude/agents/orchestrator.md
scripts/scan/skeleton.sh
scripts/scan/signature-fe.sh
scripts/scan/signature-be.sh
scripts/scan/cluster.sh
scripts/scan/focus.sh
scripts/util/token-estimate.sh
scripts/util/validate-agent.sh
templates/_base.md
templates/fe-dev.md
templates/fe-quality.md
templates/be-dev.md
templates/be-quality.md
package/install.sh
package/bundle.sh
IDEATION.md
AUDIT.md
EOF
)

# Verify all files exist
echo "Verifying files..."
MISSING=""
while IFS= read -r file; do
  if [ ! -f "$REPO_ROOT/$file" ]; then
    MISSING="$MISSING\n  - $file"
  fi
done <<< "$MANIFEST"

if [ -n "$MISSING" ]; then
  echo "ERROR: Missing files:" >&2
  echo -e "$MISSING" >&2
  exit 1
fi

# Create the archive
echo "Packaging..."
echo "$MANIFEST" | tar -czf "$OUTPUT_FILE" -C "$REPO_ROOT" -T -

# Show result
SIZE=$(du -h "$OUTPUT_FILE" | cut -f1)
FILE_COUNT=$(echo "$MANIFEST" | wc -l | tr -d ' ')

echo ""
echo "=== Bundle Complete ==="
echo ""
echo "File:   $OUTPUT_FILE"
echo "Size:   $SIZE"
echo "Files:  $FILE_COUNT"
echo ""
echo "To install on air-gapped machine:"
echo "  1. Transfer $OUTPUT_NAME.tar.gz to the target machine"
echo "  2. tar xzf $OUTPUT_NAME.tar.gz"
echo "  3. cd air-gap-agent && bash package/install.sh --project /path/to/your/project"
