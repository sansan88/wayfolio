#!/bin/sh
# Xcode Cloud führt dieses Skript nach dem Klonen aus, bevor es die Swift-Pakete auflöst.
# CapApp-SPM/Package.swift verweist auf node_modules, und die Web-App (App/public) ist nicht eingecheckt.
# Name und Ort sind vorgegeben: ci_scripts/ neben App.xcodeproj, ausführbar.
set -e

cd "${CI_PRIMARY_REPOSITORY_PATH:-$(dirname "$0")/../../..}"

# Offizielles Node statt Homebrew: bringt alle Bibliotheken mit, feste Version
NODE_VERSION=v24.24.0
case "$(uname -m)" in
  arm64) NODE_ARCH=arm64 ;;
  *) NODE_ARCH=x64 ;;
esac
NODE_NAME="node-$NODE_VERSION-darwin-$NODE_ARCH"
NODE_DIR="$(mktemp -d)"
echo "== Node $NODE_VERSION ($NODE_ARCH) laden, macOS $(sw_vers -productVersion)"
(
  cd "$NODE_DIR"
  curl -fsSL --retry 3 -O "https://nodejs.org/dist/$NODE_VERSION/$NODE_NAME.tar.gz"
  curl -fsSL --retry 3 -O "https://nodejs.org/dist/$NODE_VERSION/SHASUMS256.txt"
  grep " $NODE_NAME.tar.gz\$" SHASUMS256.txt | shasum -a 256 -c -
  tar -xzf "$NODE_NAME.tar.gz"
)
export PATH="$NODE_DIR/$NODE_NAME/bin:$PATH"
# Genug Speicher für den Build, auch auf kleinen Maschinen
export NODE_OPTIONS="--max-old-space-size=4096"
node -v

echo "== npm ci"
npm ci

# Supabase-URL und Publishable Key sind öffentlich (siehe .env.example)
cp .env.example .env.production.local

echo "== Web-App bauen und nach ios/ kopieren"
npm run cap:sync
