#!/bin/bash

set -e

SSL_DIR=/etc/nginx/ssl
export CAROOT="$SSL_DIR"

mkdir -p "$SSL_DIR"
if [ ! -f "$SSL_DIR/we.crt" ] || [ ! -f "$SSL_DIR/we.key" ]; then
    mkcert -cert-file "$SSL_DIR/we.crt" -key-file "$SSL_DIR/we.key" "${DOMAIN_NAME:-localhost}" localhost 127.0.0.1 ::1
fi

chmod 600 "$SSL_DIR/we.key" "$SSL_DIR/rootCA-key.pem" 2>/dev/null || true

nginx -t

exec nginx -g "daemon off;"