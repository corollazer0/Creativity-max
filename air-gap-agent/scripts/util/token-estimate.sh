#!/bin/bash
# token-estimate.sh — Rough token count estimation
# Usage: ./token-estimate.sh <file-or-stdin>
# Output: Estimated token count to stdout

set -euo pipefail

if [ $# -gt 0 ] && [ -f "$1" ]; then
  CHARS=$(wc -c < "$1" | tr -d ' ')
else
  CHARS=$(cat | wc -c | tr -d ' ')
fi

# Heuristic: ~4 chars per token for code/English, ~3 for Korean-heavy text
# Use 3.5 as a middle ground
TOKENS=$((CHARS * 10 / 35))

echo "$TOKENS"
