from datetime import datetime, timezone

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.security import (
    create_access_token,
    generate_refresh_token,
    hash_password,
    hash_refresh_token,
    verify_password,
)
from app.models.user import User
from app.repositories.user_repository import UserRepository
from app.schemas.auth import LoginRequest, RegisterRequest, TokenResponse


class AuthService:
    def __init__(self, db: Session):
        self.repo = UserRepository(db)

    def register(self, payload: RegisterRequest) -> User:
        existing = self.repo.get_by_email(payload.email)
        if existing is not None:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="An account with this email already exists.",
            )
        password_hash = hash_password(payload.password)
        return self.repo.create_user(
            email=payload.email,
            password_hash=password_hash,
            display_name=payload.display_name,
        )

    def login(self, payload: LoginRequest) -> TokenResponse:
        user = self.repo.get_by_email(payload.email)
        if user is None or not verify_password(payload.password, user.password_hash):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid email or password.",
            )
        return self._issue_tokens(user)

    def refresh(self, raw_refresh_token: str) -> TokenResponse:
        token_hash = hash_refresh_token(raw_refresh_token)
        record = self.repo.get_refresh_token_by_hash(token_hash)
        if record is None or record.revoked_at is not None:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid or revoked refresh token.",
            )

        expires_at = record.expires_at
        if expires_at.tzinfo is None:
            expires_at = expires_at.replace(tzinfo=timezone.utc)
        if expires_at <= datetime.now(timezone.utc):
            self.repo.revoke_refresh_token(record)
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Refresh token has expired.",
            )

        user = self.repo.get_by_id(record.user_id)
        if user is None:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="User account not found.",
            )

        # Rotate refresh token
        raw_new, hash_new, new_expires_at = generate_refresh_token()
        new_record = self.repo.store_refresh_token(user.id, hash_new, new_expires_at)
        self.repo.revoke_refresh_token(record, replaced_by_id=new_record.id)

        access_token = create_access_token(user.id, user.email)
        return TokenResponse(
            access_token=access_token,
            refresh_token=raw_new,
            expires_in=settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60,
        )

    def logout(self, raw_refresh_token: str) -> None:
        token_hash = hash_refresh_token(raw_refresh_token)
        record = self.repo.get_refresh_token_by_hash(token_hash)
        if record is not None and record.revoked_at is None:
            self.repo.revoke_refresh_token(record)

    def _issue_tokens(self, user: User) -> TokenResponse:
        access_token = create_access_token(user.id, user.email)
        raw_refresh, refresh_hash, expires_at = generate_refresh_token()
        self.repo.store_refresh_token(user.id, refresh_hash, expires_at)
        return TokenResponse(
            access_token=access_token,
            refresh_token=raw_refresh,
            expires_in=settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60,
        )
