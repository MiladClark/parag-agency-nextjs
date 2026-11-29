#!/usr/bin/env bash
# Node for this project under aaPanel. Source it after ROOT is set:
#   . "$ROOT/scripts/aapanel-node.sh" && require_node_22
#
# pnpm 11 (the packageManager in package.json) needs Node >= 22.13, and Node 20
# no longer gets security fixes. aaPanel installs each version under
# /www/server/nodejs/vX.Y.Z; the newest 22.x there goes first on PATH so the
# build runs on the same Node as the project (pick that version for the
# project in aaPanel too). NODE_BIN_DIR=/path/to/node/bin overrides the choice.

: "${ROOT:?ROOT must be set to the project root before sourcing aapanel-node.sh}"

aapanel_node_dir() {
  if [ -n "${NODE_BIN_DIR:-}" ] && [ -x "${NODE_BIN_DIR}/node" ]; then
    echo "$NODE_BIN_DIR"
    return
  fi
  ls -d /www/server/nodejs/v22.*/bin 2>/dev/null | sort -V | tail -n 1
}

_aapanel_node="$(aapanel_node_dir)"
if [ -n "$_aapanel_node" ]; then
  export PATH="$_aapanel_node:$PATH"
fi
unset _aapanel_node

# pnpm comes from Corepack (bundled with Node 22), at the exact version in
# package.json. Its cache stays inside the project: user www cannot write
# /home/www/.cache on aaPanel.
export COREPACK_HOME="${COREPACK_HOME:-$ROOT/.cache/corepack}"
export COREPACK_ENABLE_DOWNLOAD_PROMPT=0
if ! command -v pnpm >/dev/null 2>&1 && command -v corepack >/dev/null 2>&1; then
  mkdir -p "$ROOT/.cache/bin" "$COREPACK_HOME" 2>/dev/null || true
  if corepack enable --install-directory "$ROOT/.cache/bin" pnpm >/dev/null 2>&1; then
    export PATH="$ROOT/.cache/bin:$PATH"
  fi
fi

require_node_22() {
  if ! command -v node >/dev/null 2>&1; then
    echo "[node] ERROR: node not found. Install Node 22 (>= 22.13) in aaPanel → Node.js version manager." >&2
    return 1
  fi
  if ! node -e 'const [a, b] = process.versions.node.split(".").map(Number); process.exit(a > 22 || (a === 22 && b >= 13) ? 0 : 1)'; then
    echo "[node] ERROR: Node >= 22.13 required, found $(node -v) at $(command -v node)." >&2
    echo "[node] Install Node 22 in aaPanel (Node.js version manager) and set this project to it." >&2
    return 1
  fi
  echo "[node] using $(node -v) at $(command -v node)"
}
