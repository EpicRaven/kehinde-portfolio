#!/usr/bin/env bash
# Zero-dependency local dev server for the portfolio.
# Usage:  ./serve.sh [port]   (default port: 3000)
set -euo pipefail

PORT="${1:-3000}"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

echo "Starting portfolio server on port $PORT ..."
exec node "$SCRIPT_DIR/server/server.js" "$PORT"
