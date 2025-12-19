import axios from 'axios';
import { logout } from './auth'; // Assuming logout clears tokens and redirects

const API_BASE_URL = 'http://localhost:8080';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('accessToken');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Response interceptor for token refresh
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    const refreshToken = localStorage.getItem('refreshToken');

    // Check if the error is 403, a refresh token exists, and it's not a retry
    if (error.response.status === 403 && refreshToken && !originalRequest._retry) {
      originalRequest._retry = true; // Mark as retried

      try {
        const response = await axios.post(`${API_BASE_URL}/api/user/refresh`, { refreshToken });
        const { accessToken, refreshToken: newRefreshToken } = response.data.data;

        localStorage.setItem('accessToken', accessToken);
        localStorage.setItem('refreshToken', newRefreshToken);

        // Update the header of the original request and retry
        originalRequest.headers.Authorization = `Bearer ${accessToken}`;
        return api(originalRequest);

      } catch (refreshError) {
        console.error('Unable to refresh token:', refreshError);
        // If refresh fails, log the user out
        alert('세션이 만료되었습니다. 다시 로그인해주세요.');
        await logout(); // This should clear tokens
        window.location.href = '/login'; // Force redirect
        return Promise.reject(refreshError);
      }
    }

    // For other errors, just reject
    return Promise.reject(error);
  }
);


export default api;