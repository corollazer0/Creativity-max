#!/bin/bash
# skeleton.sh — Phase 1: Project skeleton scan
# Extracts directory structure, dependencies, configs without reading code content.
# Usage: ./skeleton.sh <project-root>
# Output: JSON to stdout

set -euo pipefail

PROJECT_ROOT="${1:?Usage: skeleton.sh <project-root>}"
PROJECT_ROOT="$(cd "$PROJECT_ROOT" && pwd)"

# --- jq detection with fallback ---
HAS_JQ=false
if command -v jq &>/dev/null; then
  HAS_JQ=true
fi

json_escape() {
  local s="$1"
  s="${s//\\/\\\\}"
  s="${s//\"/\\\"}"
  s="${s//$'\n'/\\n}"
  s="${s//$'\t'/\\t}"
  printf '%s' "$s"
}

# ============================================================
# 1. Directory tree (depth 4, excluding noise)
# ============================================================
echo "--- Scanning directory tree..." >&2
TREE=$(find "$PROJECT_ROOT" -maxdepth 4 \
  -not -path '*/node_modules/*' \
  -not -path '*/.git/*' \
  -not -path '*/target/*' \
  -not -path '*/dist/*' \
  -not -path '*/build/*' \
  -not -path '*/.gradle/*' \
  -not -path '*/.idea/*' \
  -not -path '*/.vscode/*' \
  -type d | sort | sed "s|$PROJECT_ROOT|.|g")

# ============================================================
# 2. File counts by extension
# ============================================================
echo "--- Counting files by extension..." >&2
count_files() {
  local ext="$1"
  find "$PROJECT_ROOT" \
    -not -path '*/node_modules/*' \
    -not -path '*/.git/*' \
    -not -path '*/target/*' \
    -not -path '*/dist/*' \
    -not -path '*/build/*' \
    -name "*.$ext" -type f | wc -l | tr -d ' '
}

VUE_COUNT=$(count_files "vue")
TS_COUNT=$(count_files "ts")
JS_COUNT=$(count_files "js")
TSX_COUNT=$(count_files "tsx")
JSX_COUNT=$(count_files "jsx")
JAVA_COUNT=$(count_files "java")
XML_COUNT=$(count_files "xml")
YML_COUNT=$(count_files "yml")
YAML_COUNT=$(count_files "yaml")

# ============================================================
# 3. Frontend: package.json
# ============================================================
echo "--- Scanning frontend configs..." >&2
FE_DEPS="{}"
FE_DEV_DEPS="{}"
FE_PKG_MANAGER="unknown"
FE_SCRIPTS="{}"

# Find the main package.json (not in node_modules)
PKG_JSON=$(find "$PROJECT_ROOT" -maxdepth 3 -name "package.json" \
  -not -path '*/node_modules/*' -type f | head -1)

if [ -n "$PKG_JSON" ]; then
  if $HAS_JQ; then
    FE_DEPS=$(jq -r '.dependencies // {}' "$PKG_JSON" 2>/dev/null || echo "{}")
    FE_DEV_DEPS=$(jq -r '.devDependencies // {}' "$PKG_JSON" 2>/dev/null || echo "{}")
    FE_SCRIPTS=$(jq -r '.scripts // {}' "$PKG_JSON" 2>/dev/null || echo "{}")
  else
    # Fallback: extract dependencies section with grep/sed
    FE_DEPS=$(sed -n '/"dependencies"/,/}/p' "$PKG_JSON" | head -50)
    FE_DEV_DEPS=$(sed -n '/"devDependencies"/,/}/p' "$PKG_JSON" | head -50)
    FE_SCRIPTS=$(sed -n '/"scripts"/,/}/p' "$PKG_JSON" | head -30)
  fi

  # Detect package manager
  if [ -f "$(dirname "$PKG_JSON")/pnpm-lock.yaml" ]; then
    FE_PKG_MANAGER="pnpm"
  elif [ -f "$(dirname "$PKG_JSON")/yarn.lock" ]; then
    FE_PKG_MANAGER="yarn"
  elif [ -f "$(dirname "$PKG_JSON")/package-lock.json" ]; then
    FE_PKG_MANAGER="npm"
  fi
fi

# ============================================================
# 4. Frontend config files
# ============================================================
FE_CONFIGS=""
for cfg in vite.config.ts vite.config.js vue.config.js tsconfig.json tsconfig.app.json \
           .eslintrc.js .eslintrc.cjs .eslintrc.json eslint.config.js eslint.config.mjs \
           .prettierrc .prettierrc.json prettier.config.js vitest.config.ts vitest.config.js; do
  found=$(find "$PROJECT_ROOT" -maxdepth 3 -name "$cfg" \
    -not -path '*/node_modules/*' -type f 2>/dev/null | head -1)
  if [ -n "$found" ]; then
    content=$(cat "$found" | head -80)
    relative=$(echo "$found" | sed "s|$PROJECT_ROOT|.|g")
    FE_CONFIGS="$FE_CONFIGS\n### $relative\n\`\`\`\n$content\n\`\`\`\n"
  fi
done

# ============================================================
# 5. Backend: pom.xml / build.gradle
# ============================================================
echo "--- Scanning backend configs..." >&2
BE_BUILD_TOOL="unknown"
BE_DEPS=""

POM_XML=$(find "$PROJECT_ROOT" -maxdepth 3 -name "pom.xml" -type f | head -1)
BUILD_GRADLE=$(find "$PROJECT_ROOT" -maxdepth 3 -name "build.gradle" -o -name "build.gradle.kts" -type f 2>/dev/null | head -1)

if [ -n "$POM_XML" ]; then
  BE_BUILD_TOOL="maven"
  # Extract dependency groupId:artifactId (without full XML noise)
  BE_DEPS=$(grep -A2 '<artifactId>' "$POM_XML" | grep '<artifactId>' | sed 's/.*<artifactId>\(.*\)<\/artifactId>.*/\1/' | sort | uniq)
elif [ -n "$BUILD_GRADLE" ]; then
  BE_BUILD_TOOL="gradle"
  BE_DEPS=$(grep -E "implementation|api|compileOnly|testImplementation" "$BUILD_GRADLE" | sed "s/.*['\"]//;s/['\"].*//" | sort | uniq)
fi

# ============================================================
# 6. Backend config files
# ============================================================
BE_CONFIGS=""
for cfg in application.yml application.yaml application.properties \
           application-dev.yml application-local.yml application-prod.yml; do
  found=$(find "$PROJECT_ROOT" -maxdepth 5 -name "$cfg" \
    -not -path '*/target/*' -type f 2>/dev/null | head -1)
  if [ -n "$found" ]; then
    # Read first 80 lines, mask sensitive values
    content=$(head -80 "$found" | sed -E 's/(password|secret|key|token):.*/\1: [MASKED]/gi')
    relative=$(echo "$found" | sed "s|$PROJECT_ROOT|.|g")
    BE_CONFIGS="$BE_CONFIGS\n### $relative\n\`\`\`\n$content\n\`\`\`\n"
  fi
done

# ============================================================
# 7. Test structure detection
# ============================================================
echo "--- Detecting test structure..." >&2
FE_TEST_DIRS=$(find "$PROJECT_ROOT" -maxdepth 5 -type d \
  \( -name "__tests__" -o -name "tests" -o -name "test" -o -name "__test__" \) \
  -not -path '*/node_modules/*' -not -path '*/target/*' -not -path '*/.git/*' \
  2>/dev/null | sed "s|$PROJECT_ROOT|.|g" | sort)

FE_TEST_FILES_COUNT=$(find "$PROJECT_ROOT" \
  -not -path '*/node_modules/*' -not -path '*/target/*' \
  \( -name "*.test.ts" -o -name "*.test.js" -o -name "*.spec.ts" -o -name "*.spec.js" \
     -o -name "*.test.vue" -o -name "*.spec.vue" \) \
  -type f 2>/dev/null | wc -l | tr -d ' ')

BE_TEST_DIR=$(find "$PROJECT_ROOT" -maxdepth 5 -type d -path "*/src/test/java*" \
  -not -path '*/target/*' 2>/dev/null | head -1 | sed "s|$PROJECT_ROOT|.|g")

BE_TEST_FILES_COUNT=$(find "$PROJECT_ROOT" \
  -not -path '*/target/*' \
  -path "*/src/test/*" -name "*.java" -type f 2>/dev/null | wc -l | tr -d ' ')

# ============================================================
# 8. Output
# ============================================================
cat <<REPORT
# Project Skeleton Report

## Overview
- **Project Root**: $PROJECT_ROOT
- **Scan Date**: $(date +%Y-%m-%d)

## File Counts
| Extension | Count |
|-----------|-------|
| .vue      | $VUE_COUNT |
| .ts       | $TS_COUNT |
| .js       | $JS_COUNT |
| .tsx      | $TSX_COUNT |
| .jsx      | $JSX_COUNT |
| .java     | $JAVA_COUNT |
| .xml      | $XML_COUNT |
| .yml/.yaml| $(( YML_COUNT + YAML_COUNT )) |

## Directory Tree (depth 4)
\`\`\`
$TREE
\`\`\`

## Frontend

### Package Manager: $FE_PKG_MANAGER

### Dependencies (package.json)
\`\`\`json
$FE_DEPS
\`\`\`

### Dev Dependencies
\`\`\`json
$FE_DEV_DEPS
\`\`\`

### Scripts
\`\`\`json
$FE_SCRIPTS
\`\`\`

### Config Files
$(echo -e "$FE_CONFIGS")

## Backend

### Build Tool: $BE_BUILD_TOOL

### Dependencies
\`\`\`
$BE_DEPS
\`\`\`

### Config Files
$(echo -e "$BE_CONFIGS")

## Test Structure

### Frontend Tests
- Test directories: $(echo "$FE_TEST_DIRS" | tr '\n' ', ' | sed 's/,$//')
- Test file count: $FE_TEST_FILES_COUNT

### Backend Tests
- Test directory: ${BE_TEST_DIR:-"not found"}
- Test file count: $BE_TEST_FILES_COUNT
REPORT

echo "--- Skeleton scan complete." >&2
