#!/bin/bash
# install.sh — Install air-gap-agent to a target environment
# Usage:
#   ./install.sh --global              # Install to ~/.claude/agents/ (user-level)
#   ./install.sh --project /path/to    # Install to target project
#
# This script:
# 1. Copies the orchestrator agent to .claude/agents/
# 2. Copies scripts/ and templates/ to a location the orchestrator can find
# 3. Makes all scripts executable
# 4. Verifies the installation

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"

MODE=""
TARGET_PATH=""

usage() {
  cat <<EOF
Air-Gap Agent Installer

Usage:
  $0 --global                    Install to ~/.claude/agents/ (available to all projects)
  $0 --project <project-path>    Install to a specific project

Options:
  --global     Copy orchestrator to ~/.claude/agents/ and scripts to ~/.claude/air-gap-agent/
  --project    Copy orchestrator to <project>/.claude/agents/ and scripts to <project>/.claude/air-gap-agent/
  --help       Show this help message
EOF
}

# Parse arguments
while [ $# -gt 0 ]; do
  case "$1" in
    --global)
      MODE="global"
      shift
      ;;
    --project)
      MODE="project"
      TARGET_PATH="${2:?--project requires a path argument}"
      shift 2
      ;;
    --help|-h)
      usage
      exit 0
      ;;
    *)
      echo "Unknown option: $1" >&2
      usage >&2
      exit 1
      ;;
  esac
done

if [ -z "$MODE" ]; then
  usage >&2
  exit 1
fi

# Determine install paths
if [ "$MODE" = "global" ]; then
  AGENT_DIR="$HOME/.claude/agents"
  TOOLS_DIR="$HOME/.claude/air-gap-agent"
elif [ "$MODE" = "project" ]; then
  if [ ! -d "$TARGET_PATH" ]; then
    echo "ERROR: Project path does not exist: $TARGET_PATH" >&2
    exit 1
  fi
  AGENT_DIR="$TARGET_PATH/.claude/agents"
  TOOLS_DIR="$TARGET_PATH/.claude/air-gap-agent"
fi

echo "=== Air-Gap Agent Installer ==="
echo ""
echo "Mode:       $MODE"
echo "Agent dir:  $AGENT_DIR"
echo "Tools dir:  $TOOLS_DIR"
echo ""

# Step 1: Create directories
echo "[1/4] Creating directories..."
mkdir -p "$AGENT_DIR"
mkdir -p "$TOOLS_DIR/scripts/scan"
mkdir -p "$TOOLS_DIR/scripts/util"
mkdir -p "$TOOLS_DIR/templates"

# Step 2: Copy orchestrator agent
echo "[2/4] Installing orchestrator agent..."
cp "$REPO_ROOT/.claude/agents/orchestrator.md" "$AGENT_DIR/orchestrator.md"

# Update AIR_GAP_ROOT reference in the orchestrator
# Replace the dynamic find with the actual install path
sed -i.bak "s|\$AIR_GAP_ROOT|$TOOLS_DIR|g" "$AGENT_DIR/orchestrator.md" 2>/dev/null || \
sed -i '' "s|\$AIR_GAP_ROOT|$TOOLS_DIR|g" "$AGENT_DIR/orchestrator.md" 2>/dev/null || true
rm -f "$AGENT_DIR/orchestrator.md.bak"

# Step 3: Copy scripts and templates
echo "[3/4] Installing scripts and templates..."
cp "$REPO_ROOT/scripts/scan/"*.sh "$TOOLS_DIR/scripts/scan/"
cp "$REPO_ROOT/scripts/util/"*.sh "$TOOLS_DIR/scripts/util/"
cp "$REPO_ROOT/templates/"*.md "$TOOLS_DIR/templates/"

# Make scripts executable
chmod +x "$TOOLS_DIR/scripts/scan/"*.sh
chmod +x "$TOOLS_DIR/scripts/util/"*.sh

# Step 4: Verify installation
echo "[4/4] Verifying installation..."
ERRORS=""

[ -f "$AGENT_DIR/orchestrator.md" ] || ERRORS="$ERRORS\n- orchestrator.md not found"
[ -f "$TOOLS_DIR/scripts/scan/skeleton.sh" ] || ERRORS="$ERRORS\n- skeleton.sh not found"
[ -f "$TOOLS_DIR/scripts/scan/signature-fe.sh" ] || ERRORS="$ERRORS\n- signature-fe.sh not found"
[ -f "$TOOLS_DIR/scripts/scan/signature-be.sh" ] || ERRORS="$ERRORS\n- signature-be.sh not found"
[ -f "$TOOLS_DIR/scripts/scan/cluster.sh" ] || ERRORS="$ERRORS\n- cluster.sh not found"
[ -f "$TOOLS_DIR/scripts/scan/focus.sh" ] || ERRORS="$ERRORS\n- focus.sh not found"
[ -f "$TOOLS_DIR/templates/_base.md" ] || ERRORS="$ERRORS\n- _base.md template not found"
[ -f "$TOOLS_DIR/templates/fe-dev.md" ] || ERRORS="$ERRORS\n- fe-dev.md template not found"
[ -f "$TOOLS_DIR/templates/fe-quality.md" ] || ERRORS="$ERRORS\n- fe-quality.md template not found"
[ -f "$TOOLS_DIR/templates/be-dev.md" ] || ERRORS="$ERRORS\n- be-dev.md template not found"
[ -f "$TOOLS_DIR/templates/be-quality.md" ] || ERRORS="$ERRORS\n- be-quality.md template not found"

if [ -n "$ERRORS" ]; then
  echo ""
  echo "INSTALLATION FAILED:" >&2
  echo -e "$ERRORS" >&2
  exit 1
fi

echo ""
echo "=== Installation Complete ==="
echo ""
echo "Usage:"
echo "  claude --agent orchestrator"
echo ""
echo "The orchestrator will guide you through:"
echo "  1. Project analysis (structure, patterns, variants)"
echo "  2. Pattern review and customization"
echo "  3. Sub-agent generation (fe-dev, fe-quality, be-dev, be-quality)"
echo ""
echo "Generated agents will be saved to: <your-project>/.claude/agents/"
