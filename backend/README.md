# ZIV Backend (FastAPI)

Single Python FastAPI backend for **ZIV Mini** (Phase 4: Authentication, Database Foundation, Secure Storage, and API v1).

## Windows Setup

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
# Edit .env and set a secure random JWT_SECRET_KEY
```

## Database Migrations (Alembic)

```powershell
alembic upgrade head
```

## Run Server

```powershell
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

- Health Check: `http://127.0.0.1:8000/health`
- Swagger Docs: `http://127.0.0.1:8000/docs`

## Run Tests

```powershell
pytest -v
```
