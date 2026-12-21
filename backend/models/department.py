from datetime import datetime, timezone
from sqlalchemy import (
    Boolean,
    Column,
    DateTime,
    ForeignKey,
    Integer,
    String,
)
from sqlalchemy.orm import relationship

from database import Base


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


class Department(Base):
    __tablename__ = "departments"

    department_id = Column(Integer, primary_key=True, autoincrement=True, index=True)
    department_name = Column(String(120), unique=True, nullable=False, index=True)
    department_code = Column(String(20), unique=True, nullable=False, index=True)
    is_academic = Column(Boolean, nullable=False, default=False)
    description = Column(String(255), nullable=True)
    hod_id = Column(
        Integer,
        ForeignKey("users.user_id", ondelete="SET NULL", use_alter=True, name="fk_departments_hod_id"),
        nullable=True,
    )
    created_at = Column(DateTime(timezone=True), nullable=False, default=utcnow)

    # Relationships
    members = relationship(
        "User",
        back_populates="department",
        foreign_keys="User.department_id",
    )
    hod = relationship(
        "User",
        foreign_keys=[hod_id],
        post_update=True,
    )
    assigned_complaints = relationship(
        "Complaint",
        back_populates="assigned_department",
        foreign_keys="Complaint.assigned_department_id",
    )
