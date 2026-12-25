from typing import List, Literal

import httpx
from fastapi import APIRouter, HTTPException, status
from pydantic import BaseModel, Field

from app.core.config import settings

router = APIRouter(prefix="/chat", tags=["Chat"])


class ChatHistoryItem(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(max_length=4000)


class ChatMessageRequest(BaseModel):
    message: str = Field(min_length=1, max_length=4000)
    mode: Literal["Balanced", "Deep", "Quick"] = "Balanced"
    history: List[ChatHistoryItem] = Field(default_factory=list, max_length=12)


class ChatMessageResponse(BaseModel):
    reply: str


SYSTEM_PROMPT = (
    "You are ZIV Mini, a calm, helpful personal assistant. "
    "Reply clearly, concisely, and naturally. "
    "If the user writes in Tamil or Tanglish, reply in natural Tanglish/English to match their style."
)

MODE_SETTINGS = {
    "Quick": {"temperature": 0.4, "max_tokens": 220},
    "Balanced": {"temperature": 0.6, "max_tokens": 512},
    "Deep": {"temperature": 0.5, "max_tokens": 900},
}


@router.post("/message", response_model=ChatMessageResponse)
async def chat_message(payload: ChatMessageRequest) -> ChatMessageResponse:
    if not settings.GROQ_API_KEY.strip():
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Chat service is not configured yet.",
        )

    cfg = MODE_SETTINGS.get(payload.mode, MODE_SETTINGS["Balanced"])
    messages = [{"role": "system", "content": SYSTEM_PROMPT}]
    for item in payload.history[-10:]:
        messages.append({"role": item.role, "content": item.content})
    messages.append({"role": "user", "content": payload.message})

    try:
        async with httpx.AsyncClient(timeout=30.0) as client:
            res = await client.post(
                "https://api.groq.com/openai/v1/chat/completions",
                headers={
                    "Authorization": f"Bearer {settings.GROQ_API_KEY}",
                    "Content-Type": "application/json",
                },
                json={
                    "model": settings.GROQ_MODEL,
                    "messages": messages,
                    "temperature": cfg["temperature"],
                    "max_tokens": cfg["max_tokens"],
                },
            )
    except httpx.RequestError:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Unable to reach chat service right now. Check your internet connection.",
        )

    if res.status_code != 200:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Chat service returned an error. Please try again.",
        )

    data = res.json()
    reply = (
        data.get("choices", [{}])[0]
        .get("message", {})
        .get("content", "")
        .strip()
    )
    if not reply:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Received an empty reply. Please try again.",
        )

    return ChatMessageResponse(reply=reply)
