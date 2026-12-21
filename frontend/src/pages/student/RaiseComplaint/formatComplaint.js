export function formatEnglishComplaint(text) {
  if (/[\u0900-\u0dff]/.test(text || "")) return "";
  const cleaned = (text || "").replace(/^Complaint details:\s*/i, "").trim();
  return cleaned ? `Complaint details:\n${cleaned}` : "";
}

export function createComplaintTitle(text) {
  const cleaned = (text || "").replace(/^Complaint details:\s*/i, "").trim().replace(/\s+/g, " ");
  const firstSentence = cleaned.split(/[.!?।](?:\s|$)/u)[0].trim();
  const title = firstSentence.length >= 4 ? firstSentence : cleaned;
  return title.slice(0, 100).trim() || "Student complaint";
}
