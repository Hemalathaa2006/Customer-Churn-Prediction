/**
 * Clean API service layer for communicating with the FastAPI backend.
 * Includes user-friendly error handling for network or validation issues.
 */

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';

async function request(path, options = {}) {
  const url = `${API_BASE_URL}${path}`;
  try {
    const response = await fetch(url, options);
    if (!response.ok) {
      let message = 'Something went wrong while communicating with the server.';
      try {
        const errBody = await response.json();
        if (errBody?.detail) {
          message =
            typeof errBody.detail === 'string'
              ? errBody.detail
              : JSON.stringify(errBody.detail);
        }
      } catch {
        message = `Server returned status ${response.status}.`;
      }
      throw new Error(message);
    }
    return await response.json();
  } catch (error) {
    if (error.name === 'TypeError' && error.message.includes('fetch')) {
      throw new Error(
        'Cannot connect to the backend API. Make sure the FastAPI server is running on port 8000.'
      );
    }
    throw error;
  }
}

export const api = {
  getApiBaseUrl: () => API_BASE_URL,

  health: () => request('/api/health'),
  getDatasetStatus: () => request('/api/dataset/status'),
  loadDemoData: () => request('/api/dataset/load-demo', { method: 'POST' }),

  uploadDataset: (file) => {
    const formData = new FormData();
    formData.append('file', file);
    return request('/api/dataset/upload', {
      method: 'POST',
      body: formData,
    });
  },

  getDashboard: () => request('/api/dashboard'),

  getCustomers: (params = {}) => {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') {
        query.set(k, String(v));
      }
    });
    return request(`/api/customers?${query.toString()}`);
  },

  getCustomerDetail: (customerId) =>
    request(`/api/customers/${encodeURIComponent(customerId)}`),

  exploreData: (params = {}) => {
    const query = new URLSearchParams(params);
    return request(`/api/explorer?${query.toString()}`);
  },

  getAnalytics: (params = {}) => {
    const query = new URLSearchParams(params);
    return request(`/api/analytics?${query.toString()}`);
  },

  getModels: () => request('/api/models'),
  retrainModels: () => request('/api/models/train', { method: 'POST' }),

  predictSingle: (payload) =>
    request('/api/predict', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),

  predictBatch: (file) => {
    const formData = new FormData();
    formData.append('file', file);
    return request('/api/predict/batch', {
      method: 'POST',
      body: formData,
    });
  },

  getExplainability: (customerId = '') =>
    request(
      customerId
        ? `/api/explainability?customer_id=${encodeURIComponent(customerId)}`
        : '/api/explainability'
    ),

  getInsights: () => request('/api/insights'),
  getReportSummary: () => request('/api/reports/summary'),
  getSettings: () => request('/api/settings'),

  updateSettings: (payload) =>
    request('/api/settings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),

  getCsvDownloadUrl: () => `${API_BASE_URL}/api/reports/download/csv`,
  getPdfDownloadUrl: () => `${API_BASE_URL}/api/reports/download/pdf`,
};
