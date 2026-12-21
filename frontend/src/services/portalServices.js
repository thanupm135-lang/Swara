import api from "./api";
import { postAudioForm } from "./audioUpload";

export const aiService = {
  speechSnapshot: async (blob, language, filename, transcriptOnly = false) => {
    const form = new FormData();
    form.append("audio", blob, filename);
    form.append("language", language);
    if (transcriptOnly) form.append("transcript_only", "true");
    return (await postAudioForm(api, "/api/ai/speech-snapshot", form)).data;
  },
  getLanguages: async () => (await api.get("/api/languages")).data,
  getCapabilities: async () => (await api.get("/api/ai/capabilities")).data,
  detectLanguage: async (text) => (await api.post("/api/ai/detect-language", { text })).data,
  translate: async (text, source_language = null) =>
    (await api.post("/api/ai/translate", { text, source_language, target_language: "en" })).data,
  analyze: async ({ text, title = "", preferred_language = null }) =>
    (await api.post("/api/ai/analyze", { text, title, preferred_language })).data,
  uploadAudio: async (blob, language = "en", filename = "complaint-voice.webm", includeAudioTranslation = false, transcribe = true) => {
    const form = new FormData();
    form.append("audio", blob, filename);
    form.append("language", language);
    if (includeAudioTranslation) form.append("include_audio_translation", "true");
    if (!transcribe) form.append("transcribe", "false");
    return (
      await postAudioForm(api, "/api/ai/speech-to-text", form)
    ).data;
  },
};

export const departmentService = {
  list: async () => (await api.get("/api/departments")).data,
};

export const notificationService = {
  list: async (unreadOnly = false) =>
    (await api.get("/api/notifications", { params: { unread_only: unreadOnly } })).data,
  markRead: async (id) => (await api.patch(`/api/notifications/${id}/read`)).data,
  markAllRead: async () => (await api.patch("/api/notifications/read-all")).data,
};

export const studentService = {
  dashboard: async () => (await api.get("/api/student/dashboard")).data,
  listComplaints: async (params = {}) => (await api.get("/api/student/complaints", { params })).data,
  getComplaint: async (id) => (await api.get(`/api/student/complaints/${id}`)).data,
  createComplaint: async (payload) => (await api.post("/api/student/complaints", payload)).data,
  trackTicket: async (ticketNumber) =>
    (await api.get(`/api/student/track/${encodeURIComponent(ticketNumber.trim())}`)).data,
};

export const staffService = {
  dashboard: async () => (await api.get("/api/staff/dashboard")).data,
  listComplaints: async (params = {}) => (await api.get("/api/staff/complaints", { params })).data,
  getComplaint: async (id) => (await api.get(`/api/staff/complaints/${id}`)).data,
  accept: async (id, payload) => (await api.post(`/api/staff/complaints/${id}/accept`, payload)).data,
  reject: async (id, payload) => (await api.post(`/api/staff/complaints/${id}/reject`, payload)).data,
  updateStatus: async (id, payload) => (await api.patch(`/api/staff/complaints/${id}/status`, payload)).data,
  addRemark: async (id, payload) => (await api.post(`/api/staff/complaints/${id}/remarks`, payload)).data,
  resolve: async (id, payload) => (await api.post(`/api/staff/complaints/${id}/resolve`, payload)).data,
};

export const adminService = {
  dashboard: async () => (await api.get("/api/admin/dashboard")).data,
  listComplaints: async (params = {}) => (await api.get("/api/admin/complaints", { params })).data,
  getComplaint: async (id) => (await api.get(`/api/admin/complaints/${id}`)).data,
  reassignComplaint: async (id, payload) =>
    (await api.post(`/api/admin/complaints/${id}/reassign`, payload)).data,
  listStaffRequests: async (status = "PENDING") =>
    (await api.get("/api/admin/staff-requests", { params: { status } })).data,
  approveStaff: async (userId) =>
    (await api.post(`/api/admin/staff-requests/${userId}/approve`)).data,
  rejectStaff: async (userId) =>
    (await api.post(`/api/admin/staff-requests/${userId}/reject`)).data,
  listUsers: async (params = {}) => (await api.get("/api/admin/users", { params })).data,
  updateUserStatus: async (userId, payload) =>
    (await api.patch(`/api/admin/users/${userId}/status`, payload)).data,
  listDepartments: async () => (await api.get("/api/admin/departments")).data,
  createDepartment: async (payload) => (await api.post("/api/admin/departments", payload)).data,
  updateDepartment: async (id, payload) =>
    (await api.put(`/api/admin/departments/${id}`, payload)).data,
  getDepartmentStaff: async (id) =>
    (await api.get(`/api/admin/departments/${id}/staff`)).data,
  getReports: async () => (await api.get("/api/admin/reports")).data,
};
