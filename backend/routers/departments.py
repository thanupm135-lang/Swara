from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import func
from sqlalchemy.orm import Session, joinedload

from database import get_db
from models import Complaint, Department, User, UserRole
from services.serializers import serialize_department

router = APIRouter(prefix="/api/departments", tags=["Departments"])


@router.get("")
def list_departments(db: Session = Depends(get_db)):
    depts = db.query(Department).options(joinedload(Department.hod)).order_by(Department.department_name).all()
    staff_counts = dict(
        db.query(User.department_id, func.count(User.user_id))
        .filter(User.role == UserRole.DEPARTMENT_STAFF.value)
        .group_by(User.department_id)
        .all()
    )
    complaint_counts = dict(
        db.query(Complaint.assigned_department_id, func.count(Complaint.complaint_id))
        .group_by(Complaint.assigned_department_id)
        .all()
    )
    return {
        "departments": [
            serialize_department(
                d,
                staff_count=staff_counts.get(d.department_id, 0),
                complaint_count=complaint_counts.get(d.department_id, 0),
            )
            for d in depts
        ]
    }


@router.get("/{department_id}")
def get_department(department_id: int, db: Session = Depends(get_db)):
    dept = db.query(Department).options(joinedload(Department.hod)).filter(Department.department_id == department_id).first()
    if not dept:
        raise HTTPException(status_code=404, detail="Department not found.")
    return {"department": serialize_department(dept)}
