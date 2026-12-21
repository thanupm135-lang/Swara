from pydantic import BaseModel, Field


class ComplaintCreateRequest(BaseModel):
    title: str = Field(..., min_length=4, max_length=200)
    original_text: str = Field(..., min_length=5, max_length=5000)
    preferred_language: str | None = None
    complaint_audio: str | None = None
    formatted_complaint: str | None = Field(default=None, max_length=6000)
    # Note: Student CANNOT specify arbitrary department_id — backend AI routing determines it!


class StaffActionRequest(BaseModel):
    remarks: str = Field(..., min_length=2, max_length=2000)
    resolution_details: str | None = Field(default=None, max_length=3000)


class StaffStatusUpdateRequest(BaseModel):
    status: str
    remarks: str = Field(..., min_length=2, max_length=2000)
    resolution_details: str | None = Field(default=None, max_length=3000)


class AdminReassignRequest(BaseModel):
    department_id: int
    staff_id: int | None = None
    remarks: str = Field(default="Reassigned by Admin after routing review.", max_length=1000)


class UserStatusUpdateRequest(BaseModel):
    account_status: str
    remarks: str | None = None
