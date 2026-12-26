# Setup, configuration and troubleshooting

## Local files

Run from the project root. The default database is `data/citebodh.sqlite`. The signing key is generated on first run under `data/.session-key`. This folder is excluded from Git. Back up the whole folder with the app stopped. Keep the database private because it contains original documents, text, questions and answers. An account password cannot encrypt files on disk.

Scanned pages need the Tesseract executable. Install it and ensure `tesseract --version` works in the same shell. If necessary set `TESSERACT_CMD` to the executable path. `OCR_LANG` defaults to `eng` locally. Use `eng+hin` after installing both language packs. Check `tesseract --list-langs`.

## Python AI option without Docker

Keep the quick-start SQLite database and add local generation. Install Ollama separately and ensure its service is running. In a Windows Command Prompt in this folder run the following after the first quick start.

```bat
.venv\Scripts\python.exe -m pip install -r requirements-ai.txt
ollama pull qwen2.5:3b
ollama pull embeddinggemma
set CITEBODH_AI=1
.venv\Scripts\python.exe launch.py
```

For macOS or Linux use the corresponding Python path and `export CITEBODH_AI=1`. In **My library** select **Retry indexing** for files uploaded before enabling AI. The personal model data is held in `data/chroma`. Keep the same embedding model for an existing collection. A different embedding space requires a fresh index. When using the Python AI option, retain the AI dependencies for managing the vector data.

## Docker configuration

Copy `.env.example` to `.env` to customize Compose values. The Python launcher reads shell environment variables directly. Docker uses separate named volumes for PostgreSQL, Chroma and the signing key, and Ollama models. Back up all of these before upgrading. Changing the database password after bootstrap also requires changing that role's password in PostgreSQL.

| Variable | Use |
| --- | --- |
| CITEBODH_DATA | Writable directory for SQLite, the session key and Chroma |
| DATABASE_URL | PostgreSQL connection URL, absent for SQLite |
| CITEBODH_AI | Set to 1 for Ollama and Chroma |
| OLLAMA_URL | Trusted model server, default http://127.0.0.1:11434 |
| CHAT_MODEL, EMBED_MODEL | Default qwen2.5:3b and embeddinggemma |
| ALLOW_DEMO | Set to 0 to show sign-in on the first visit |
| JWT_SECRET | Optional explicit key, at least 32 random characters |
| COOKIE_SECURE | Set to 1 only under HTTPS |
| OCR_LANG, TESSERACT_CMD | OCR languages and optional executable path |
| CITEBODH_PORT | Host port mapped by Compose, default 8000 |

The app is served on loopback. Use one API process for the embedded Chroma client. If a model pull fails, check the Docker network, available disk space and `docker compose logs models`. Run `docker compose up --build` again after fixing the issue. A cold model on a CPU may take a while to answer. Background indexing runs in the API process. A restart can interrupt it. Use **Retry indexing** for affected files. The library refreshes about every 15 seconds while unindexed files remain.

## Frontend development

The ZIP contains a ready-to-run React build using a compact local bar chart and compiled utility styles. The editable build uses Vite, Tailwind CSS and Recharts. The two charts consume the same daily counts. The Python server also serves the rebuilt files after a browser refresh. Keep the bundled build as a backup before replacing it.

With Node.js 22 or newer, run in a second terminal while FastAPI runs on port 8000.

```sh
cd frontend
npm install
npm run dev
```

Open the address printed by Vite. The development proxy forwards /api to the backend. Run `npm run build` for a fresh distribution. Third-party icon, font and runtime notices are in `frontend/public/NOTICE.txt`. The illustration is an original generated asset.

## Common issues

| Symptom | What to check |
| --- | --- |
| No browser window | Keep the terminal open and visit http://127.0.0.1:8000 directly. Opening index.html from disk will not start FastAPI. |
| Missing Python or pip | Install Python 3.12 with pip, launcher and PATH enabled. On Debian install the matching python3-venv package. |
| Permission or path errors | Extract the whole folder to a short, writable path. Avoid launching inside the archive. |
| A private library looks empty | Confirm the email, running mode and database. Demo files and Compose data stay separate from the Python quick start. |
| No text extracted | Unlock the file, check the OCR installation, or try a text PDF. Split very large files into chapters. |
| Weak answer | Select just the relevant documents, use terms from the text and open the quoted source. For paraphrases try the full stack. |
| Invalid session | Enable first-party cookies. Use the same hostname throughout and sign in again after the seven-day session expires. |

## Deployment boundaries

This is a local academic project. It does not provide password recovery, email verification, shared classrooms, public hosting or managed backups. Before making it public, provision a proper HTTPS origin, replace example credentials, disable demos, add account verification, rate limits and quotas, and isolate parsing in a bounded worker. Restrict uploaded content to trusted study materials. The single-process indexer, in-memory ranking and request-based OCR favor personal libraries over large shared deployments. A remote OLLAMA_URL receives question and passage text. Keep the default local configuration for private readings.
