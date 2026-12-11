from sqlalchemy import Column, DateTime, Integer, String, Text
from sqlalchemy.sql import func

from app.db.session import Base


class Ticket(Base):
    __tablename__ = "tickets"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, index=True)
    content = Column(Text, nullable=False)

    category = Column(String)
    priority = Column(String)
    sentiment = Column(String)
    action = Column(String, nullable=True)
    response = Column(Text, nullable=True)
    ai_confidence = Column(Integer)

    created_at = Column(DateTime(timezone=True), server_default=func.now())
