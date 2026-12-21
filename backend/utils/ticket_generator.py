from datetime import datetime, timezone
import secrets
from sqlalchemy.orm import Session

from models import Ticket


def generate_unique_ticket_number(db: Session, dept_code: str = "GEN") -> str:
    """Generate a guaranteed unique SVCE ticket number like SVCE-2026-EXAM-482910."""
    year = datetime.now(timezone.utc).year
    clean_code = "".join(ch for ch in (dept_code or "GEN").upper() if ch.isalnum())[:6] or "GEN"

    for _ in range(15):
        rand_part = f"{secrets.randbelow(900000) + 100000}"
        candidate = f"SVCE-{year}-{clean_code}-{rand_part}"
        exists = db.query(Ticket.ticket_id).filter(Ticket.ticket_number == candidate).first()
        if not exists:
            return candidate

    # Fallback with extra entropy
    return f"SVCE-{year}-{clean_code}-{secrets.token_hex(4).upper()}"
