# Nextia Clinic

An online booking and payments app for **Nextia Clinic** — a made-up dental and
medical clinic with seven locations across Quebec and Ontario. Built as a course
project.

Runs on Cloudflare Workers with a D1 (SQLite) database (`docs/decisions.md` §9).
The rules every change must follow are in [`CLAUDE.md`](CLAUDE.md); the plan and
decisions are in [`docs/`](docs/README.md).

## Development

Requires Node 20+ and a Cloudflare API token in `CLOUDFLARE_API_TOKEN` (see
[`docs/manual-steps/cloudflare-token.md`](docs/manual-steps/cloudflare-token.md)).

```sh
npm install        # install dependencies (wrangler is run via npx)
npm test           # run the tests
npm run typecheck  # type-check
npm run dev        # run the Worker locally (npx wrangler dev)
```

Do **not** deploy by hand. Every change goes on a branch and ships as a pull
request; merging to `main` runs the checks and deploys to dev through the
pipeline (`.github/workflows/`). See
[`docs/manual-steps/github-secrets.md`](docs/manual-steps/github-secrets.md).
