# ZIV Mini — Personal Assistant

Cleanly separated full-stack repository with **React + TypeScript** (`frontend/`), **Python FastAPI** (`backend/`), and **Kotlin Android WebView** (`android/`).

## Project Structure

```text
.
├── frontend/     # React + TypeScript + Vite web app (offline-ready except Chat/Voice)
├── backend/      # Python FastAPI backend (Auth, Groq Chat, Gemini Voice, SQLite/PostgreSQL)
├── android/      # Kotlin native Android WebView shell (Alarm, Screen Time, Voice, Storage)
├── releases/     # Prebuilt Android debug APK
└── render.yaml   # Render.com Blueprint for backend deployment
```

## 1. Run Frontend (Web App)

```powershell
cd frontend
npm install
npm run dev
```

Production build:
```powershell
npm run build
```

## 2. Run Backend (Local)

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
# Add JWT_SECRET_KEY, GROQ_API_KEY, and GEMINI_API_KEY in backend/.env
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

## 3. Deploy Backend on Render.com

1. Push this repository to GitHub.
2. In [Render Dashboard](https://dashboard.render.com/), click **New → Blueprint** and select `pandeeswaran-08/ziv-bot`.
3. Render automatically reads [render.yaml](render.yaml) (`rootDir: backend`).
4. Set these secret Environment Variables in Render:
   - `GROQ_API_KEY`
   - `GEMINI_API_KEY`
   - `CORS_ORIGINS` (e.g., `https://your-web-app.com,https://appassets.androidplatform.net`)
5. Deploy! Health check endpoint: `/health`.

After deployment, set `VITE_API_BASE_URL=https://<your-render-service>.onrender.com` when building `frontend/`.

## 4. Android Debug APK

- **Build:** Run `gradle assembleDebug` inside `android/` (automatically syncs `frontend/dist`).
- **Output:** `android/app/build/outputs/apk/debug/app-debug.apk`
