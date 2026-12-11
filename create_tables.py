import app.db.base  # noqa
from app.db.session import Base, engine

Base.metadata.create_all(bind=engine)
