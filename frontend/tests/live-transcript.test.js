import test from "node:test";
import assert from "node:assert/strict";
import { mergeCumulativeTranscript } from "../src/components/speechTranscript.js";

test("cumulative snapshots append without repeating earlier speech", () => {
  assert.equal(mergeCumulativeTranscript("", "ನನ್ನ ಹಾಲ್"), "ನನ್ನ ಹಾಲ್");
  assert.equal(mergeCumulativeTranscript("ನನ್ನ ಹಾಲ್", "ನನ್ನ ಹಾಲ್ ಟಿಕೆಟ್"), "ನನ್ನ ಹಾಲ್ ಟಿಕೆಟ್");
  assert.equal(mergeCumulativeTranscript("ನನ್ನ ಹಾಲ್ ಟಿಕೆಟ್", "ನನ್ನ ಹಾಲ್ ಟಿಕೆಟ್ ಬಂದಿಲ್ಲ"), "ನನ್ನ ಹಾಲ್ ಟಿಕೆಟ್ ಬಂದಿಲ್ಲ");
});

test("revised earlier words preserve the displayed prefix and append at an overlap", () => {
  assert.equal(mergeCumulativeTranscript("My hall ticket", "The hall ticket is missing"), "My hall ticket is missing");
  assert.equal(mergeCumulativeTranscript("My hall ticket", "My hall ticket"), "My hall ticket");
  assert.equal(mergeCumulativeTranscript("My hall ticket.", "My hall ticket is missing."), "My hall ticket is missing.");
  assert.equal(mergeCumulativeTranscript("My hall ticket", "Unrelated final speech", true), "Unrelated final speech");
});
