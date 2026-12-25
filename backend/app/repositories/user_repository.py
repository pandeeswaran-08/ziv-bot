import uuid
from datetime import datetime, timezone
from typing import Optional

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.user import RefreshToken, User, UserPreference


class UserRepository:
    def __init__(self, db: Session):
        self.db = db

    def get_by_email(self, email: str) -> Optional[User]:
        stmt = select(User).where(User.email == email.lower())
        return self.db.scalar(stmt)

    def get_by_id(self, user_id: uuid.UUID) -> Optional[User]:
        stmt = select(User).where(User.id == user_id)
        return self.db.scalar(stmt)

    def create_user(self, email: str, password_hash: str, display_name: Optional[str] = None) -> User:
        user = User(
            email=email.lower(),
            password_hash=password_hash,
            display_name=display_name,
        )
        self.db.add(user)
        self.db.flush()

        pref = UserPreference(user_id=user.id)
        self.db.add(pref)
        self.db.commit()
        self.db.refresh(user)
        return user

    def store_refresh_token(self, user_id: uuid.UUID, token_hash: str, expires_at: datetime) -> RefreshToken:
        record = RefreshToken(
            user_id=user_id,
            token_hash=token_hash,
            expires_at=expires_at,
        )
        self.db.add(record)
        self.db.commit()
        self.db.refresh(record)
        return record

    def get_refresh_token_by_hash(self, token_hash: str) -> Optional[RefreshToken]:
        stmt = select(RefreshToken).where(RefreshToken.token_hash == token_hash)
        return self.db.scalar(stmt)

    def revoke_refresh_token(
        self,
        record: RefreshToken,
        replaced_by_id: Optional[uuid.UUID] = None,
    ) -> None:
        record.revoked_at = datetime.now(timezone.utc)
        if replaced_by_id is not None:
            record.replaced_by_id = replaced_by_id
        self.db.add(record)
        self.db.commit()
