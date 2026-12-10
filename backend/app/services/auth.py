from sqlalchemy.orm import Session

from app.core.errors import Conflict, Unauthorized
from app.core.security import hash_password, verify_password
from app.models import User
from app.repositories import users as users_repo


def signup(db: Session, name: str, email: str, password: str) -> User:
    if users_repo.get_by_email(db, email):
        raise Conflict("EMAIL_TAKEN", "An account with this email already exists")
    user = users_repo.add(
        db, User(name=name.strip(), email=email.lower(), password_hash=hash_password(password))
    )
    db.commit()
    return user


def login(db: Session, email: str, password: str) -> User:
    user = users_repo.get_by_email(db, email)
    # Same message whether the email or the password is wrong (don't reveal which).
    if user is None or not verify_password(password, user.password_hash):
        raise Unauthorized("Email or password is incorrect")
    return user
