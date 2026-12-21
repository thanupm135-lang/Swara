import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { CheckCircle2, Sparkles, Send, AlertTriangle } from "lucide-react";
import VoiceRecorder from "../../../components/VoiceRecorder";
import EmptyState from "../../../components/EmptyState";
import { aiService, studentService } from "../../../services/portalServices";
import { extractErrorMessage } from "../../../services/api";
import "./RaiseComplaint.css";
import { formatEnglishComplaint } from "./formatComplaint";

const LANGUAGES = [
  { code: "kn", label: "ಕನ್ನಡ", name: "Kannada" },
  { code: "hi", label: "हिंदी", name: "Hindi" },
  { code: "ta", label: "தமிழ்", name: "Tamil" },
  { code: "te", label: "తెలుగు", name: "Telugu" },
  { code: "en", label: "English", name: "English" },
];

export default function RaiseComplaintPage() {
  const navigate = useNavigate();
  const [langCode, setLangCode] = useState("en");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [englishComplaint, setEnglishComplaint] = useState("");
  const [translationNotice, setTranslationNotice] = useState("");
  const sourceVersion = useRef(0);
  const englishEdited = useRef(false);
  const [audioFilename, setAudioFilename] = useState("");
  const [preview, setPreview] = useState(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [createdComplaint, setCreatedComplaint] = useState(null);

  const selectedLang = LANGUAGES.find((l) => l.code === langCode) || LANGUAGES[4];

  const updateDescription = (text) => {
    sourceVersion.current += 1;
    setDescription(text);
    if (!englishEdited.current) {
      setEnglishComplaint(langCode === "en" ? formatEnglishComplaint(text) : "");
    }
    setTranslationNotice(englishEdited.current ? "Original text changed. Please review your English edits." :
      langCode === "en" && /[\u0900-\u0dff]/.test(text) ? "Please select the language used in the complaint." : "");
    setPreview(null);
  };

  const updateFromRecording = (text) => {
    englishEdited.current = false;
    updateDescription(text);
  };

  const selectLanguage = (code) => {
    if (code === langCode) return;
    sourceVersion.current += 1;
    englishEdited.current = false;
    setLangCode(code);
    setEnglishComplaint(code === "en" ? formatEnglishComplaint(description) : "");
    setTranslationNotice("");
    setPreview(null);
  };

  useEffect(() => {
    if (langCode === "en" || !description.trim() || englishEdited.current) return;
    const version = sourceVersion.current;
    const timer = setTimeout(async () => {
      setTranslationNotice("Translating...");
      try {
        const result = await aiService.translate(description.trim(), langCode);
        if (version !== sourceVersion.current || englishEdited.current) return;
        if (result.translation_applied && result.translated_text) {
          setEnglishComplaint(formatEnglishComplaint(result.translated_text));
          setTranslationNotice("");
        } else {
          setEnglishComplaint("");
          setTranslationNotice("English translation is temporarily unavailable. Please try again.");
        }
      } catch {
        if (version === sourceVersion.current && !englishEdited.current) {
          setEnglishComplaint("");
          setTranslationNotice("English translation is temporarily unavailable. Please try again.");
        }
      }
    }, 650);
    return () => clearTimeout(timer);
  }, [description, langCode]);

  const handleAnalyze = async () => {
    setError("");
    if (description.trim().length < 5) {
      setError("Please speak or type your complaint description (at least 5 characters) first.");
      return;
    }
    setAnalyzing(true);
    const version = sourceVersion.current;
    try {
      const res = await aiService.analyze({
        text: description.trim(),
        title: title.trim(),
        preferred_language: selectedLang.name,
      });
      if (version === sourceVersion.current) {
        setPreview(res);
        if (!englishEdited.current && res.english_translation && (langCode === "en" || res.translation_applied)) {
          setEnglishComplaint(formatEnglishComplaint(res.english_translation));
          setTranslationNotice("");
        } else if (!englishEdited.current && !res.english_translation) {
          setTranslationNotice("An English translation is unavailable. You can enter it below.");
        }
      }
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setAnalyzing(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (title.trim().length < 4) {
      setError("Please enter a concise complaint title (at least 4 characters).");
      return;
    }
    if (description.trim().length < 5) {
      setError("Please provide a complaint description (via voice or text).");
      return;
    }
    setSubmitting(true);
    try {
      const res = await studentService.createComplaint({
        title: title.trim(),
        original_text: description.trim(),
        preferred_language: selectedLang.name,
        complaint_audio: audioFilename || null,
        formatted_complaint: englishComplaint.trim() || null,
      });
      setCreatedComplaint(res.complaint);
      setTitle("");
      englishEdited.current = false;
      updateDescription("");
      setPreview(null);
      setAudioFilename("");
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  if (createdComplaint) {
    return (
      <div className="sw-card" style={{ maxWidth: 700, margin: "0 auto" }}>
        <div style={{ textAlign: "center", padding: "12px 0 20px" }}>
          <CheckCircle2 size={54} color="#087F8C" />
          <h2 style={{ margin: "12px 0 6px" }}>Complaint Submitted Successfully!</h2>
          <p style={{ color: "#5a7276", margin: 0 }}>
            Your persistent SVCE ticket has been generated and routed intelligently.
          </p>
          <div style={{ margin: "16px 0" }}>
            <span className="sw-ticket-code" style={{ fontSize: "1.1rem", padding: "8px 16px" }}>
              {createdComplaint.ticket_number}
            </span>
          </div>
        </div>

        <div className="sw-ai-kv" style={{ marginBottom: 20 }}>
          <div className="sw-ai-chip"><span>Detected Language</span><strong>{createdComplaint.original_language}</strong></div>
          <div className="sw-ai-chip"><span>Category</span><strong>{createdComplaint.complaint_category}</strong></div>
          <div className="sw-ai-chip"><span>Assigned Department</span><strong>{createdComplaint.assigned_department_name}</strong></div>
          <div className="sw-ai-chip"><span>Urgency / Status</span><strong>{createdComplaint.urgency} • {createdComplaint.ticket_status}</strong></div>
        </div>

        <div style={{ display: "flex", gap: 10, justifyContent: "center", flexWrap: "wrap" }}>
          <button type="button" className="sw-btn sw-btn-primary" onClick={() => navigate("/student/track")}>
            Track This Ticket
          </button>
          <button type="button" className="sw-btn sw-btn-outline" onClick={() => setCreatedComplaint(null)}>
            Raise Another Complaint
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="sw-grid-asymmetric sw-raise-complaint">
      <div className="sw-card">
        <div className="sw-card-header">
          <div>
            <h3 className="sw-card-title">Raise Multilingual Complaint</h3>
            <p className="sw-card-sub">
              Voice or text in 5 languages — AI automatically routes it to the right department
            </p>
          </div>
        </div>

        {error && <div className="sw-alert sw-alert-error">{error}</div>}

        <div className="sw-label">1. Select Preferred Language</div>
        <div className="sw-lang-row">
          {LANGUAGES.map((l) => (
            <button
              key={l.code}
              type="button"
              className={`sw-lang-btn ${langCode === l.code ? "active" : ""}`}
              aria-pressed={langCode === l.code}
              onClick={() => selectLanguage(l.code)}
            >
              {l.label} <span className="sw-language-name">({l.name})</span>
            </button>
          ))}
        </div>

        <VoiceRecorder
          languageCode={langCode}
          onTranscript={updateFromRecording}
          autoTranscribe
          onAudioUploaded={(fn) => setAudioFilename(fn)}
        />

        <form onSubmit={handleSubmit}>
          <div className="sw-field">
            <label className="sw-label" htmlFor="complaint-title">2. Complaint Title</label>
            <input
              id="complaint-title"
              className="sw-input"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Hall ticket not generated / Hostel water issue"
              required
            />
          </div>

          <div className="sw-field">
            <label className="sw-label" htmlFor="selected-complaint">3. Complaint in Selected Language</label>
            <textarea
              id="selected-complaint"
              className="sw-textarea"
              value={description}
              onChange={(e) => updateDescription(e.target.value)}
              lang={langCode}
              placeholder={`Speak above or type in ${selectedLang.name}...`}
              required
            />
            {langCode !== "en" && /[A-Za-z]/.test(description) && (
              <p className="sw-complaint-help">Some words are still in Latin letters. Please review them in your selected language.</p>
            )}
          </div>

          <div className="sw-field">
            <label className="sw-label" htmlFor="english-complaint">4. English Formatted Complaint</label>
            <textarea
              id="english-complaint"
              className="sw-textarea"
              value={englishComplaint}
              onChange={(e) => {
                englishEdited.current = true;
                setEnglishComplaint(e.target.value);
                setTranslationNotice("");
              }}
              placeholder="English translation appears here after leaving the selected-language box or previewing analysis."
              aria-describedby="english-complaint-help"
            />
            <p id="english-complaint-help" className="sw-complaint-help" aria-live="polite">
              {translationNotice && <>{translationNotice} </>}
              Review and edit the English complaint before submitting.
            </p>
          </div>

          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <button
              type="button"
              className="sw-btn sw-btn-teal"
              onClick={handleAnalyze}
              disabled={analyzing}
            >
              <Sparkles size={16} /> {analyzing ? "Analyzing..." : "Preview AI Analysis"}
            </button>
            <button type="submit" className="sw-btn sw-btn-primary" disabled={submitting}>
              <Send size={16} /> {submitting ? "Submitting..." : "Submit Complaint"}
            </button>
          </div>
          <p className="sw-complaint-help" style={{ marginTop: 10 }}>
            Note: Department assignment is performed securely by our free local AI routing engine on the server.
          </p>
        </form>
      </div>

      <div className="sw-ai-panel">
        <div className="sw-card-header" style={{ marginBottom: 10 }}>
          <div>
            <h3 className="sw-card-title">
              <Sparkles size={18} color="#087F8C" /> AI Analysis Preview
            </h3>
            <p className="sw-card-sub">100% Free Local &amp; Open-Source NLP (Zero Paid APIs)</p>
          </div>
        </div>

        {!preview ? (
          <EmptyState
            icon={Sparkles}
            title="Preview before you submit"
            description="Click 'Preview AI Analysis' to inspect detected language, English translation, category, urgency, and suggested department."
          />
        ) : (
          <div>
            <div className="sw-ai-chip" style={{ marginBottom: 10 }}>
              <span>Original Complaint ({preview.original_language})</span>
              <p style={{ margin: "4px 0 0" }}>{preview.original_text}</p>
            </div>
            <div className="sw-ai-chip" style={{ marginBottom: 12 }}>
              <span>English Translation ({preview.translation_method})</span>
              <p style={{ margin: "4px 0 0" }}>{preview.english_translation || "English translation unavailable. Please enter the translation in the complaint form."}</p>
            </div>
            <div className="sw-ai-kv">
              <div className="sw-ai-chip"><span>Category</span><strong>{preview.category}</strong></div>
              <div className="sw-ai-chip"><span>Urgency</span><strong>{preview.urgency}</strong></div>
              <div className="sw-ai-chip"><span>Sentiment</span><strong>{preview.sentiment}</strong></div>
              <div className="sw-ai-chip">
                <span>Suggested Dept</span>
                <strong>
                  {preview.suggested_department_name} ({Math.round(preview.ai_confidence * 100)}%)
                </strong>
              </div>
            </div>
            {preview.routing_review_required && (
              <div className="sw-alert sw-alert-warning" style={{ marginTop: 12 }}>
                <AlertTriangle size={16} />
                Confidence is low — Admin will verify and route your ticket manually.
              </div>
            )}
            {preview.is_sensitive && (
              <div className="sw-alert sw-alert-error" style={{ marginTop: 12 }}>
                <AlertTriangle size={16} />
                Detected as sensitive — visibility will be restricted to Administrators for your protection.
              </div>
            )}
            <p style={{ fontSize: "0.8rem", color: "#104e54", marginTop: 12 }}>
              <strong>Routing Logic:</strong> {preview.ai_reasoning}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
