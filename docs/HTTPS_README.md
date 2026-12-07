# Local HTTPS Setup (`mkcert` + Nginx in Docker)

## What is this?

This project serves the application over **HTTPS** on `https://localhost:8443` through an Nginx reverse proxy (with plain HTTP on `http://localhost:8080` automatically redirecting to HTTPS).

Browsers show a **"Not secure"** warning for plain self-signed certificates because no trusted Certificate Authority (CA) signed them. To solve this cleanly in local development, the `nginx` Docker container uses **[`mkcert`](https://github.com/FiloSottile/mkcert)** to create:

1. A **local Certificate Authority** (`rootCA.pem` + `rootCA-key.pem`), and
2. A **server certificate** (`we.crt` + `we.key`) for `localhost`, `127.0.0.1`, and `::1`, signed by that local CA.

Once you trust `rootCA.pem` in your browser **one time**, Chrome/Firefox will treat `https://localhost:8443` as fully secure with no warnings.

---

## How it works

```
Browser (https://localhost:8443)
   │  TLS (we.crt / we.key signed by local rootCA.pem)
   ▼
Nginx container (port 8443 SSL, port 8080 -> 301 HTTPS)
   ├── /                     -> Vite frontend (http://localhost:5173)
   ├── /sockets              -> Socket.IO     (http://localhost:8000)
   └── /auth, /posts, ...    -> FastAPI       (http://localhost:8000)
```

- **`nginx/Dockerfile`** installs `nginx` and `mkcert`.
- **`nginx/conf/ssl.sh`** sets `CAROOT=/etc/nginx/ssl`. On startup, if `/etc/nginx/ssl/we.crt` or `/etc/nginx/ssl/we.key` does not exist yet, it runs `mkcert` to generate the CA and server cert.
- **`docker_compose.yml`** mounts `./nginx/ssl:/etc/nginx/ssl` so the generated files persist on your host across container restarts and rebuilds:
  - `nginx/ssl/rootCA.pem` — Public local CA certificate (import this into your browser).
  - `nginx/ssl/rootCA-key.pem` — Private CA key (never share or commit).
  - `nginx/ssl/we.crt` — Server certificate used by Nginx.
  - `nginx/ssl/we.key` — Server private key used by Nginx (never share or commit).
- **`.gitignore`** ignores `nginx/ssl/` so private keys are never committed to Git.

---

## Setup (One-Time Browser Trust)

Because Docker containers are isolated from your host OS, the container cannot modify your browser's certificate store directly. Follow these two steps once:

### 1. Build and start the containers

```bash
docker compose -f docker_compose.yml up -d --build nginx backend
```

This creates `nginx/ssl/rootCA.pem`, `we.crt`, and `we.key` on your machine.

### 2. Trust `nginx/ssl/rootCA.pem` in your browser

- **Chrome / Chromium / Brave (Linux):**
  1. Open `chrome://settings/certificates` (or **Settings → Privacy and security → Security → Manage certificates**).
  2. Go to the **Authorities** tab and click **Import**.
  3. Select `nginx/ssl/rootCA.pem` from this repository.
  4. Check **"Trust this certificate for identifying websites"** and click **OK**.
  5. Restart Chrome and open `https://localhost:8443`.

- **Firefox:**
  1. Open `about:preferences#privacy` → **Certificates → View Certificates**.
  2. Go to the **Authorities** tab → **Import** → select `nginx/ssl/rootCA.pem`.
  3. Check **"Trust this CA to identify websites"** and click **OK**.

- **Linux CLI (`certutil` for Chrome/Chromium):**
  ```bash
  certutil -d sql:$HOME/.pki/nssdb -A -t "C,," -n "Verity Local CA" -i nginx/ssl/rootCA.pem
  ```

- **If you have `mkcert` installed on the host:**
  ```bash
  CAROOT=./nginx/ssl mkcert -install
  ```

---

## Regenerating Certificates

If you ever need fresh certificates:

```bash
rm -f nginx/ssl/we.crt nginx/ssl/we.key
docker compose -f docker_compose.yml restart nginx
```

> Keeping `nginx/ssl/rootCA.pem` and `rootCA-key.pem` means your browser will automatically trust the newly generated `we.crt` without re-importing the CA.

---

## Security Notes

- **Never commit `nginx/ssl/`** — `rootCA-key.pem` can sign certificates for any domain trusted by your browser. Keep it private on your machine.
- **Development only** — `mkcert` is strictly for local development. In production on a public domain, use a publicly trusted CA such as **Let's Encrypt**.
