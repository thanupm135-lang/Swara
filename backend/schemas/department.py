from pydantic import BaseModel, Field


class DepartmentCreate(BaseModel):
    department_name: str = Field(..., min_length=2, max_length=120)
    department_code: str = Field(..., min_length=2, max_length=20)
    is_academic: bool = False
    description: str | None = Field(default=None, max_length=255)
    hod_id: int | None = None


class DepartmentUpdate(BaseModel):
    department_name: str | None = Field(default=None, min_length=2, max_length=120)
    department_code: str | None = Field(default=None, min_length=2, max_length=20)
    is_academic: bool | None = None
    description: str | None = Field(default=None, max_length=255)
    hod_id: int | None = None


class DepartmentOut(BaseModel):
    department_id: int
    department_name: str
    department_code: str
    is_academic: bool
    description: str | None = None
    hod_id: int | None = None
    hod_name: str | None = None
    staff_count: int = 0
    complaint_count: int = 0
