export function formatEnglishComplaint(text) {
  if (/[\u0900-\u0dff]/.test(text || "")) return "";
  const cleaned = (text || "").replace(/^Complaint details:\s*/i, "").trim();
  return cleaned ? `Complaint details:\n${cleaned}` : "";
}
