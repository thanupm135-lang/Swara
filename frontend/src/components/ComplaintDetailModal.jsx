import { useEffect, useState } from "react";
import { X, Volume2, Sparkles, Clock, MessageSquare, ShieldAlert } from "lucide-react";
import api, { extractErrorMessage } from "../services/api";
import { StatusBadge, UrgencyBadge } from "./StatusBadge";
import StatusTimeline from "./StatusTimeline";

export default function ComplaintDetailModal({
  complaint,
  onClose,
  mode = "student", // "student" | "staff" | "admin"
  departments = [],
  onStaffAction = null,
  onAdminReassign = null,
}) {
  const [audioBlobUrl, setAudioBlobUrl] = useState("");
  const [remarks, setRemarks] = useState("");
  const [resolutionDetails, setResolutionDetails] = useState("");
  const [targetDeptId, setTargetDeptId] = useState(
    complaint?.assigned_department_id || complaint?.suggested_department_id || ""
  );
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState({ type: "", text: "" });

  useEffect(() => {
    let active = true;
    let url = "";
    async function loadAudio() {
      if (!complaint?.audio_url) return;
      try {
        const res = await api.get(complaint.audio_url, { responseType: "blob" });
        url = URL.createObjectURL(res.data);
        if (active) setAudioBlobUrl(url);
      } catch {
        // Ignore if audio unavailable or unauthorized
      }
    }
    loadAudio();
    return () => {
      active = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [complaint?.audio_url]);

  if (!complaint) return null;

  const handleStaffBtn = async (action) => {
    const message = action === "resolve" ? resolutionDetails.trim() : remarks.trim();
    if (action !== "accept" && message.length < 2) {
      setFeedback({ type: "error", text: action === "resolve"
        ? "Describe how the issue was fixed before marking it resolved."
        : "Enter a remark or reason of at least two characters." });
      return;
    }
    setBusy(true);
    setFeedback({ type: "", text: "" });
    try {
      await onStaffAction(action, complaint.complaint_id, {
        remarks: action === "resolve" ? message : action === "accept" ? "Work has started on this complaint." : message,
        resolution_details: action === "resolve" ? message : undefined,
      });
      if (action === "resolve") setResolutionDetails("");
      else if (action !== "accept") setRemarks("");
      const messages = { accept: "Complaint marked In Progress.", resolve: "Complaint marked Resolved and resolution saved.", remark: "Remark saved.", escalate: "Complaint escalated.", reject: "Complaint rejected." };
      setFeedback({ type: "success", text: messages[action] || "Update saved." });
    } catch (err) {
      setFeedback({ type: "error", text: extractErrorMessage(err) });
    } finally {
      setBusy(false);
    }
  };

  const handleReassign = async () => {
    if (!targetDeptId) {
      setFeedback({ type: "error", text: "Select a department to assign." });
      return;
    }
    setBusy(true);
    setFeedback({ type: "", text: "" });
    try {
      await onAdminReassign(complaint.complaint_id, {
        department_id: Number(targetDeptId),
        remarks: remarks.trim() || "Verified and assigned by Administrator.",
      });
      setRemarks("");
      setFeedback({ type: "success", text: "Department assignment updated and logged." });
    } catch (err) {
      setFeedback({ type: "error", text: extractErrorMessage(err) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="sw-modal-overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="sw-modal">
        <div className="sw-modal-header">
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", marginBottom: 6 }}>
              <span className="sw-ticket-code">{complaint.ticket_number}</span>
              <StatusBadge status={complaint.ticket_status} />
              <UrgencyBadge urgency={complaint.urgency} />
              {complaint.is_sensitive && (
                <span className="sw-badge sw-badge-escalated">
                  <ShieldAlert size={12} /> RESTRICTED
                </span>
              )}
              {complaint.routing_review_required && (
                <span className="sw-badge sw-badge-pending">Admin Review Required</span>
              )}
            </div>
            <h2 style={{ margin: 0, fontSize: "1.2rem", color: "#0f2930" }}>{complaint.title}</h2>
            <p style={{ margin: "4px 0 0", fontSize: "0.78rem", color: "#5a7276" }}>
              Submitted {new Date(complaint.created_at).toLocaleString()} • Language:{" "}
              <strong>{complaint.original_language}</strong>
            </p>
          </div>
          <button type="button" className="sw-modal-close" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <StatusTimeline currentStatus={complaint.ticket_status} />

        {/* Audio Player */}
        {audioBlobUrl && (
          <div className="sw-card" style={{ padding: 14, marginBottom: 14, background: "#f2fcfb" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, fontWeight: 700, fontSize: "0.84rem", marginBottom: 8 }}>
              <Volume2 size={16} color="#087F8C" /> Voice Recording Playback
            </div>
            <audio controls src={audioBlobUrl} style={{ width: "100%", height: 38 }} />
          </div>
        )}

        {/* Original vs English Translation */}
        <div className="sw-grid-2" style={{ marginBottom: 14 }}>
          <div className="sw-ai-chip">
            <span>Original Complaint ({complaint.original_language})</span>
            <p style={{ margin: "4px 0 0", fontSize: "0.88rem", lineHeight: 1.5 }}>{complaint.original_text}</p>
          </div>
          <div className="sw-ai-chip">
            <span>English Translation ({complaint.translation_method || "local"})</span>
            <p style={{ margin: "4px 0 0", fontSize: "0.88rem", lineHeight: 1.5 }}>{complaint.formatted_complaint}</p>
          </div>
        </div>

        {/* AI Analysis & Assignment */}
        <div className="sw-ai-panel" style={{ marginBottom: 16 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, fontWeight: 700, fontSize: "0.9rem", color: "#06616b" }}>
            <Sparkles size={16} /> Intelligent Classification &amp; Routing Details
          </div>
          <div className="sw-ai-kv">
            <div className="sw-ai-chip">
              <span>Category</span>
              <strong>{complaint.complaint_category}</strong>
            </div>
            <div className="sw-ai-chip">
              <span>Assigned Department</span>
              <strong>{complaint.assigned_department_name}</strong>
            </div>
            <div className="sw-ai-chip">
              <span>AI Suggested Department</span>
              <strong>
                {complaint.suggested_department_name} ({Math.round((complaint.ai_confidence || 0) * 100)}%)
              </strong>
            </div>
            <div className="sw-ai-chip">
              <span>Sentiment</span>
              <strong>{complaint.sentiment}</strong>
            </div>
          </div>
          {complaint.ai_reasoning && (
            <p style={{ margin: "10px 0 0", fontSize: "0.8rem", color: "#104e54" }}>
              <strong>Reasoning:</strong> {complaint.ai_reasoning}
            </p>
          )}
          {mode !== "student" && complaint.student && (
            <p style={{ margin: "8px 0 0", fontSize: "0.8rem", color: "#5a7276" }}>
              <strong>Student:</strong> {complaint.student.full_name} ({complaint.student.usn}) — Student Dept:{" "}
              <strong>{complaint.student.department}</strong>
            </p>
          )}
        </div>

        {feedback.text && (
          <div className={`sw-alert sw-alert-${feedback.type}`}>{feedback.text}</div>
        )}

        {/* Staff Actions */}
        {mode === "staff" && onStaffAction && !["RESOLVED", "REJECTED"].includes(complaint.ticket_status) && (
          <div className="sw-card" style={{ padding: 16, marginBottom: 16, background: "#f7fdfc" }}>
            <h4 style={{ margin: "0 0 10px", fontSize: "0.92rem" }}>Department Staff Action</h4>
            {complaint.ticket_status !== "IN_PROGRESS" ? (
              <div className="sw-field">
                <p className="sw-complaint-help">Start working on this complaint to notify the student.</p>
                <button type="button" className="sw-btn sw-btn-teal" disabled={busy} onClick={() => handleStaffBtn("accept")}>
                  Accept &amp; Mark In Progress
                </button>
              </div>
            ) : (
              <div className="sw-field">
                <label className="sw-label" htmlFor="staff-resolution">Resolution Message</label>
                <textarea
                  id="staff-resolution"
                  className="sw-textarea"
                  style={{ minHeight: 85 }}
                  value={resolutionDetails}
                  onChange={(e) => setResolutionDetails(e.target.value)}
                  placeholder="For example: Reconnected the access point and verified Wi-Fi is working."
                  maxLength={2000}
                />
                <p className="sw-complaint-help">Explain the fix for the student, then mark the complaint resolved.</p>
                <button type="button" className="sw-btn sw-btn-primary" disabled={busy} onClick={() => handleStaffBtn("resolve")}>
                  Save &amp; Mark Resolved
                </button>
              </div>
            )}
            <div className="sw-field">
              <label className="sw-label" htmlFor="staff-remarks">Additional Remarks / Reason</label>
              <textarea
                id="staff-remarks"
                className="sw-textarea"
                style={{ minHeight: 75 }}
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
                placeholder="Write clear remarks for the student and audit log..."
              />
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              <button
                type="button"
                className="sw-btn sw-btn-ghost sw-btn-sm"
                disabled={busy}
                onClick={() => handleStaffBtn("remark")}
              >
                Add Remarks
              </button>
              <button
                type="button"
                className="sw-btn sw-btn-outline sw-btn-sm"
                disabled={busy}
                onClick={() => handleStaffBtn("escalate")}
              >
                Escalate
              </button>
              <button
                type="button"
                className="sw-btn sw-btn-danger sw-btn-sm"
                disabled={busy}
                onClick={() => handleStaffBtn("reject")}
              >
                Reject with Reason
              </button>
            </div>
          </div>
        )}

        {/* Admin Reassign */}
        {mode === "admin" && onAdminReassign && (
          <div className="sw-card" style={{ padding: 16, marginBottom: 16, background: "#f7fdfc" }}>
            <h4 style={{ margin: "0 0 10px", fontSize: "0.92rem" }}>Assign / Reassign Department</h4>
            <div className="sw-grid-2" style={{ marginBottom: 10 }}>
              <select
                className="sw-select"
                value={targetDeptId}
                onChange={(e) => setTargetDeptId(e.target.value)}
              >
                <option value="">Select department...</option>
                {departments.map((d) => (
                  <option key={d.department_id} value={d.department_id}>
                    {d.department_name} ({d.department_code})
                  </option>
                ))}
              </select>
              <input
                className="sw-input"
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
                placeholder="Reason for reassignment..."
              />
            </div>
            <button
              type="button"
              className="sw-btn sw-btn-primary sw-btn-sm"
              disabled={busy}
              onClick={handleReassign}
            >
              {busy ? "Saving..." : "Save Department Assignment"}
            </button>
          </div>
        )}

        {/* Responses */}
        {complaint.responses?.length > 0 && (
          <div style={{ marginBottom: 16 }}>
            <h4 style={{ display: "flex", alignItems: "center", gap: 6, margin: "0 0 10px", fontSize: "0.92rem" }}>
              <MessageSquare size={15} color="#087F8C" /> Staff Remarks &amp; Resolution Details
            </h4>
            {complaint.responses.map((r) => (
              <div key={r.response_id} className="sw-notif-item" style={{ marginBottom: 8 }}>
                <div>
                  <strong style={{ fontSize: "0.84rem" }}>{r.staff_name}</strong>
                  <p style={{ margin: "4px 0 0", fontSize: "0.84rem" }}>{r.response_remarks}</p>
                  {r.resolution_details && (
                    <p style={{ margin: "4px 0 0", fontSize: "0.82rem", color: "#047857" }}>
                      <strong>Resolution:</strong> {r.resolution_details}
                    </p>
                  )}
                </div>
                <span style={{ fontSize: "0.72rem", color: "#5a7276", whiteSpace: "nowrap" }}>
                  {new Date(r.response_date).toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        )}

        {/* History */}
        <div>
          <h4 style={{ display: "flex", alignItems: "center", gap: 6, margin: "0 0 10px", fontSize: "0.92rem" }}>
            <Clock size={15} color="#087F8C" /> Complete Audit History
          </h4>
          {(complaint.history || []).map((h) => (
            <div
              key={h.history_id}
              style={{
                display: "flex",
                justifyContent: "space-between",
                gap: 12,
                padding: "9px 12px",
                borderLeft: "3px solid #087F8C",
                background: "#f8fdfd",
                borderRadius: 6,
                marginBottom: 8,
                fontSize: "0.82rem",
              }}
            >
              <div>
                <strong>
                  {h.previous_status ? `${h.previous_status.replace("_", " ")} → ` : ""}
                  {h.new_status.replace("_", " ")}
                </strong>
                <span style={{ color: "#5a7276" }}> • by {h.updated_by_name}</span>
                {h.remarks && <div style={{ color: "#2d4c52", marginTop: 2 }}>{h.remarks}</div>}
              </div>
              <span style={{ fontSize: "0.72rem", color: "#5a7276", whiteSpace: "nowrap" }}>
                {new Date(h.updated_at).toLocaleString()}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
