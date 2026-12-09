# Chat to SQL frontend

Next.js app for the existing FastAPI Text-to-SQL backend.

## Run locally

```powershell
npm install
npm run dev
```

The Next.js API route at `/api/backend/[...path]` forwards browser API calls to `NEXT_PUBLIC_API_URL` (configured in `.env.local`). This keeps browser requests same-origin and forwards the authentication cookie to the API. Change the environment variable when pointing the frontend at a different backend.

Login uses the backend's HTTP-only `access_token` cookie. The backend marks it `Secure`; use HTTPS for predictable production behavior. The frontend calls `/auth/register`, `/auth/login`, `/auth/logout`, `/query/`, `/query/database`, and `/query/ask`.

## Frontend structure

- `src/app/page.tsx`: session, query, and database state orchestration.
- `src/components/`: authentication, workspace navigation, query composition, results, and database dialog UI.
- `src/hooks/`: browser interaction hooks, including speech input.
- `src/lib/api.ts`: typed API response parsing and request handling.
- `src/types/`: shared query and connection types.
