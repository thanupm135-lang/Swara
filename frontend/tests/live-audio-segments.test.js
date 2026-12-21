import test from "node:test";
import assert from "node:assert/strict";
import { createAudioSegments } from "../src/components/liveAudioSegments.js";
import { appendSegmentTranscript } from "../src/components/speechTranscript.js";

test("continuous capture emits ordered overlapping windows and a final tail", async () => {
  const blobs = [];
  const segments = createAudioSegments(100, (blob) => blobs.push(blob));
  for (let start = 0; start < 1250; start += 25) {
    segments.push(Float32Array.from({ length: 25 }, (_, i) => (start + i) / 1250));
  }
  assert.equal(blobs.length, 4); // 3, 6, 9 and 12 seconds, before Stop
  segments.finish();
  assert.equal(blobs.length, 5);
  const samples = await Promise.all(blobs.map(async (blob) => {
    const view = new DataView(await blob.arrayBuffer());
    assert.equal(view.getUint32(24, true), 100);
    return Array.from({ length: view.getUint32(40, true) / 2 }, (_, i) => view.getInt16(44 + i * 2, true));
  }));
  assert.deepEqual(samples.map((s) => s.length), [300, 400, 400, 400, 150]);
  for (let i = 1; i < samples.length; i++) assert.deepEqual(samples[i - 1].slice(-100), samples[i].slice(0, 100));
});

test("overlapping native-script words are appended once", () => {
  assert.equal(appendSegmentTranscript("ನನ್ನ ಹಾಲ್ ಟಿಕೆಟ್", "ಹಾಲ್ ಟಿಕೆಟ್ ಬಂದಿಲ್ಲ"), "ನನ್ನ ಹಾಲ್ ಟಿಕೆಟ್ ಬಂದಿಲ್ಲ");
});
