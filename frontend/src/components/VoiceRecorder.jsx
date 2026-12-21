import React, { useEffect, useState } from "react";
import { Mic, Square, RotateCcw, UploadCloud, Volume2 } from "lucide-react";
import { aiService } from "../services/portalServices";
import { createSpeechTranscript, nativeCampusTranscript } from "./speechTranscript";

const LOCALE_MAP = {
  kn: "kn-IN",
  hi: "hi-IN",
  ta: "ta-IN",
  te: "te-IN",
  en: "en-IN",
};

export default function VoiceRecorder({ languageCode = "en", onTranscript, onAudioUploaded, autoTranscribe = false }) {
  const [recording, setRecording] = useState(false);
  const [audioUrl, setAudioUrl] = useState("");
  const [audioBlob, setAudioBlob] = useState(null);
  const [liveStatus, setLiveStatus] = useState("");
  const [error, setError] = useState("");
  const [uploading, setUploading] = useState(false);
  const [uploadedInfo, setUploadedInfo] = useState("");

  const mediaRecorderRef = React.useRef(null);
  const streamRef = React.useRef(null);
  const chunksRef = React.useRef([]);
  const recognitionRef = React.useRef(null);
  const capturedTranscriptRef = React.useRef("");
  const listeningRef = React.useRef(false);
  const restartTimerRef = React.useRef(null);

  useEffect(() => {
    return () => {
      listeningRef.current = false;
      clearTimeout(restartTimerRef.current);
      if (streamRef.current) streamRef.current.getTracks().forEach((t) => t.stop());
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
          // ignore
        }
      }
    };
  }, []);

  useEffect(() => () => { if (audioUrl) URL.revokeObjectURL(audioUrl); }, [audioUrl]);

  const startRecording = async () => {
    setError("");
    setUploadedInfo("");
    capturedTranscriptRef.current = "";

    if (!navigator.mediaDevices?.getUserMedia) {
      setError("Microphone access is not supported in this browser.");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      chunksRef.current = [];

      const recorder = new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) chunksRef.current.push(e.data);
      };

      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || "audio/webm" });
        setAudioBlob(blob);
        setAudioUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return URL.createObjectURL(blob);
        });
        if (streamRef.current) {
          streamRef.current.getTracks().forEach((t) => t.stop());
        }
        if (autoTranscribe) {
          aiService.getCapabilities().then((capabilities) => {
            if (capabilities.stt?.local_model_ready) uploadToBackend(blob);
          }).catch(() => {});
        }
      };

      recorder.start();
      setRecording(true);
      setLiveStatus("Listening & recording... Speak clearly in your chosen language.");

      if (autoTranscribe) {
        try {
          const capabilities = await aiService.getCapabilities();
          if (recorder.state === "inactive") return;
          if (capabilities.stt?.local_model_ready) {
            setLiveStatus("Recording locally. Your transcript will appear after you stop.");
            return;
          }
        } catch {
          // Keep the existing browser recognition fallback when the server is unavailable.
        }
      }

      // Free built-in Browser Web Speech API for real-time Speech-to-Text
      const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (SpeechRec) {
        const rec = new SpeechRec();
        const transcript = createSpeechTranscript();
        rec.lang = LOCALE_MAP[languageCode] || "en-IN";
        rec.continuous = true;
        rec.interimResults = true;
        rec.onresult = (event) => {
          if (recognitionRef.current !== rec) return;
          const combined = nativeCampusTranscript(transcript.update(event.results), languageCode);
          capturedTranscriptRef.current = combined;
          if (onTranscript && combined) onTranscript(combined);
        };
        rec.onend = () => {
          if (recognitionRef.current !== rec) return;
          transcript.finishSession();
          if (listeningRef.current) {
            restartTimerRef.current = setTimeout(() => {
              if (!listeningRef.current) return;
              try { rec.start(); } catch {
                setLiveStatus("Live transcription stopped. Your audio is still recording.");
              }
            }, 150);
          }
        };
        rec.onerror = (event) => {
          if (["not-allowed", "service-not-allowed", "audio-capture"].includes(event.error)) {
            listeningRef.current = false;
          }
          setLiveStatus("Recording audio (browser live transcription unavailable for this device/language).");
        };
        try {
          listeningRef.current = true;
          rec.start();
          recognitionRef.current = rec;
        } catch {
          // ignore speech rec start issues
        }
      } else {
        setLiveStatus("Recording audio. Browser Web Speech API unavailable; type or edit description below.");
      }
    } catch {
      setError("Microphone permission denied. Please allow mic access or type your complaint below.");
    }
  };

  const stopRecording = () => {
    listeningRef.current = false;
    clearTimeout(restartTimerRef.current);
    setRecording(false);
    setLiveStatus("Recording stopped. Review playback and edit transcript if needed.");
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      mediaRecorderRef.current.stop();
    }
  };

  const resetRecording = () => {
    if (audioUrl) URL.revokeObjectURL(audioUrl);
    setAudioUrl("");
    setAudioBlob(null);
    setLiveStatus("");
    setUploadedInfo("");
    setError("");
    if (onAudioUploaded) onAudioUploaded("");
  };

  const uploadToBackend = async (recordedBlob) => {
    const blob = recordedBlob instanceof Blob ? recordedBlob : audioBlob;
    if (!blob) return;
    setUploading(true);
    setError("");
    try {
      const ext = blob.type.includes("ogg") ? "ogg" : blob.type.includes("mp4") ? "m4a" : "webm";
      const res = await aiService.uploadAudio(blob, languageCode, `voice.${ext}`);
      if (onAudioUploaded) onAudioUploaded(res.audio_filename);
      if (res.transcript && onTranscript) {
        const text = nativeCampusTranscript(res.transcript, languageCode);
        onTranscript(text);
      }
      setUploadedInfo(
        res.success
          ? `Audio saved & transcribed locally (${res.provider}).`
          : "Audio was saved, but transcription is unavailable. Please enter or review the transcript below."
      );
    } catch (err) {
      setError(err?.response?.data?.detail || "Could not upload audio recording.");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className={`sw-voice-box ${recording ? "recording" : ""}`}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 10, marginBottom: 10 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, fontWeight: 700, fontSize: "1.05rem" }}>
          {recording ? <span className="sw-rec-pulse" /> : <Volume2 size={18} color="#087F8C" />}
          Record your complaint
        </div>
      </div>

      <div className="sw-voice-controls">
        {!recording ? (
          <button type="button" className="sw-btn sw-btn-teal sw-btn-sm" onClick={startRecording}>
            <Mic size={16} /> Start Recording
          </button>
        ) : (
          <button type="button" className="sw-btn sw-btn-primary sw-btn-sm" onClick={stopRecording}>
            <Square size={15} /> Stop Recording
          </button>
        )}

        {audioBlob && !recording && (
          <>
            <button type="button" className="sw-btn sw-btn-ghost sw-btn-sm" onClick={resetRecording}>
              <RotateCcw size={15} /> Record Again
            </button>
            <button
              type="button"
              className="sw-btn sw-btn-outline sw-btn-sm"
              onClick={() => uploadToBackend()}
              disabled={uploading}
            >
              <UploadCloud size={15} /> {uploading ? "Saving Audio..." : "Attach Voice Audio"}
            </button>
          </>
        )}
      </div>

      {liveStatus && (
        <p style={{ marginTop: 10, fontSize: "0.8rem", color: "#104e54", fontWeight: 600 }}>
          {liveStatus}
        </p>
      )}
      {uploadedInfo && (
        <p style={{ marginTop: 8, fontSize: "0.8rem", color: "#047857", fontWeight: 700 }}>
          {uploadedInfo}
        </p>
      )}
      {error && (
        <p style={{ marginTop: 8, fontSize: "0.8rem", color: "#b91c1c", fontWeight: 600 }}>
          {error}
        </p>
      )}

      {audioUrl && (
        <div style={{ marginTop: 12 }}>
          <audio controls src={audioUrl} style={{ width: "100%", height: 38 }} />
        </div>
      )}
    </div>
  );
}
