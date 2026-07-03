# Drop — web

Next.js marketing site and the `/app` transfer UI. See the [repo root
README](../../README.md) for the full architecture and deployment steps.

```bash
npm install
npm run dev     # http://localhost:3000
npm run build
npm run lint
```

Requires `apps/signaling` running locally (see `.env.example`) for the
`/app` page to discover peers.
