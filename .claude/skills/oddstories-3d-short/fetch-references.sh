#!/usr/bin/env bash
# Download the upstream style-study frames/sheets (kept out of git) into this skill's references/.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"; tmp="$(mktemp -d)"
git clone --depth 1 https://github.com/mromidev/claude-animated-shorts "$tmp/up"
mkdir -p "$here/references"; cp -r "$tmp/up/references/frames" "$tmp/up/references/sheets" "$here/references/"
rm -rf "$tmp"; echo "references ready in $here/references"
