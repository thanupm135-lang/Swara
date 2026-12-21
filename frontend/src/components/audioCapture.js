const RECORDING_TYPES = [
  "audio/webm;codecs=opus",
  "audio/webm",
  "audio/ogg;codecs=opus",
  "audio/mp4;codecs=mp4a.40.2",
  "audio/mp4",
];

export function selectRecordingType(Recorder) {
  if (typeof Recorder?.isTypeSupported !== "function") return "";
  return RECORDING_TYPES.find((type) => Recorder.isTypeSupported(type)) || "";
}

export function audioExtension(mimeType) {
  const type = (mimeType || "").toLowerCase().split(";")[0].trim();
  return ({
    "audio/webm": "webm", "video/webm": "webm",
    "audio/ogg": "ogg", "application/ogg": "ogg",
    "audio/mp4": "m4a", "video/mp4": "m4a", "audio/x-m4a": "m4a",
    "audio/wav": "wav", "audio/x-wav": "wav", "audio/mpeg": "mp3",
  })[type] || "";
}
