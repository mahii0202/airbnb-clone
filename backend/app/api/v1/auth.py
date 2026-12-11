from fastapi import APIRouter, Response, status

from app.api.deps import DB, CurrentUser
from app.core.config import get_settings
from app.core.security import create_token
from app.schemas.auth import LoginIn, SignupIn, UserOut
from app.services import auth as auth_service

router = APIRouter(prefix="/auth", tags=["auth"])


def _set_session_cookie(response: Response, user_id: int) -> None:
    settings = get_settings()
    response.set_cookie(
        settings.cookie_name,
        create_token(user_id),
        max_age=settings.jwt_expire_days * 24 * 3600,
        httponly=True,  # JavaScript can't read it, so an XSS bug can't steal the session
        secure=settings.cookie_secure,
        samesite="lax",
        path="/",
    )


@router.post("/signup", response_model=UserOut, status_code=status.HTTP_201_CREATED)
def signup(data: SignupIn, db: DB, response: Response):
    user = auth_service.signup(db, data.name, data.email, data.password)
    _set_session_cookie(response, user.id)
    return auth_service.to_out(db, user)


@router.post("/login", response_model=UserOut)
def login(data: LoginIn, db: DB, response: Response):
    user = auth_service.login(db, data.email, data.password)
    _set_session_cookie(response, user.id)
    return auth_service.to_out(db, user)


@router.post("/logout", status_code=status.HTTP_204_NO_CONTENT)
def logout(response: Response):
    settings = get_settings()
    response.delete_cookie(
        settings.cookie_name,
        path="/",
        secure=settings.cookie_secure,
        httponly=True,
        samesite="lax",
    )


@router.get("/me", response_model=UserOut)
def me(db: DB, user: CurrentUser):
    return auth_service.to_out(db, user)
