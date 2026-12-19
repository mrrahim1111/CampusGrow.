# CampusGrow Isolated Execution Runner

Lightweight HTTP sandbox container executing `node22` and `python312` snippets and workspace commands in per-request temporary directories under a non-root `runner` user with strict timeouts, stripped environment variables, and memory/PID caps.

## Local Quickstart (Free on Mac/Linux/Windows with Docker)

1. Generate a runner secret token:
   ```bash
   openssl rand -hex 24
   ```
2. Set in CampusGrow `.env.local`:
   ```env
   EXECUTION_RUNNER_URL=http://127.0.0.1:8787
   EXECUTION_RUNNER_TOKEN=<your-generated-token>
   ```
3. Start the container from the repo root:
   ```bash
   EXECUTION_RUNNER_TOKEN=<your-generated-token> docker compose up -d --build execution-runner
   ```
4. Verify health:
   ```bash
   curl http://127.0.0.1:8787/health
   ```

## Production Hosting (for Vercel)
Deploy `services/execution-runner/Dockerfile` as a Web Service on any free/low-cost Docker host (Render Free Web Service, Koyeb, Railway, Fly.io, or an Always-Free Linux VM) with `EXECUTION_RUNNER_TOKEN` set, then add the resulting `https://...` URL as `EXECUTION_RUNNER_URL` + `EXECUTION_RUNNER_TOKEN` in Vercel Environment Variables.
