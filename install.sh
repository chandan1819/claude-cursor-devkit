#!/usr/bin/env bash
# Thin wrapper so the installer can be run as ./install.sh <claude|cursor|all> [options].
set -euo pipefail

if ! command -v node >/dev/null 2>&1; then
  echo "Node.js 18+ is required (brew install node)." >&2
  exit 1
fi

major="$(node -p 'process.versions.node.split(".")[0]')"
if [ "$major" -lt 18 ]; then
  echo "Node.js 18+ is required (found $(node --version))." >&2
  exit 1
fi

script_dir="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
exec node "$script_dir/scripts/install.js" "$@"
