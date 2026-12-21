"""Aggregate dashboard charts from persisted complaint and ticket history records."""
from collections import Counter
from datetime import timezone


def _month(value):
    if value.tzinfo:
        value = value.astimezone(timezone.utc)
    return value.strftime("%Y-%m")


def complaint_metrics(complaints):
    statuses = Counter()
    submissions = Counter()
    resolutions = Counter()
    for complaint in complaints:
        if complaint.ticket:
            statuses[complaint.ticket.ticket_status] += 1
            # Count a ticket once, in the month it first reached resolved.
            for event in complaint.ticket.history:
                if event.new_status == "RESOLVED":
                    resolutions[_month(event.updated_at)] += 1
                    break
        if complaint.created_at:
            submissions[_month(complaint.created_at)] += 1
    return {
        "status_chart": [{"name": status.replace("_", " ").title(), "value": count}
                         for status, count in sorted(statuses.items())],
        "submission_trend": [{"month": month, "count": count} for month, count in sorted(submissions.items())],
        "resolution_trend": [{"month": month, "count": count} for month, count in sorted(resolutions.items())],
    }
