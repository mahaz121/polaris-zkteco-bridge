#!/usr/bin/env bash
set -euo pipefail

APP_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$APP_DIR"

echo "Installing Polaris ZKTeco Bridge..."

if ! command -v node >/dev/null 2>&1; then
  echo "Node.js is missing. Installing Node.js 20..."
  curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
  sudo apt-get install -y nodejs
fi

if [ ! -f .env ]; then
  cp .env.example .env
  echo "Created .env from .env.example. Edit it before starting the bridge."
fi

npm install --omit=dev

if ! command -v pm2 >/dev/null 2>&1; then
  sudo npm install -g pm2
fi

echo "Install complete."
echo "Edit .env, then test with: npm run once"
echo "Start background bridge with: npm run pm2:start && pm2 save"
