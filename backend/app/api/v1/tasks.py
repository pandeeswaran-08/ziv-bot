from fastapi import APIRouter, HTTPException, status

router = APIRouter(prefix="/tasks", tags=["Tasks (Planned)"])


@router.get("/")
def tasks_not_implemented():
    raise HTTPException(
        status_code=status.HTTP_501_NOT_IMPLEMENTED,
        detail="Tasks sync endpoints are planned for a later phase.",
    )
