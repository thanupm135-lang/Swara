from datetime import datetime, timezone
from types import SimpleNamespace

from services.dashboard_metrics import complaint_metrics


def test_empty_dashboard():
    assert complaint_metrics([]) == {
        "status_chart": [], "submission_trend": [], "resolution_trend": [],
    }


def test_counts_use_ticket_status_and_first_resolution():
    submitted = datetime(2026, 1, 4, tzinfo=timezone.utc)
    resolved = datetime(2026, 2, 8, tzinfo=timezone.utc)
    ticket = SimpleNamespace(ticket_status="RESOLVED", history=[
        SimpleNamespace(new_status="RESOLVED", updated_at=resolved),
        SimpleNamespace(new_status="RESOLVED", updated_at=resolved),
    ])
    result = complaint_metrics([SimpleNamespace(created_at=submitted, ticket=ticket)])
    assert result["status_chart"] == [{"name": "Resolved", "value": 1}]
    assert result["submission_trend"] == [{"month": "2026-01", "count": 1}]
    assert result["resolution_trend"] == [{"month": "2026-02", "count": 1}]
