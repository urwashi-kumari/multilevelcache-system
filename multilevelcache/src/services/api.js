import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api/cache';

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
});

export const putKey = async (data) => api.put('/put', data);
export const getKey = async (key) => api.get(`/get/${encodeURIComponent(key)}`);
export const deleteKey = async (key) => api.delete(`/delete/${encodeURIComponent(key)}`);
export const resetCache = async () => api.post('/reset');
export const getStats = async () => api.get('/stats');
export const setPolicy = async (policy) => api.post('/policy', { policy });
export const simulateRequests = async () => api.post('/simulate');
