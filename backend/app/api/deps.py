from typing import Optional
from fastapi import Depends, HTTPException, Request, status
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.models.login_session import LoginSession

# Single-user app: no authentication / permission matrix needed yet. This
# module exists to mirror ReplyPilot's dependency structure so future auth can
# slot in here (a JWT dependency would live alongside get_db and every route
# would add `Authorized = Depends(require_auth)`).
__all__ = ["get_db", "require_auth"]


def require_auth(request: Request, db: Session = Depends(get_db)) -> Optional[LoginSession]:
    """Authentication dependency that validates session token."""
    token = request.cookies.get("session_token") or request.headers.get("authorization")

    if token and token.startswith("Bearer "):
        token = token[7:]

    if not token:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Not authenticated")

    session = db.query(LoginSession).filter(LoginSession.token == token).first()
    if not session:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid session")

    if not session.is_valid():
        db.delete(session)
        db.commit()
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Session expired")

    return session
