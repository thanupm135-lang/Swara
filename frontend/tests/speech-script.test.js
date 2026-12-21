import test from "node:test";
import assert from "node:assert/strict";
import { hasSelectedSpeechScript } from "../src/components/speechTranscript.js";

test("recognition checks the selected script before accepting regional speech", () => {
  assert.ok(hasSelectedSpeechScript("ನನ್ನ ಹಾಲ್ ಟಿಕೆಟ್", "kn"));
  assert.ok(hasSelectedSpeechScript("मेरा हॉल टिकट", "hi"));
  assert.ok(hasSelectedSpeechScript("எனது ஹால் டிக்கெட்", "ta"));
  assert.ok(hasSelectedSpeechScript("నా హాల్ టికెట్", "te"));
  assert.ok(hasSelectedSpeechScript("My hall ticket", "en"));
  assert.equal(hasSelectedSpeechScript("nanna hall ticket", "kn"), false);
  assert.equal(hasSelectedSpeechScript("मेरा हॉल टिकट", "kn"), false);
});
