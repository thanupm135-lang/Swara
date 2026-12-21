import React from "react";
import { createRoot } from "react-dom/client";
import VoiceRecorder from "../src/components/VoiceRecorder";
import { aiService } from "../src/services/portalServices";

// Capture the upload in memory. This test never calls transcription or a live account.
window.SpeechRecognition = undefined;
window.webkitSpeechRecognition = undefined;
window.captureUploads = [];
aiService.uploadAudio = async (blob, language, filename) => {
  window.captureUploads.push({ size: blob.size, type: blob.type, language, filename });
  return { audio_filename: filename, success: false };
};

const root = createRoot(document.getElementById("root"));
if (new URLSearchParams(location.search).has("workflow")) {
  const { MemoryRouter } = await import("react-router-dom");
  const { default: RaiseComplaintPage } = await import("../src/pages/student/RaiseComplaint/RaiseComplaint");
  window.workflowEvents = [];
  aiService.speechSnapshot = async () => ({ success: false });
  aiService.getCapabilities = async () => { throw new Error("Capability check unavailable"); };
  aiService.uploadAudio = async (blob, language) => {
    window.workflowEvents.push({ step: "upload", size: blob.size, language });
    return { audio_filename: "test.webm", success: true, provider: "test", transcript: "ನನ್ನ ಹಾಲ್ ಟಿಕೆಟ್ ಇನ್ನೂ ಬಂದಿಲ್ಲ" };
  };
  aiService.translate = async (text, language) => {
    window.workflowEvents.push({ step: "translate", text, language });
    return { translation_applied: true, translated_text: "My hall ticket has not arrived yet." };
  };
  if (new URLSearchParams(location.search).has("live")) {
    const phrases = {
      kn: ["ನನ್ನ ಹಾಲ್ ಟಿಕೆಟ್", "ಹಾಲ್ ಟಿಕೆಟ್ ಬಂದಿಲ್ಲ", "ಬಂದಿಲ್ಲ ದಯವಿಟ್ಟು ಸಹಾಯ ಮಾಡಿ"],
      hi: ["मेरा हॉल टिकट", "हॉल टिकट नहीं आया", "नहीं आया कृपया मदद करें"],
      ta: ["எனது ஹால் டிக்கெட்", "ஹால் டிக்கெட் வரவில்லை", "வரவில்லை உதவி செய்யுங்கள்"],
      te: ["నా హాల్ టికెట్", "హాల్ టికెట్ రాలేదు", "రాలేదు సహాయం చేయండి"],
      en: ["My hall ticket", "hall ticket is missing", "is missing please help"],
    };
    window.liveEvents = [];
    aiService.speechSnapshot = async (blob, language) => {
      const index = window.liveEvents.length;
      window.liveEvents.push({ language, size: blob.size, type: blob.type });
      return { success: true, transcript: phrases[language][index % 3] };
    };
    aiService.uploadAudio = async (blob, language) => ({
      success: true, audio_filename: "test.webm", provider: "test",
      transcript: phrases[language].join(" "),
    });
  }
  root.render(React.createElement(MemoryRouter, null, React.createElement(RaiseComplaintPage)));
} else {
  root.render(React.createElement(VoiceRecorder, {
    languageCode: "kn",
    onAudioUploaded: (name) => { window.lastAudioFilename = name; },
  }));
}
