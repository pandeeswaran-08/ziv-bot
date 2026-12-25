from fastapi import APIRouter, HTTPException, status

router = APIRouter(prefix="/documents", tags=["Documents (Planned)"])


@router.post("/upload")
def upload_not_implemented():
    raise HTTPException(
        status_code=status.HTTP_501_NOT_IMPLEMENTED,
        detail="PDF ingestion and retrieval are planned for a later phase.",
    )
