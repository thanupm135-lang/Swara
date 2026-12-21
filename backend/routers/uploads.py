from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from authentication import get_current_user
from database import get_db
from models import Complaint, User, UserRole
from utils import get_audio_file_path

router = APIRouter(prefix="/api/uploads", tags=["Uploads"])


@router.get("/audio/{filename}")
def stream_audio(
    filename: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Stream complaint audio with strict authorization checks."""
    complaint = db.query(Complaint).filter(Complaint.complaint_audio == filename).first()
    if complaint:
        if current_user.role == UserRole.STUDENT.value and complaint.student_user_id != current_user.user_id:
            raise HTTPException(status_code=403, detail="Not authorized to access this audio file.")
        if current_user.role == UserRole.DEPARTMENT_STAFF.value:
            if complaint.is_sensitive or complaint.assigned_department_id != current_user.department_id:
                raise HTTPException(status_code=403, detail="Not authorized to access this department's audio file.")

    path = get_audio_file_path(filename)
    return FileResponse(path)
