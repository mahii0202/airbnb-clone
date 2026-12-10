from typing import Annotated

from fastapi import Depends, Request
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.db import get_db
from app.core.errors import Unauthorized
from app.core.security import read_token
from app.models import User
from app.repositories import users as users_repo

DB = Annotated[Session, Depends(get_db)]


def optional_user(request: Request, db: DB) -> User | None:
    token = request.cookies.get(get_settings().cookie_name)
    user_id = read_token(token) if token else None
    return users_repo.get(db, user_id) if user_id else None


def current_user(user: Annotated[User | None, Depends(optional_user)]) -> User:
    if user is None:
        raise Unauthorized()
    return user


CurrentUser = Annotated[User, Depends(current_user)]
