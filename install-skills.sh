#!/bin/bash
# install-skills.sh — Install Keiko skills to OpenClaw workspace

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
WORKSPACE_DIR="${HOME}/.openclaw/workspace"
SKILLS_DIR="${SCRIPT_DIR}/skills"

echo "🔧 Keiko Skills Installer"
echo "========================="
echo ""

# Check OpenClaw workspace exists
if [ ! -d "$WORKSPACE_DIR" ]; then
    echo "❌ OpenClaw workspace not found at $WORKSPACE_DIR"
    echo "   Please install OpenClaw first: npm install -g openclaw"
    exit 1
fi

# Check skills directory exists
if [ ! -d "$SKILLS_DIR" ]; then
    echo "❌ Skills directory not found at $SKILLS_DIR"
    exit 1
fi

echo "📦 Found $(ls -1 "$SKILLS_DIR" | wc -l) skill directories"
echo "🎯 Target: $WORKSPACE_DIR/skills/"
echo ""

# Create skills directory if needed
mkdir -p "$WORKSPACE_DIR/skills"

# Copy each skill
for skill in "$SKILLS_DIR"/*; do
    if [ -d "$skill" ]; then
        skill_name=$(basename "$skill")
        echo "  📋 Installing: $skill_name"
        cp -r "$skill" "$WORKSPACE_DIR/skills/"
    fi
done

echo ""
echo "✅ Skills installed successfully!"
echo ""
echo "Next steps:"
echo "  1. Set up environment variables (see docs/SETUP_GUIDE.md)"
echo "  2. Restart OpenClaw gateway: openclaw gateway restart"
echo "  3. Verify skills: openclaw skills list"
