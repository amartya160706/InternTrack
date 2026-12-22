import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
  headers: { 'Content-Type': 'application/json' },
  timeout: 10000,
});

export const SESSION_TOKEN_KEY = 'interntrack.token';

export function readSessionToken() {
  return window.sessionStorage.getItem(SESSION_TOKEN_KEY);
}

export function clearSessionToken() {
  window.sessionStorage.removeItem(SESSION_TOKEN_KEY);
}

api.interceptors.request.use((config) => {
  const token = readSessionToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use((response) => response, (error) => {
  if (error.response?.status === 401 && readSessionToken()) {
    clearSessionToken();
    window.dispatchEvent(new Event('interntrack:unauthorized'));
  }
  return Promise.reject(error);
});

export default api;
