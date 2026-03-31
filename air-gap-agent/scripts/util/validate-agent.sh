#!/bin/bash
# validate-agent.sh — Validate generated agent .md file
# Usage: ./validate-agent.sh <agent-file.md>
# Output: "VALID" or error messages

set -euo pipefail

FILE="${1:?Usage: validate-agent.sh <agent-file.md>}"

ERRORS=""

# Check file exists
if [ ! -f "$FILE" ]; then
  echo "ERROR: File not found: $FILE" >&2
  exit 1
fi

# Check frontmatter exists
if ! head -1 "$FILE" | grep -q '^---$'; then
  ERRORS="$ERRORS\n- Missing YAML frontmatter (must start with ---)"
fi

# Check frontmatter closing
if [ "$(grep -c '^---$' "$FILE")" -lt 2 ]; then
  ERRORS="$ERRORS\n- Frontmatter not properly closed (need two --- lines)"
fi

# Check required fields
FRONTMATTER=$(sed -n '/^---$/,/^---$/p' "$FILE" | head -20)

if ! echo "$FRONTMATTER" | grep -q '^name:'; then
  ERRORS="$ERRORS\n- Missing required field: name"
fi

if ! echo "$FRONTMATTER" | grep -q '^description:'; then
  ERRORS="$ERRORS\n- Missing required field: description"
fi

# Check name format (lowercase + hyphens)
NAME=$(echo "$FRONTMATTER" | grep '^name:' | sed 's/name:\s*//' | tr -d ' "'"'"'')
if [ -n "$NAME" ] && ! echo "$NAME" | grep -qE '^[a-z][a-z0-9-]*$'; then
  ERRORS="$ERRORS\n- Invalid name format: '$NAME' (must be lowercase + hyphens)"
fi

# Check body has content
BODY_LINES=$(sed '1,/^---$/d' "$FILE" | sed '/^---$/d' | grep -c '.' || echo 0)
if [ "$BODY_LINES" -lt 5 ]; then
  ERRORS="$ERRORS\n- Agent body too short ($BODY_LINES lines). Should have substantive system prompt."
fi

# Check token estimate
CHARS=$(wc -c < "$FILE" | tr -d ' ')
TOKENS=$((CHARS * 10 / 35))
if [ "$TOKENS" -gt 15000 ]; then
  ERRORS="$ERRORS\n- WARNING: Agent is ~${TOKENS} tokens (recommended: <15000)"
fi

# Check for unfilled placeholders
PLACEHOLDERS=$(grep -oE '\{\{[A-Z_]+\}\}' "$FILE" 2>/dev/null | sort -u || true)
if [ -n "$PLACEHOLDERS" ]; then
  ERRORS="$ERRORS\n- Unfilled placeholders found: $(echo "$PLACEHOLDERS" | tr '\n' ' ')"
fi

if [ -n "$ERRORS" ]; then
  echo "INVALID: $FILE" >&2
  echo -e "$ERRORS" >&2
  exit 1
else
  echo "VALID"
fi
