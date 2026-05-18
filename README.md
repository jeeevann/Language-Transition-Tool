# LinguaFlow — Language transition tool

Translate text with source/target language selection, copy, and browser text-to-speech. Uses **Google Cloud Translation API** via a small Express proxy (keeps your API key off the client).

## Setup

1. `npm install`
2. Copy `.env.example` to `.env` and set `GOOGLE_TRANSLATE_API_KEY`.
3. `npm run dev` — app at [http://localhost:5173](http://localhost:5173), API proxy on port 3001.

## Scripts

| Command | Description |
|--------|-------------|
| `npm run dev` | Vite + API server together |
| `npm run build` | Production frontend build |
| `npm start` | Serve `dist/` + API (set `PORT` in `.env`) |

Do not commit `.env` — it is listed in `.gitignore`.
