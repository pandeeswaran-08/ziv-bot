from fastapi import APIRouter, HTTPException, status

router = APIRouter(prefix="/memory", tags=["Memory (Planned)"])


@router.get("/")
def memory_not_implemented():
    raise HTTPException(
        status_code=status.HTTP_501_NOT_IMPLEMENTED,
        detail="Memory endpoints are planned for a later phase.",
    )
