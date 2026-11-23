#!/bin/bash

set -e

echo "This is for Linux"


echo "installing uv "
curl -LsSf https://astral.sh/uv/install.sh | sh

echo $(uv --version)