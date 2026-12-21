from datetime import datetime, timezone
from sqlalchemy import Column, DateTime, ForeignKey, Integer, Text
from sqlalchemy.orm import relationship

from database import Base


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


class ComplaintResponse(Base):
    __tablename__ = "complaint_responses"

    response_id = Column(Integer, primary_key=True, autoincrement=True, index=True)
    complaint_id = Column(
        Integer,
        ForeignKey("complaints.complaint_id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    staff_id = Column(
        Integer,
        ForeignKey("users.user_id", ondelete="SET NULL"),
        nullable=True,
    )
    response_remarks = Column(Text, nullable=False)
    resolution_details = Column(Text, nullable=True)
    response_date = Column(DateTime(timezone=True), nullable=False, default=utcnow)

    # Relationships
    complaint = relationship("Complaint", back_populates="responses")
    staff = relationship("User", back_populates="responses", foreign_keys=[staff_id])
