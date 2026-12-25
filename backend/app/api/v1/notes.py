from fastapi import APIRouter, HTTPException, status

router = APIRouter(prefix="/notes", tags=["Notes (Planned)"])


@router.get("/")
def notes_not_implemented():
    raise HTTPException(
        status_code=status.HTTP_501_NOT_IMPLEMENTED,
        detail="Notes sync endpoints are planned for a later phase.",
    )
