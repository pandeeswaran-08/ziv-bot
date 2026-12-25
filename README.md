# ZIV — Personal AI Assistant (Android + React + FastAPI)

ZIV is a personal AI assistant Android application built with a **React + TypeScript + Vite** frontend (Aether Particle Agent UI) hosted inside a **Kotlin native Android WebView** (`WebViewAssetLoader`), with a planned **Python FastAPI + LangGraph** backend in Phase 3+.

## Current Status

- **Phase 1 (Complete):** Repository inspection, WebView compatibility analysis, system/database/agentic AI architecture, and 8GB RAM hardware feasibility.
- **Phase 2 (Complete):**
  - Ported the 6 Aether Stitch UI screens and WebGL particle bust into `frontend/` (React + TypeScript + Vite + Tailwind CSS + `HashRouter`).
  - Created the native Kotlin Android shell in `android/` (`com.ziv.assistant`) with `WebViewAssetLoader` serving bundled `frontend/dist/` assets at `https://appassets.androidplatform.net/assets/www/index.html`.
  - Implemented typed `@JavascriptInterface` bridge (`ZivNative`), native `SpeechRecognizer` (`en-IN` / `ta-IN` with fallback), `TextToSpeech`, Storage Access Framework PDF picker (`content://` URIs), `EncryptedSharedPreferences` token storage, and local notification channel/test support.

## Project Structure

```text
.
├── frontend/          # React + TypeScript + Vite UI (Aether design)
├── android/           # Kotlin native Android WebView shell
└── (stitch folders)   # Original static Stitch UI prototypes (preserved)
```

## Build & Run

### 1. Build React Frontend
```powershell
cd frontend
npm install
npm run build
```

### 2. Build Android Debug APK
The Gradle task `:app:syncReactAssets` automatically copies `frontend/dist/` into `android/app/src/main/assets/www/` before `preBuild`:
```powershell
cd android
$env:JAVA_HOME = "C:\Program Files\Android\Android Studio\jbr"
$env:ANDROID_HOME = "$env:LOCALAPPDATA\Android\Sdk"
# Run Gradle (e.g., via Android Studio or cached Gradle binary)
gradle testDebugUnitTest assembleDebug --no-daemon
```
Output APK: `android/app/build/outputs/apk/debug/app-debug.apk`

### 3. Download & Install Debug APK
- **Direct APK Download:** [ziv-phase2-debug.apk](https://github.com/pandeeswaran-08/ziv-bot/raw/main/releases/ziv-phase2-debug.apk)

Or install via ADB from a local build:
```powershell
adb install -r android/app/build/outputs/apk/debug/app-debug.apk
```
