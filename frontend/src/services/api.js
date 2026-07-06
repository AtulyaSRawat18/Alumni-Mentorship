import axios from 'axios';
import { API_BASE_URL } from '../config/api';

export const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' }
});

api.interceptors.response.use(
  response => response,
  error => {
    if (error.response?.status === 401 && !error.config?.url?.includes('/auth/login')) {
      window.dispatchEvent(new Event('nalum:session-expired'));
    }
    return Promise.reject(error);
  }
);

export const getErrorMessage = error =>
  error?.response?.data?.message || error?.message || 'Something went wrong. Please try again.';

export const platformApi = { home: () => api.get('/'), health: () => api.get('/health') };

export const authApi = {
  me: () => api.get('/auth/me'), login: data => api.post('/auth/login', data),
  register: data => api.post('/auth/signup', data), logout: () => api.post('/auth/logout'),
  update: data => api.patch('/auth/me', data)
};
export const mentorApi = {
  list: params => api.get('/mentors', { params }), get: id => api.get(`/mentors/${id}`),
  self: () => api.get('/mentors/profile'),
  create: data => api.post('/mentors/profile', data), update: data => api.put('/mentors/profile', data),
  remove: () => api.delete('/mentors/profile')
};
export const bookingApi = {
  create: data => api.post('/bookings', data), my: () => api.get('/bookings/my'),
  student: () => api.get('/bookings/student'), mentor: () => api.get('/bookings/mentor'),
  get: id => api.get(`/bookings/${id}`), setStatus: (id, status) => api.patch(`/bookings/${id}/status`, { status }),
  cancel: id => api.patch(`/bookings/${id}/cancel`),
  confirm: (id, data) => api.patch(`/bookings/${id}/confirm`, data),
  updateMeeting: (id, data) => api.patch(`/bookings/${id}/meeting`, data),
  complete: id => api.patch(`/bookings/${id}/complete`)
};
export const forumApi = {
  posts: params => api.get('/forum/posts', { params }), post: id => api.get(`/forum/posts/${id}`),
  createPost: data => api.post('/forum/posts', data), updatePost: (id, data) => api.patch(`/forum/posts/${id}`, data),
  deletePost: id => api.delete(`/forum/posts/${id}`), comments: id => api.get(`/forum/posts/${id}/comments`),
  addComment: (id, data) => api.post(`/forum/posts/${id}/comments`, data),
  updateComment: (id, data) => api.patch(`/comments/${id}`, data), deleteComment: id => api.delete(`/comments/${id}`)
};
export const dashboardApi = {
  student: () => api.get('/dashboard/student'), mentor: () => api.get('/dashboard/mentor')
};
