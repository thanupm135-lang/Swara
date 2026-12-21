from routers.auth import router as auth_router
from routers.ai import router as ai_router
from routers.departments import router as departments_router
from routers.uploads import router as uploads_router
from routers.notifications import router as notifications_router
from routers.student import router as student_router
from routers.staff import router as staff_router
from routers.admin import router as admin_router

__all__ = [
    "auth_router",
    "ai_router",
    "departments_router",
    "uploads_router",
    "notifications_router",
    "student_router",
    "staff_router",
    "admin_router",
]
