import React, { useEffect, useState } from "react";
import { Mic, Square, RotateCcw, UploadCloud, Volume2 } from "lucide-react";
import { aiService } from "../services/portalServices";
import { createSpeechTranscript, hasSelectedSpeechScript, nativeCampusTranscript } from "./speechTranscript";
import { createAudioSegments } from "./liveAudioSegments";
import { createLiveTranscription } from "./liveTranscription";
import { audioExtension, selectRecordingType } from "./audioCapture";

const LOCALE_MAP = {
  kn: "kn-IN",
  hi: "hi-IN",
  ta: "ta-IN",
  te: "te-IN",
  en: "en-IN",
};

function trackRecordingTime(setElapsed) {
  const startedAt = Date.now();
  return setInterval(() => setElapsed(Math.floor((Date.now() - startedAt) / 1000)), 3000);
}

export default function VoiceRecorder({ languageCode = "en", onTranscript, onSnapshot, onSpeechPhase, onAudioUploaded, autoTranscribe = false }) {
  const [recording, setRecording] = useState(false);
  const [starting, setStarting] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [audioUrl, setAudioUrl] = useState("");
  const [audioBlob, setAudioBlob] = useState(null);
  const [liveStatus, setLiveStatus] = useState("");
  const [error, setError] = useState("");
  const [uploading, setUploading] = useState(false);
  const [uploadedInfo, setUploadedInfo] = useState("");

  const mediaRecorderRef = React.useRef(null);
  const streamRef = React.useRef(null);
  const startingRef = React.useRef(false);
  const mountedRef = React.useRef(false);
  const recognitionRef = React.useRef(null);
  const capturedTranscriptRef = React.useRef("");
  const listeningRef = React.useRef(false);
  const restartTimerRef = React.useRef(null);
  const trackingTimerRef = React.useRef(null);
  const speechDoneRef = React.useRef(null);
  const speechTextRef = React.useRef("");
  const captureRef = React.useRef(null);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      listeningRef.current = false;
      clearTimeout(restartTimerRef.current);
      clearInterval(trackingTimerRef.current);
      captureRef.current?.();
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
    if (startingRef.current || mediaRecorderRef.current?.state === "recording") return;
    setError("");
    setUploadedInfo("");
    capturedTranscriptRef.current = "";

    if (!navigator.mediaDevices?.getUserMedia) {
      setError("Microphone access is not supported in this browser.");
      return;
    }
    if (typeof MediaRecorder === "undefined") {
      setError("Audio recording is not supported in this browser.");
      return;
    }

    startingRef.current = true;
    setStarting(true);
    let stream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
      if (!mountedRef.current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      streamRef.current = stream;
      const chunks = [];
      let speechFailed = false;
      let captureActive = true;
      const bufferedSegments = [];
      const localLive = createLiveTranscription({
        language: languageCode,
        transcribe: (blob, language) => aiService.speechSnapshot(blob, language, "segment.wav", true),
        isActive: () => mountedRef.current && captureActive && speechFailed,
        onText: (text) => onSnapshot?.(text, "", languageCode),
        onError: () => setLiveStatus("Local live transcription is delayed. The complete recording will be checked on Stop."),
      });
      const activateLocal = () => {
        if (speechFailed) return;
        speechFailed = true;
        listeningRef.current = false;
        clearTimeout(restartTimerRef.current);
        const rec = recognitionRef.current;
        recognitionRef.current = null;
        try { rec?.abort(); } catch { /* already stopped */ }
        speechDoneRef.current = Promise.resolve();
        bufferedSegments.splice(0).forEach((blob) => localLive.enqueue(blob));
        setLiveStatus("Browser speech is unavailable. Using local speech recognition; updates may take longer.");
      };
      if (autoTranscribe) {
        try {
          const context = new AudioContext();
          captureRef.current = () => { captureActive = false; void context.close().catch(() => {}); };
          await context.audioWorklet.addModule(new URL("./pcmCapture.worklet.js", import.meta.url));
          const source = context.createMediaStreamSource(stream);
          const node = new AudioWorkletNode(context, "swara-pcm-capture");
          const gain = context.createGain();
          gain.gain.value = 0;
          source.connect(node).connect(gain).connect(context.destination);
          const segments = createAudioSegments(context.sampleRate, (blob) => {
            if (speechFailed) localLive.enqueue(blob);
            else bufferedSegments.push(blob);
          });
          node.port.onmessage = ({ data }) => { if (captureActive && data.samples) segments.push(data.samples); };
          await context.resume();
        } catch {
          captureRef.current?.();
          captureRef.current = null;
        }
      }
      speechTextRef.current = "";
      const mimeType = selectRecordingType(MediaRecorder);
      const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) chunks.push(e.data);
      };

      recorder.onstop = async () => {
        clearInterval(trackingTimerRef.current);
        clearTimeout(speechWatchdog);
        captureRef.current?.();
        captureRef.current = null;
        stream.getTracks().forEach((track) => track.stop());
        if (streamRef.current === stream) streamRef.current = null;
        if (!mountedRef.current) return;
        setRecording(false);
        const blob = new Blob(chunks, { type: recorder.mimeType || chunks[0]?.type || mimeType });
        if (!blob.size) {
          setError("No audio was captured. Please try recording again.");
          if (autoTranscribe) onSpeechPhase?.("failed", languageCode);
          return;
        }
        setAudioBlob(blob);
        setAudioUrl(URL.createObjectURL(blob));
        if (autoTranscribe) {
          setUploading(true);
          await Promise.race([speechDoneRef.current, new Promise((resolve) => setTimeout(resolve, 2500))]);
          if (!mountedRef.current) return;
          recognitionRef.current = null;
          const text = speechTextRef.current.trim();
          if (text && !speechFailed) {
            onTranscript?.(text, "", languageCode);
            await uploadToBackend(blob, false);
          } else {
            setLiveStatus("Browser recognition was unavailable. Transcribing the complete recording locally...");
            const recovered = await uploadToBackend(blob, true);
            if (!recovered && mountedRef.current) {
              onSpeechPhase?.("failed", languageCode);
              setError("Speech could not be transcribed. Review the audio and type the complaint, or try recording again.");
            }
          }
        }
      };

      recorder.onerror = () => {
        captureRef.current?.();
        captureRef.current = null;
        clearInterval(trackingTimerRef.current);
        setError("Audio recording failed. Please try recording again.");
        stream.getTracks().forEach((track) => track.stop());
        setRecording(false);
        if (autoTranscribe) onSpeechPhase?.("failed", languageCode);
      };

      setElapsed(0);
      recorder.start(3000);
      if (autoTranscribe) onSpeechPhase?.("live", languageCode);
      trackingTimerRef.current = trackRecordingTime(setElapsed);
      setAudioBlob(null);
      setAudioUrl("");
      if (onAudioUploaded) onAudioUploaded("");
      setRecording(true);
      setLiveStatus("Listening & recording... Speak clearly in your chosen language.");
      const speechWatchdog = autoTranscribe ? setTimeout(() => {
        if (!speechTextRef.current.trim() && recorder.state === "recording") activateLocal();
      }, 6000) : null;

      // Web Speech supplies live results. The browser may use an online service.
      const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (SpeechRec) {
        const rec = new SpeechRec();
        const transcript = createSpeechTranscript();
        let resolveSpeech;
        speechDoneRef.current = new Promise((resolve) => { resolveSpeech = resolve; });
        const finishSpeech = () => resolveSpeech();
        rec.lang = LOCALE_MAP[languageCode] || "en-IN";
        rec.continuous = true;
        rec.interimResults = true;
        rec.onresult = (event) => {
          if (recognitionRef.current !== rec) return;
          const combined = transcript.update(event.results);
          if (autoTranscribe && combined && !hasSelectedSpeechScript(combined, languageCode)
              && (event.results[event.results.length - 1]?.isFinal || combined.trim().split(/\s+/).length >= 4)) {
            activateLocal();
            return;
          }
          capturedTranscriptRef.current = combined;
          speechTextRef.current = nativeCampusTranscript(combined, languageCode);
          if (autoTranscribe) onSnapshot?.(nativeCampusTranscript(combined, languageCode), "", languageCode);
          else if (onTranscript && combined) onTranscript(combined);
        };
        rec.onend = () => {
          if (recognitionRef.current !== rec) return;
          speechTextRef.current = nativeCampusTranscript(transcript.finishSession(), languageCode);
          if (listeningRef.current) {
            restartTimerRef.current = setTimeout(() => {
              if (!listeningRef.current) return;
              try { rec.start(); } catch {
                if (autoTranscribe) activateLocal();
                else speechFailed = true;
                setLiveStatus("Live transcription stopped. Your audio is still recording.");
                finishSpeech();
              }
            }, 150);
          } else finishSpeech();
        };
        rec.onerror = (event) => {
          if (event.error !== "no-speech" && event.error !== "aborted") {
            if (autoTranscribe) activateLocal();
            else speechFailed = true;
            listeningRef.current = false;
          }
          if (!speechFailed) setLiveStatus(`Speech recognition: ${event.error}. Audio recording continues.`);
        };
        try {
          listeningRef.current = true;
          recognitionRef.current = rec;
          rec.start();
        } catch {
          if (autoTranscribe) activateLocal();
          else speechFailed = true;
          recognitionRef.current = null;
          finishSpeech();
          if (!autoTranscribe) setLiveStatus("Speech recognition could not start. Check browser permissions and internet access.");
        }
      } else {
        if (autoTranscribe) activateLocal();
        else speechFailed = true;
        speechDoneRef.current = Promise.resolve();
        if (!autoTranscribe) setLiveStatus("Recording audio. Browser Web Speech API unavailable; type or edit description below.");
      }
    } catch (err) {
      captureRef.current?.();
      captureRef.current = null;
      if (stream) stream.getTracks().forEach((track) => track.stop());
      setError(err?.name === "NotAllowedError" || err?.name === "PermissionDeniedError"
        ? "Microphone permission denied. Please allow mic access or type your complaint below."
        : "Could not start audio recording. Check your microphone and try again.");
    } finally {
      startingRef.current = false;
      setStarting(false);
    }
  };

  const stopRecording = () => {
    clearInterval(trackingTimerRef.current);
    listeningRef.current = false;
    clearTimeout(restartTimerRef.current);
    setRecording(false);
    if (autoTranscribe) onSpeechPhase?.("finalizing", languageCode);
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
    setAudioUrl("");
    setAudioBlob(null);
    setLiveStatus("");
    setUploadedInfo("");
    setError("");
    if (onAudioUploaded) onAudioUploaded("");
  };

  const uploadToBackend = async (recordedBlob, transcribe = false) => {
    const blob = recordedBlob instanceof Blob ? recordedBlob : audioBlob;
    if (!blob) return;
    setUploading(true);
    setError("");
    setUploadedInfo(transcribe ? "Processing audio locally. This may take a minute..." : "Saving audio...");
    try {
      const ext = audioExtension(blob.type);
      if (!ext) throw new Error("Unsupported recording format");
      const res = await aiService.uploadAudio(blob, languageCode, `voice.${ext}`, false, transcribe);
      if (!mountedRef.current) return;
      if (onAudioUploaded) onAudioUploaded(res.audio_filename);
      if (!transcribe) {
        setUploadedInfo("Audio saved. Speech text was provided by Web Speech.");
        return true;
      }
      const validTranscript = Boolean(res.success && res.transcript?.trim() && (!res.language || res.language === languageCode));
      if (validTranscript && onTranscript) {
        onTranscript(nativeCampusTranscript(res.transcript.trim(), languageCode), "", languageCode);
      }
      setUploadedInfo(
        validTranscript
          ? `Browser recognition was unavailable. Audio transcribed locally (${res.provider}).`
          : "Audio was saved, but no local transcript was returned. Try Attach Voice Audio again or enter the transcript below."
      );
      return validTranscript;
    } catch (err) {
      setUploadedInfo("");
      setError(err?.message === "Unsupported recording format"
        ? "This recording format cannot be uploaded. Please record again in a supported browser."
          : err?.response?.data?.detail || "Could not process the audio recording. Try Attach Voice Audio again.");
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
          <button type="button" className="sw-btn sw-btn-teal sw-btn-sm" onClick={startRecording} disabled={starting || uploading}>
            <Mic size={16} /> Start Recording
          </button>
        ) : (
          <button type="button" className="sw-btn sw-btn-primary sw-btn-sm" onClick={stopRecording}>
            <Square size={15} /> Stop Recording
          </button>
        )}

        {audioBlob && !recording && (
          <>
            <button type="button" className="sw-btn sw-btn-ghost sw-btn-sm" onClick={resetRecording} disabled={uploading}>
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
      {recording && <p role="status">Recording time {Math.floor(elapsed / 60)}:{String(elapsed % 60).padStart(2, "0")} (live browser speech recognition)</p>}
      {autoTranscribe && <p style={{ fontSize: "0.8rem", color: "#104e54" }}>Your browser may send speech to its recognition provider. The finalized text is sent to Google Translate.</p>}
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
