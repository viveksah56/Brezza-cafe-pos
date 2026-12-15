# 04 — DNS, Nginx & HTTPS Qualification

- **Nginx Configuration Audited (`infra/nginx/default.conf` & `infra/nginx/templates/tls-production.conf.template`):**
  - Same-origin `/api/` and `/socket.io/` reverse proxy with `X-Request-Id`, `X-Forwarded-Proto`, `Cache-Control: no-store`, and `client_max_body_size 10m`.
  - Immutable 1-year caching (`Cache-Control: public, max-age=31536000, immutable`) on hashed `/assets/`; `no-cache, must-revalidate` on `index.html`, `sw.js`, and `manifest.webmanifest`.
  - Security headers (`X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, strict `Content-Security-Policy`) and `server_tokens off`.
  - Database and Redis ports are never exposed publicly.
- **Hosted DNS & TLS:** **NOT_VERIFIED / EXTERNAL_BLOCKER** — requires approved domain DNS records and automated Let's Encrypt / managed TLS certificate provisioning on hosted staging/production.
