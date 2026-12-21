import { Check, AlertTriangle, XCircle } from "lucide-react";

const FLOW_STEPS = ["SUBMITTED", "RECEIVED", "ASSIGNED", "IN_PROGRESS", "RESOLVED"];

export default function StatusTimeline({ currentStatus }) {
  const status = (currentStatus || "SUBMITTED").toUpperCase();

  if (status === "REJECTED") {
    return (
      <div className="sw-alert sw-alert-error">
        <XCircle size={18} />
        This complaint was marked as <strong>REJECTED</strong>. Review remarks below for details.
      </div>
    );
  }

  const currentIndex = status === "ESCALATED" ? 3 : FLOW_STEPS.indexOf(status);

  return (
    <div>
      {status === "ESCALATED" && (
        <div className="sw-alert sw-alert-warning" style={{ marginBottom: 10 }}>
          <AlertTriangle size={16} />
          Ticket is currently <strong>ESCALATED</strong> for priority review.
        </div>
      )}
      <div className="sw-stepper">
        {FLOW_STEPS.map((step, idx) => {
          const isDone = idx < currentIndex || status === "RESOLVED";
          const isCurrent = idx === currentIndex && status !== "RESOLVED";
          return (
            <div
              key={step}
              className={`sw-step ${isDone ? "done" : ""} ${isCurrent ? "current" : ""}`}
            >
              <div className="sw-step-dot">{isDone ? <Check size={15} /> : idx + 1}</div>
              <div className="sw-step-label">{step.replace("_", " ")}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
