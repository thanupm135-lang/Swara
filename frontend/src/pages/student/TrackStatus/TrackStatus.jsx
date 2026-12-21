import { useState } from "react";
import { MapPin } from "lucide-react";
import { StatusBadge, UrgencyBadge } from "../../../components/StatusBadge";
import StatusTimeline from "../../../components/StatusTimeline";
import { studentService } from "../../../services/portalServices";
import { extractErrorMessage } from "../../../services/api";

export default function TrackStatusPage() {
  const [ticketNumber, setTicketNumber] = useState("");
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleTrack = async (e) => {
    e.preventDefault();
    if (!ticketNumber.trim()) return;
    setLoading(true);
    setError("");
    setResult(null);
    try {
      const res = await studentService.trackTicket(ticketNumber);
      setResult(res.complaint);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <div className="sw-card" style={{ marginBottom: 20 }}>
        <h3 className="sw-card-title" style={{ marginBottom: 10 }}>
          <MapPin size={18} color="#087F8C" /> Track Complaint Status
        </h3>
        <form onSubmit={handleTrack} style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <input
            className="sw-input"
            style={{ flex: 1, minWidth: 260 }}
            value={ticketNumber}
            onChange={(e) => setTicketNumber(e.target.value)}
            placeholder="Enter your Ticket Number (e.g., SVCE-2026-EXAM-123456)"
          />
          <button type="submit" className="sw-btn sw-btn-primary" disabled={loading}>
            {loading ? "Searching..." : "Track Ticket"}
          </button>
        </form>
        {error && <div className="sw-alert sw-alert-error" style={{ marginTop: 12 }}>{error}</div>}
      </div>

      {result && (
        <div className="sw-card">
          <div className="sw-card-header">
            <div>
              <span className="sw-ticket-code">{result.ticket_number}</span>
              <h3 className="sw-card-title" style={{ marginTop: 8 }}>{result.title}</h3>
              <p className="sw-card-sub">
                Department: <strong>{result.assigned_department_name}</strong> • Urgency:{" "}
                <UrgencyBadge urgency={result.urgency} />
              </p>
            </div>
            <StatusBadge status={result.ticket_status} />
          </div>

          <StatusTimeline currentStatus={result.ticket_status} />

          {result.responses?.length > 0 && (
            <div style={{ marginTop: 16 }}>
              <h4 style={{ margin: "0 0 8px", fontSize: "0.92rem" }}>Staff Remarks &amp; Resolution</h4>
              {result.responses.map((r) => (
                <div key={r.response_id} className="sw-notif-item">
                  <div>
                    <strong>{r.staff_name}</strong>
                    <p style={{ margin: "4px 0 0", fontSize: "0.86rem" }}>{r.response_remarks}</p>
                    {r.resolution_details && (
                      <p style={{ margin: "4px 0 0", fontSize: "0.84rem", color: "#047857" }}>
                        <strong>Resolution:</strong> {r.resolution_details}
                      </p>
                    )}
                  </div>
                  <span style={{ fontSize: "0.73rem", color: "#5a7276" }}>
                    {new Date(r.response_date).toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          )}

          <div style={{ marginTop: 16 }}>
            <h4 style={{ margin: "0 0 8px", fontSize: "0.92rem" }}>Status History</h4>
            {(result.history || []).map((h) => (
              <div
                key={h.history_id}
                style={{
                  padding: "9px 12px",
                  borderLeft: "3px solid #087F8C",
                  background: "#f4fbfa",
                  borderRadius: 6,
                  marginBottom: 8,
                  fontSize: "0.84rem",
                }}
              >
                <strong>{h.new_status.replace("_", " ")}</strong> — {h.remarks}{" "}
                <span style={{ color: "#5a7276", fontSize: "0.74rem" }}>
                  ({new Date(h.updated_at).toLocaleString()})
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
