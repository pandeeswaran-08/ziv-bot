import httpx
from fastapi import APIRouter, HTTPException, status
from pydantic import BaseModel, Field

from app.core.config import settings

router = APIRouter(prefix="/voice", tags=["Voice"])


class VoiceRespondRequest(BaseModel):
    transcript: str = Field(min_length=1, max_length=2000)
    language: str = Field(default="en-IN", max_length=16)


class VoiceRespondResponse(BaseModel):
    reply: str


VOICE_SYSTEM_PROMPT = (
    "You are ZIV Mini, a calm personal voice assistant. "
    "Keep every answer short (1 to 3 sentences), natural to speak aloud, with no markdown symbols. "
    "If the user speaks Tamil or Tanglish, reply in natural Tanglish/English."
)


@router.post("/respond", response_model=VoiceRespondResponse)
async def voice_respond(payload: VoiceRespondRequest) -> VoiceRespondResponse:
    if not settings.GEMINI_API_KEY.strip():
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Voice assistant is not configured yet.",
        )

    url = f"https://generativelanguage.googleapis.com/v1beta/models/{settings.GEMINI_MODEL}:generateContent"
    body = {
        "system_instruction": {"parts": [{"text": VOICE_SYSTEM_PROMPT}]},
        "contents": [{"role": "user", "parts": [{"text": payload.transcript}]}],
        "generationConfig": {"temperature": 0.6, "maxOutputTokens": 180},
    }

    try:
        async with httpx.AsyncClient(timeout=25.0) as client:
            res = await client.post(
                url,
                headers={
                    "x-goog-api-key": settings.GEMINI_API_KEY,
                    "Content-Type": "application/json",
                },
                json=body,
            )
    except httpx.RequestError:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Unable to reach voice assistant right now.",
        )

    if res.status_code != 200:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Voice assistant returned an error. Please check your key or try again.",
        )

    data = res.json()
    parts = (
        data.get("candidates", [{}])[0]
        .get("content", {})
        .get("parts", [])
    )
    reply = " ".join(p.get("text", "") for p in parts if isinstance(p, dict)).strip()
    if not reply:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Received an empty voice reply.",
        )

    return VoiceRespondResponse(reply=reply)
