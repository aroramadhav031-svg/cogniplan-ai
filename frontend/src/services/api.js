
const API_BASE = '/api';

const getHeaders = () => {
  const token = localStorage.getItem('token');
  const headers = {
    'Content-Type': 'application/json'
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  return headers;
};

async function handleResponse(res) {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `HTTP error ${res.status}`);
  }
  return data;
}

export const api = {
  // Auth
  login: (email, password) =>
    fetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    }).then(handleResponse),

  register: (name, email, password) =>
    fetch(`${API_BASE}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, password })
    }).then(handleResponse),

  getMe: () =>
    fetch(`${API_BASE}/auth/me`, {
      headers: getHeaders()
    }).then(handleResponse),

  getPreferences: () =>
    fetch(`${API_BASE}/auth/preferences`, {
      headers: getHeaders()
    }).then(handleResponse),

  updatePreferences: (preferencesData) =>
    fetch(`${API_BASE}/auth/preferences`, {
      method: 'PUT',
      headers: getHeaders(),
      body: JSON.stringify(preferencesData)
    }).then(handleResponse),

  // Goals
  getGoals: () =>
    fetch(`${API_BASE}/goals`, {
      headers: getHeaders()
    }).then(handleResponse),

  getGoalById: (id) =>
    fetch(`${API_BASE}/goals/${id}`, {
      headers: getHeaders()
    }).then(handleResponse),

  createGoal: (goalData) =>
    fetch(`${API_BASE}/goals`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(goalData)
    }).then(handleResponse),

  updateGoal: (id, goalData) =>
    fetch(`${API_BASE}/goals/${id}`, {
      method: 'PUT',
      headers: getHeaders(),
      body: JSON.stringify(goalData)
    }).then(handleResponse),

  deleteGoal: (id) =>
    fetch(`${API_BASE}/goals/${id}`, {
      method: 'DELETE',
      headers: getHeaders()
    }).then(handleResponse),

  // Tasks
  getTasks: (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return fetch(`${API_BASE}/tasks?${query}`, {
      headers: getHeaders()
    }).then(handleResponse);
  },

  createTask: (taskData) =>
    fetch(`${API_BASE}/tasks`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(taskData)
    }).then(handleResponse),

  updateTask: (id, updates) =>
    fetch(`${API_BASE}/tasks/${id}`, {
      method: 'PATCH',
      headers: getHeaders(),
      body: JSON.stringify(updates)
    }).then(handleResponse),

  deleteTask: (id) =>
    fetch(`${API_BASE}/tasks/${id}`, {
      method: 'DELETE',
      headers: getHeaders()
    }).then(handleResponse),

  getTaskLogs: (id) =>
    fetch(`${API_BASE}/tasks/${id}/logs`, {
      headers: getHeaders()
    }).then(handleResponse),

  // AI Planning
  getAIStatus: () =>
    fetch(`${API_BASE}/ai/status`, {
      headers: getHeaders()
    }).then(handleResponse),

  generatePlan: (goal_id) =>
    fetch(`${API_BASE}/ai/plan`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ goal_id })
    }).then(handleResponse),

  approveProposal: (proposal_id, edited_proposal = null) =>
    fetch(`${API_BASE}/ai/proposals/${proposal_id}/approve`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ edited_proposal })
    }).then(handleResponse),

  rejectProposal: (proposal_id) =>
    fetch(`${API_BASE}/ai/proposals/${proposal_id}/reject`, {
      method: 'POST',
      headers: getHeaders()
    }).then(handleResponse),

  generateReplan: (goal_id) =>
    fetch(`${API_BASE}/ai/replan`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ goal_id })
    }).then(handleResponse),

  applyReplan: (proposal_id, adjustments) =>
    fetch(`${API_BASE}/ai/replan/apply`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ proposal_id, adjustments })
    }).then(handleResponse),

  // Progress
  getProgressSummary: () =>
    fetch(`${API_BASE}/progress`, {
      headers: getHeaders()
    }).then(handleResponse),

  getGoalProgress: (goal_id) =>
    fetch(`${API_BASE}/progress/goal/${goal_id}`, {
      headers: getHeaders()
    }).then(handleResponse),

  // Gamification
  getGamification: () =>
    fetch(`${API_BASE}/gamification`, {
      headers: getHeaders()
    }).then(handleResponse)
};
