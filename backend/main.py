import logging

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError

from config import settings
from database import engine
from middleware import register_exception_handlers
from routers import (
    admin_router,
    ai_router,
    auth_router,
    departments_router,
    notifications_router,
    staff_router,
    student_router,
    uploads_router,
)

app = FastAPI(
    title=settings.PROJECT_NAME,
    version=settings.VERSION,
    description=(
        "SVCE Smart Multilingual Voice-Based Complaint Management System. "
        "Uses PostgreSQL + SQLAlchemy 2.x + Alembic and 100% free open-source AI."
    ),
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

register_exception_handlers(app)

app.include_router(auth_router)
app.include_router(ai_router)
app.include_router(departments_router)
app.include_router(uploads_router)
app.include_router(notifications_router)
app.include_router(student_router)
app.include_router(staff_router)
app.include_router(admin_router)


@app.get("/", tags=["Health"])
def root():
    return {
        "project": settings.PROJECT_NAME,
        "version": settings.VERSION,
        "status": "Backend running",
        "ai_policy": "Free & Open-Source Only (Zero Paid APIs)",
    }


@app.get("/api/health", tags=["Health"])
def health_check():
    return {"status": "ok", "version": settings.VERSION}


@app.get("/api/health/database", tags=["Health"])
def database_health():
    """Check database readiness independently of application liveness."""
    try:
        with engine.connect() as connection:
            connection.execute(text("SELECT 1"))
    except SQLAlchemyError:
        logging.getLogger(__name__).exception("Database readiness check failed")
        raise HTTPException(status_code=503, detail="Database unavailable") from None
    return {"status": "ok"}
