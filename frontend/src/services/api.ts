import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';

const API_URL = process.env.EXPO_PUBLIC_BACKEND_URL || '';

const api = axios.create({
  baseURL: `${API_URL}/api`,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add auth token to requests
api.interceptors.request.use(
  async (config) => {
    const token = await AsyncStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Auth API
export const authAPI = {
  login: (email: string, password: string, remember_me: boolean = false) =>
    api.post('/auth/login', { email, password, remember_me }),
  register: (data: any) => api.post('/auth/register', data),
  getMe: () => api.get('/auth/me'),
  changePassword: (old_password: string, new_password: string) =>
    api.put(`/auth/change-password?old_password=${old_password}&new_password=${new_password}`),
};

// Annonces API
export const annoncesAPI = {
  getAll: (filters?: { pays_depart?: string; pays_arrivee?: string; date_depart?: string }) =>
    api.get('/annonces', { params: filters }),
  getOne: (id: string) => api.get(`/annonces/${id}`),
  getMine: () => api.get('/my-annonces'),
  create: (data: any) => api.post('/annonces', data),
  update: (id: string, data: any) => api.put(`/annonces/${id}`, data),
  delete: (id: string) => api.delete(`/annonces/${id}`),
};

// Messages API
export const messagesAPI = {
  getAll: () => api.get('/messages'),
  getConversation: (userId: string) => api.get(`/messages/conversation/${userId}`),
  getContacts: () => api.get('/messages/contacts'),
  send: (receiver_id: string, content: string) =>
    api.post('/messages', { receiver_id, content }),
};

// Notifications API
export const notificationsAPI = {
  getAll: () => api.get('/notifications'),
  markRead: (id: string) => api.put(`/notifications/${id}/read`),
  markAllRead: () => api.put('/notifications/read-all'),
};

// Payments API
export const paymentsAPI = {
  create: (payment_method: string, amount: number = 10) =>
    api.post('/payments', { payment_method, amount }),
  getAll: () => api.get('/payments'),
};

// Favorites API
export const favoritesAPI = {
  getAll: () => api.get('/favorites'),
  add: (gpId: string) => api.post(`/favorites/${gpId}`),
  remove: (gpId: string) => api.delete(`/favorites/${gpId}`),
};

// Signalements API
export const signalementsAPI = {
  create: (reported_user_id: string, reason: string) =>
    api.post('/signalements', { reported_user_id, reason }),
};

// Admin API
export const adminAPI = {
  getUsers: (role?: string) => api.get('/admin/users', { params: { role } }),
  createUser: (data: any) => api.post('/admin/users', data),
  toggleUserActive: (userId: string) => api.put(`/admin/users/${userId}/toggle-active`),
  getStats: () => api.get('/admin/stats'),
  getSignalements: () => api.get('/admin/signalements'),
  updateAnnonceStatus: (annonceId: string, status: string) =>
    api.put(`/admin/annonces/${annonceId}/status?status=${status}`),
  getSettings: () => api.get('/settings'),
  updateSettings: (data: any) => api.put('/settings', data),
  getPromotions: () => api.get('/promotions'),
  createPromotion: (title: string, message: string, image_base64?: string) =>
    api.post(`/promotions?title=${encodeURIComponent(title)}&message=${encodeURIComponent(message)}${image_base64 ? `&image_base64=${encodeURIComponent(image_base64)}` : ''}`),
  updatePromotion: (id: string, data: any) => api.put(`/promotions/${id}`, null, { params: data }),
};

export default api;
