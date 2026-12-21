import test from "node:test";
import assert from "node:assert/strict";
import { createAudioSegments } from "../src/components/liveAudioSegments.js";
import { createLiveTranscription } from "../src/components/liveTranscription.js";

const samples = {
  kn: ["ನನ್ನ ಹಾಲ್ ಟಿಕೆಟ್", "ಇನ್ನೂ ಬಂದಿಲ್ಲ", "ದಯವಿಟ್ಟು ಸಹಾಯ ಮಾಡಿ"],
  hi: ["मेरा हॉल टिकट", "अभी नहीं आया", "कृपया मदद करें"],
  ta: ["எனது ஹால் டிக்கெட்", "இன்னும் வரவில்லை", "தயவுசெய்து உதவுங்கள்"],
  te: ["నా హాల్ టికెట్", "ఇంకా రాలేదు", "దయచేసి సహాయం చేయండి"],
  en: ["My hall ticket", "has not arrived", "please help me"],
};

for (const [language, phrases] of Object.entries(samples)) {
  test(`${language}: 16-second capture stays ordered through the final tail`, async () => {
    const updates = [];
    const calls = [];
    const live = createLiveTranscription({
      language,
      async transcribe(blob, selected) {
        assert.equal(selected, language);
        assert.equal(blob.type, "audio/wav");
        const index = calls.length;
        calls.push(index);
        await new Promise((resolve) => setTimeout(resolve, index % 2 ? 1 : 5));
        return { success: true, transcript: `${phrases[index % 3]} ${index}` };
      },
      onText: (text) => updates.push(text),
    });
    const capture = createAudioSegments(100, (blob) => live.enqueue(blob));
    for (let i = 0; i < 16; i++) capture.push(new Float32Array(100));
    // Recognition can proceed while capture remains open.
    await live.finish();
    assert.equal(updates.length, 5);
    capture.finish();
    const result = await live.finish();
    assert.equal(result.failed, false);
    assert.equal(calls.length, 6);
    assert.equal(updates.length, 6);
    assert.equal(result.transcript, updates.at(-1));
    assert.match(result.transcript, /5$/);
  });
}

test("a failed segment is reported instead of silently finalizing a partial complaint", async () => {
  let count = 0;
  const live = createLiveTranscription({
    language: "kn",
    transcribe: async () => ++count === 2 ? { success: false } : { success: true, transcript: "ನನ್ನ ದೂರು" },
    onText: () => {},
  });
  live.enqueue(new Blob());
  live.enqueue(new Blob());
  assert.equal((await live.finish()).failed, true);
});
