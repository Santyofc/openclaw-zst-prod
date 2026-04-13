#!/usr/bin/env bash
set -euo pipefail

sudo apt-get update
sudo apt-get install -y \
  ca-certificates curl gnupg lsb-release unzip zip jq git make \
  build-essential nginx certbot python3-certbot-nginx \
  ripgrep tmux htop net-tools

# Docker Engine (Ubuntu official packages already available on this host class)
sudo apt-get install -y docker.io docker-compose-v2
sudo systemctl enable --now docker

# Ensure ubuntu can use docker socket
sudo usermod -aG docker ubuntu

# Node via NVM only
export NVM_DIR="$HOME/.nvm"
if [ ! -s "$NVM_DIR/nvm.sh" ]; then
  curl -fsSL https://raw.githubusercontent.com/nvm-sh/nvm/v0.40.1/install.sh | bash
fi
# shellcheck disable=SC1090
source "$NVM_DIR/nvm.sh"
nvm install 22
nvm alias default 22
nvm use 22

# OpenClaw CLI
npm install -g openclaw@latest
openclaw --version
