# Sukiri POS frontend

React app for the Sukiri Hotel POS. The spec and architecture are in the main project repo, under `docs/`.

## Run

You need Node 24 and the backend running on http://localhost:8080.

```powershell
npm install
npm run dev
```

Open http://localhost:5173.

## Virtual printers

For demonstrations. Start the backend with the profiles `dev,demo,virtual-printer`, then run this and open http://localhost:5174.

```powershell
npm run printer
```

## Check

```powershell
npm test
npm run lint
npm run build
```

The API address is `VITE_API_BASE_URL` in `.env.development` and `.env.production`. These files are committed, so never put secrets in them.
