import test from "node:test";
import assert from "node:assert/strict";
import { createComplaintTitle } from "../src/pages/student/RaiseComplaint/formatComplaint.js";

test("generates a valid title without requiring student input", () => {
  assert.equal(createComplaintTitle("Complaint details:\nMy hall ticket is missing. Please help."), "My hall ticket is missing");
  assert.equal(createComplaintTitle("ನನ್ನ ಹಾಲ್ ಟಿಕೆಟ್ ಬಂದಿಲ್ಲ"), "ನನ್ನ ಹಾಲ್ ಟಿಕೆಟ್ ಬಂದಿಲ್ಲ");
  assert.equal(createComplaintTitle("a".repeat(300)).length, 100);
});
