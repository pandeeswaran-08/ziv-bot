from fastapi import APIRouter

from app.api.v1 import auth, chat, documents, memory, notes, tasks, users, voice

api_router = APIRouter(prefix="/api/v1")
api_router.include_router(auth.router)
api_router.include_router(users.router)
api_router.include_router(chat.router)
api_router.include_router(documents.router)
api_router.include_router(notes.router)
api_router.include_router(tasks.router)
api_router.include_router(memory.router)
api_router.include_router(voice.router)
