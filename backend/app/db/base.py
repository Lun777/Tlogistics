from sqlalchemy.orm import DeclarativeBase


class Base(DeclarativeBase):
    pass


try:
    from app import models
except Exception:
    pass
