#!/bin/sh
# Xcode Cloud führt dieses Skript nach dem Klonen aus, bevor es die Swift-Pakete auflöst.
# CapApp-SPM/Package.swift verweist auf node_modules, und die Web-App (App/public) ist nicht eingecheckt.
# Name und Ort sind vorgegeben: ci_scripts/ neben App.xcodeproj, ausführbar.
set -e

cd "${CI_PRIMARY_REPOSITORY_PATH:-$(dirname "$0")/../../..}"

# Xcode Cloud bringt Homebrew mit, aber kein Node
if ! command -v node >/dev/null 2>&1; then
  export HOMEBREW_NO_AUTO_UPDATE=1 HOMEBREW_NO_INSTALL_CLEANUP=1
  brew install node@22
  PATH="$(brew --prefix node@22)/bin:$PATH"
  export PATH
fi
node -v

npm ci

# Supabase-URL und Publishable Key sind öffentlich (siehe .env.example)
cp .env.example .env.production.local

npm run cap:sync
