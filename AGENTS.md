# Project Rules — thesis_webapp

## Git Commit & Push Workflow
- After completing and verifying a change, always stage, commit, and push to `origin/main` without waiting to be asked again.
- Group unrelated changes into separate commits when appropriate, using Conventional Commit labels: `<type>(<scope>): <concise summary>` (e.g., `feat(events):`, `fix(db):`, `perf(cache):`, `chore(config):`).
- Never commit `.env` files (only `.env.example`), `*.pem` certificates, `backend/backups/`, SQL dumps with real data, `*.dpapi` keys, or compiled binaries (`*.exe`, `target/`). Check staged paths with `git diff --cached --name-only` before committing.

## Architecture & Data Invariants
- **Database split:** Central `thesis_db` runs on TiDB Cloud Serverless over TLS (`DB_SSL=true`, `DB_SSL_REJECT_UNAUTHORIZED=true`). Keep `enableKeepAlive`, `idleTimeout`, and single transient-connection retry in `backend/config/db.js`. When importing SQL dumps into TiDB v8, normalize `ascii_general_ci` to `ascii_bin`. Keep `kiosk_local_db` strictly local on each kiosk PC.
- **Cloudinary PDFs:** Direct Cloudinary `raw/upload/*.pdf` URLs return `HTTP 401` publicly. Always preview/open event PDFs via `GET /api/events/:id/document/:docType` (backed by signed `downloadCloudinaryRawPdf`), and preserve that fallback in `certificatePdfGenerator.js`.
- **Caching & live sync:** Wrap cacheable backend GET routes with `cacheJsonResponse({ ttlMs, topics })` (`backend/utils/responseCache.js`); `publishLiveUpdate(topic)` invalidates caches before checking SSE clients. Keep `eligibility` embedded in `GET /api/events` to avoid N+1 requests. In `admin/`, fetch through `fetchCachedJson` (`admin/src/utils/apiCache.js`), clear cache on logout, and use React Router `<Link>` instead of `<a href>` in `Sidebar.jsx`.
- **Seminar certificate gating:** Certificate template upload, inline preview, manual distribution, and automatic checkout delivery are enabled only when `events.is_seminar = 1`.
