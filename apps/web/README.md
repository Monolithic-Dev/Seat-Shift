# SeatShift web

Next.js (App Router), TypeScript and Tailwind CSS. Run everything from the repository root:

```bash
pnpm install
cp apps/web/.env.example apps/web/.env.local
pnpm dev
```

The app runs on <http://localhost:5173>. Keep that port: it is the only origin the API allows by default (`cors_origins` in `services/api/src/seatshift/api/settings.py`) and the one the Cognito callback URLs use.

Other scripts: `pnpm build`, `pnpm lint`, `pnpm typecheck`.
