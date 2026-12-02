import axios from 'axios';

const baseURL =
  import.meta.env.VITE_API_BASE_URL || 'https://motobond.onrender.com/api';

export const apiClient = axios.create({
  baseURL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

export function extractErrorMessage(err, fallback = 'Something went wrong. Please try again.') {
  if (err?.response?.data?.message) {
    return err.response.data.message;
  }
  if (err?.code === 'ECONNABORTED') {
    return 'Request timed out. Please check your connection and retry.';
  }
  if (err?.message === 'Network Error') {
    return 'Unable to reach Motobond Industries API server. Please ensure the backend is running.';
  }
  return err?.message || fallback;
}
