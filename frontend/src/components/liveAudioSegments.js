// Independent WAV files avoid treating MediaRecorder container fragments as files.
export function wavBlob(samples, sampleRate) {
  const buffer = new ArrayBuffer(44 + samples.length * 2);
  const view = new DataView(buffer);
  const label = (offset, text) => [...text].forEach((c, i) => view.setUint8(offset + i, c.charCodeAt(0)));
  label(0, "RIFF"); view.setUint32(4, 36 + samples.length * 2, true); label(8, "WAVE");
  label(12, "fmt "); view.setUint32(16, 16, true); view.setUint16(20, 1, true);
  view.setUint16(22, 1, true); view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true); view.setUint16(32, 2, true); view.setUint16(34, 16, true);
  label(36, "data"); view.setUint32(40, samples.length * 2, true);
  samples.forEach((sample, i) => {
    const value = Math.max(-1, Math.min(1, sample));
    view.setInt16(44 + i * 2, value < 0 ? value * 32768 : value * 32767, true);
  });
  return new Blob([buffer], { type: "audio/wav" });
}

export function createAudioSegments(sampleRate, emit) {
  const step = Math.round(sampleRate * 3);
  const overlap = Math.round(sampleRate * 1);
  let samples = new Float32Array(0);
  let emitted = 0;
  function send(count) {
    emit(wavBlob(samples.slice(0, count), sampleRate));
    samples = samples.slice(count - overlap);
    emitted += count - overlap;
  }
  return {
    push(chunk) {
      const joined = new Float32Array(samples.length + chunk.length);
      joined.set(samples); joined.set(chunk, samples.length); samples = joined;
      while (samples.length >= (emitted ? step + overlap : step)) send(emitted ? step + overlap : step);
    },
    finish() {
      if (samples.length > (emitted ? overlap : 0)) emit(wavBlob(samples, sampleRate));
      samples = new Float32Array(0);
    },
  };
}
