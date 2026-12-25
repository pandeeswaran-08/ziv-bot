# ZIV Mini — Personal Assistant

Your personal assistant for Android & Web — featuring Daily Routine & Screen Time tracking, Monthly Expense visualization, Alarms with phone songs, Notes, Library, Spotify-style Music Player, Day/Night mode, Chat, and Voice Mode.

## Download Android App (APK)

[![Download ZIV Mini APK](https://img.shields.io/badge/Download-ZIV%20Mini%20APK-FFB870?style=for-the-badge&logo=android&logoColor=2C1600)](https://github.com/pandeeswaran-08/ziv-bot/raw/main/releases/ziv-mini-debug.apk)

- **Direct Download:** [ziv-mini-debug.apk](https://github.com/pandeeswaran-08/ziv-bot/raw/main/releases/ziv-mini-debug.apk)
- **Live Backend:** https://ziv-bot.onrender.com ([Health](https://ziv-bot.onrender.com/health) · [Docs](https://ziv-bot.onrender.com/docs))

> All features **except Chat & Voice** work completely offline on your phone.

### Install via ADB
```powershell
adb install -r releases/ziv-mini-debug.apk
```

---

## Project Structure

```text
.
├── frontend/     # React + TypeScript + Vite web app
├── backend/      # Python FastAPI backend (deployed on Render)
├── android/      # Kotlin native Android WebView app
├── releases/     # Prebuilt Android APKs (ziv-mini-debug.apk)
├── render.yaml   # Render.com Blueprint config
└── README.md
```

## Features

- **Home:** Interactive 3D particle centerpiece with Day / Night mode.
- **Chat:** Real-time replies with Thinking animation (powered by `ziv-bot.onrender.com`).
- **Voice Mode:** Speech input/output with live replies (`en-IN` / `ta-IN`).
- **Daily:**
  - **Routine:** Habit checklist, edit/delete, streak badges, SVG progress ring, weekly chart, and Android **Screen Time** monitor.
  - **Alarm:** Schedule alarms with songs picked directly from your phone.
  - **Monthly:** 6-month expense bar chart, category breakdown, and budget tracker.
  - **Tasks:** Edit, confirm, and track daily tasks.
- **Notes & Library:** Search, checklists, file attachment, and offline auto-save.
- **Music Player:** Local phone/PC song playback, equalizer bars, shuffle/repeat, volume, and favorites.
- **Account:** Sign in / Sign up with profile photo & banner upload.

## Local Development

### Frontend
```powershell
cd frontend
npm install
npm run dev
```

### Backend
```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

### Rebuild Android APK
```powershell
cd frontend
npm run build
cd ..\android
gradle assembleDebug --no-daemon
```
