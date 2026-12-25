import hashlib
import uuid
from dataclasses import dataclass
from pathlib import Path

from fastapi import HTTPException, UploadFile, status

from app.core.config import settings


ALLOWED_PDF_MIME_TYPES = {"application/pdf"}


@dataclass(frozen=True)
class StoredDocumentMeta:
    original_filename: str
    stored_filename: str
    size_bytes: int
    file_hash: str
    mime_type: str


class DocumentStorageService:
    """Secure local storage foundation for future PDF ingestion (no parsing/RAG yet)."""

    def __init__(self, base_dir: Path | None = None):
        self.base_dir = (base_dir or settings.storage_path).resolve()
        self.base_dir.mkdir(parents=True, exist_ok=True)

    async def save_pdf(self, upload: UploadFile, user_id: uuid.UUID) -> StoredDocumentMeta:
        filename = (upload.filename or "").strip()
        if not filename.lower().endswith(".pdf"):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Only .pdf files are accepted.",
            )
        if upload.content_type not in ALLOWED_PDF_MIME_TYPES:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid MIME type. Expected application/pdf.",
            )

        data = await upload.read(settings.max_upload_bytes + 1)
        if len(data) == 0:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Uploaded file is empty.",
            )
        if len(data) > settings.max_upload_bytes:
            raise HTTPException(
                status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
                detail=f"File exceeds maximum allowed size of {settings.MAX_UPLOAD_SIZE_MB} MB.",
            )

        user_dir = (self.base_dir / str(user_id)).resolve()
        if self.base_dir not in user_dir.parents:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid storage target.",
            )
        user_dir.mkdir(parents=True, exist_ok=True)

        stored_name = f"{uuid.uuid4().hex}.pdf"
        target_path = (user_dir / stored_name).resolve()
        if user_dir not in target_path.parents:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid file path.",
            )

        target_path.write_bytes(data)
        digest = hashlib.sha256(data).hexdigest()

        return StoredDocumentMeta(
            original_filename=Path(filename).name,
            stored_filename=f"{user_id}/{stored_name}",
            size_bytes=len(data),
            file_hash=digest,
            mime_type="application/pdf",
        )
