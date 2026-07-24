import axios from 'axios';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json'
  },
  timeout: 60000 // Increased timeout for AI operations
});

// Request interceptor
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// Job APIs
export const jobAPI = {
  getAll: (params) => api.get('/jobs', { params }),
  getById: (id) => api.get(`/jobs/${id}`),
  getRecommended: () => api.get('/jobs/recommended'),
  getTrending: () => api.get('/jobs/trending'),
  getDeadlines: (days) => api.get('/jobs/deadlines', { params: { days } }),
  getCompanies: () => api.get('/jobs/companies'),
  create: (data) => api.post('/jobs', data),
  update: (id, data) => api.put(`/jobs/${id}`, data)
};

// Auth APIs
export const authAPI = {
  login: (data) => api.post('/auth/login', data),
  register: (data) => api.post('/auth/register', data),
  getMe: () => api.get('/auth/me'),
  updateProfile: (data) => api.put('/auth/profile', data),
  updatePassword: (data) => api.put('/auth/password', data),
  saveJob: (jobId) => api.post(`/auth/save-job/${jobId}`),
  applyJob: (jobId, data) => api.post(`/auth/apply/${jobId}`, data),
  updateApplication: (jobId, data) => api.put(`/auth/application/${jobId}`, data)
};

// Resume APIs (with Gemini AI features)
export const resumeAPI = {
  getAll: () => api.get('/resume'),
  upload: (formData) => api.post('/resume/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),
  setActive: (id) => api.put(`/resume/${id}/activate`),
  delete: (id) => api.delete(`/resume/${id}`),
  analyze: (id, data) => api.post(`/resume/analyze/${id}`, data),
  improve: (data) => api.post('/resume/improve', data),
  autoSelect: (jobId) => api.post(`/resume/auto-select/${jobId}`),
  // New Gemini AI features
  generateCoverLetter: (jobId) => api.post(`/resume/cover-letter/${jobId}`),
  optimizeLinkedIn: () => api.get('/resume/linkedin-optimize'),
  reviewPortfolio: (data) => api.post('/resume/portfolio-review', data)
};

// Email APIs (with Gemini AI features)
export const emailAPI = {
  getAll: (params) => api.get('/email', { params }),
  getStats: () => api.get('/email/stats'),
  generateDraft: (data) => api.post('/email/draft', data),
  // New Gemini AI features
  generateVariations: (data) => api.post('/email/variations', data),
  improveEmail: (id) => api.post(`/email/improve/${id}`),
  update: (id, data) => api.put(`/email/${id}`, data),
  send: (id) => api.post(`/email/${id}/send`),
  delete: (id) => api.delete(`/email/${id}`),
  setFollowUp: (id, data) => api.post(`/email/${id}/follow-up`, data)
};

// Dashboard APIs
export const dashboardAPI = {
  getOverview: () => api.get('/dashboard'),
  getPipeline: () => api.get('/dashboard/pipeline'),
  getChallenges: () => api.get('/dashboard/challenges'),
  getLeaderboard: (params) => api.get('/dashboard/leaderboard', { params })
};

// Community APIs
export const communityAPI = {
  getAll: (params) => api.get('/community', { params }),
  getById: (id) => api.get(`/community/${id}`),
  create: (data) => api.post('/community', data),
  update: (id, data) => api.put(`/community/${id}`, data),
  delete: (id) => api.delete(`/community/${id}`),
  vote: (id, voteType) => api.post(`/community/${id}/vote`, { voteType }),
  addComment: (id, content) => api.post(`/community/${id}/comment`, { content }),
  deleteComment: (postId, commentId) => api.delete(`/community/${postId}/comment/${commentId}`),
  getTrendingTags: () => api.get('/community/tags/trending')
};

// Interview APIs (with Gemini AI features)
export const interviewAPI = {
  getPrep: (jobId) => api.get(`/interview/${jobId}`),
  addExperience: (jobId, data) => api.post(`/interview/${jobId}/experience`, data),
  getMockInterview: (data) => api.post('/interview/mock', data),
  getCompanyResources: (company) => api.get(`/interview/company/${company}`),
  // New Gemini AI features
  getCareerAdvice: (data) => api.post('/interview/career-advice', data),
  getSalaryNegotiation: (data) => api.post('/interview/salary-negotiation', data)
};

// Analytics APIs
export const analyticsAPI = {
  getTrends: (params) => api.get('/analytics/trends', { params }),
  getSalary: () => api.get('/analytics/salary'),
  getSkills: () => api.get('/analytics/skills'),
  getCompetition: () => api.get('/analytics/competition'),
  getCompanies: (params) => api.get('/analytics/companies', { params })
};

// Notification APIs
export const notificationAPI = {
  getAll: (params) => api.get('/notifications', { params }),
  markAsRead: (id) => api.put(`/notifications/${id}/read`),
  markAllAsRead: () => api.put('/notifications/read-all'),
  delete: (id) => api.delete(`/notifications/${id}`),
  getPreferences: () => api.get('/notifications/preferences'),
  updatePreferences: (data) => api.put('/notifications/preferences', data)
};

// Scraper APIs (pull real jobs from live sources)
export const scraperAPI = {
  runAll: (data = {}) => api.post('/scraper/run', data),
  enrichEmails: (data) => api.post('/scraper/enrich-emails', data),
  getScrapers: () => api.get('/scraper'),
  getStats: () => api.get('/scraper/stats'),
  getRecent: (params) => api.get('/scraper/recent', { params })
};

// AI-specific APIs (Gemini powered)
export const aiAPI = {
  // Resume AI
  analyzeResume: (resumeId, data) => api.post(`/resume/analyze/${resumeId}`, data),
  improveResume: (data) => api.post('/resume/improve', data),
  generateCoverLetter: (jobId) => api.post(`/resume/cover-letter/${jobId}`),
  optimizeLinkedIn: () => api.get('/resume/linkedin-optimize'),
  reviewPortfolio: (data) => api.post('/resume/portfolio-review', data),
  
  // Email AI
  generateEmailDraft: (data) => api.post('/email/draft', data),
  generateEmailVariations: (data) => api.post('/email/variations', data),
  improveEmail: (id) => api.post(`/email/improve/${id}`),
  
  // Interview AI
  getMockInterview: (data) => api.post('/interview/mock', data),
  getCareerAdvice: (data) => api.post('/interview/career-advice', data),
  getSalaryNegotiation: (data) => api.post('/interview/salary-negotiation', data)
};

export default api;
