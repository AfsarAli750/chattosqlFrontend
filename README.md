# Chat to SQL frontend

Next.js app for the existing FastAPI Text-to-SQL backend.

## Run locally

```powershell
npm install
$env:NEXT_PUBLIC_API_URL = "http://localhost:8000"
npm run dev
```

The API URL defaults to `http://localhost:8000`. Start the backend separately. The frontend uses the existing routes: `/auth/register`, `/auth/login`, `/auth/logout`, `/query/database`, and `/query/ask`.

Login is maintained by the backend's HTTP-only `access_token` cookie. The backend marks that cookie `Secure`, so browsers will only send it over HTTPS; local plain HTTP login may appear successful but subsequent authenticated calls can fail. For end-to-end browser use, serve both app and API over HTTPS or use the backend's existing development configuration. No backend files are changed by this frontend.
