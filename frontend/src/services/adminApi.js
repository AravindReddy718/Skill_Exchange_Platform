import api from "./api";

// 1. Overview
export const fetchAdminOverview = async () => {
  const { data } = await api.get("/admin/overview");
  return data;
};

// 2. Users
export const fetchAdminUsers = async (params = {}) => {
  const { data } = await api.get("/admin/users", { params });
  return data;
};

export const updateAdminUserStatus = async (userId, isSuspended) => {
  const { data } = await api.patch(`/admin/users/${userId}/status`, { isSuspended });
  return data;
};

export const deleteAdminUser = async (userId) => {
  const { data } = await api.delete(`/admin/users/${userId}`);
  return data;
};

// 3. Verifications
export const fetchAdminVerifications = async (params = {}) => {
  const { data } = await api.get("/admin/verifications", { params });
  return data;
};

export const reviewAdminVerification = async (verificationId, payload) => {
  const { data } = await api.patch(`/admin/verifications/${verificationId}`, payload);
  return data;
};

// 4. Categories & Skills
export const fetchAdminCategories = async () => {
  const { data } = await api.get("/admin/skills/categories");
  return data;
};

export const createAdminCategory = async (payload) => {
  const { data } = await api.post("/admin/skills/categories", payload);
  return data;
};

export const updateAdminCategory = async (categoryId, payload) => {
  const { data } = await api.patch(`/admin/skills/categories/${categoryId}`, payload);
  return data;
};

export const fetchAdminSkills = async (params = {}) => {
  const { data } = await api.get("/admin/skills", { params });
  return data;
};

export const deleteAdminSkill = async (skillId) => {
  const { data } = await api.delete(`/admin/skills/${skillId}`);
  return data;
};

// 5. Exchanges & Sessions
export const fetchAdminExchanges = async (params = {}) => {
  const { data } = await api.get("/admin/exchanges", { params });
  return data;
};

export const forceCancelAdminExchange = async (exchangeId) => {
  const { data } = await api.patch(`/admin/exchanges/${exchangeId}/force-cancel`);
  return data;
};

export const fetchAdminSessions = async (params = {}) => {
  const { data } = await api.get("/admin/exchanges/sessions", { params });
  return data;
};

export const forceCancelAdminSession = async (sessionId) => {
  const { data } = await api.patch(`/admin/exchanges/sessions/${sessionId}/force-cancel`);
  return data;
};

// 6. Reports & Moderation
export const fetchAdminReports = async (params = {}) => {
  const { data } = await api.get("/admin/moderation", { params });
  return data;
};

export const moderateAdminReport = async (reportId, payload) => {
  const { data } = await api.patch(`/admin/moderation/${reportId}`, payload);
  return data;
};
