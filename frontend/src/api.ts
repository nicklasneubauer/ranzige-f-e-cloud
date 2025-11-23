import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || '';

const api = axios.create({
  baseURL: API_URL,
});

// Token aus localStorage hinzufügen
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Bei 401 ausloggen
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/';
    }
    return Promise.reject(error);
  }
);

// Auth
export const login = (username: string, password: string) =>
  api.post('/api/auth/login', { username, password });

export const register = (username: string, email: string, password: string) =>
  api.post('/api/auth/register', { username, email, password });

export const getMe = () => api.get('/api/auth/me');

// Users
export const getUsers = () => api.get('/api/users');
export const deleteUser = (id: number) => api.delete(`/api/users/${id}`);
export const updateUserRole = (id: number, role: string) =>
  api.patch(`/api/users/${id}/role`, { role });
export const changePassword = (currentPassword: string, newPassword: string) =>
  api.patch('/api/users/password', { currentPassword, newPassword });

// Calendar Images
export const getCalendarImages = () => api.get('/api/images/calendar');
export const uploadCalendarImage = (month: number, file: File) => {
  const formData = new FormData();
  formData.append('image', file);
  return api.post(`/api/images/calendar/${month}`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
};
export const deleteCalendarImage = (month: number) =>
  api.delete(`/api/images/calendar/${month}`);

// Extra Photos
export const getExtraPhotos = () => api.get('/api/images/extras');
export const uploadExtraPhoto = (file: File, description?: string) => {
  const formData = new FormData();
  formData.append('image', file);
  if (description) formData.append('description', description);
  return api.post('/api/images/extras', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
};
export const updateExtraPhotoDescription = (id: number, description: string) =>
  api.patch(`/api/images/extras/${id}`, { description });
export const deleteExtraPhoto = (id: number) =>
  api.delete(`/api/images/extras/${id}`);

export default api;
