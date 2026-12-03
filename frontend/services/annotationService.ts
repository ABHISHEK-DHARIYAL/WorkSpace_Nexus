import api from './api/client';

export const annotationService = {
  getAll: () => api.get('/highlight'),
  getByPage: (pageId: string) => api.get(`/highlight/${pageId}`),
  create: (data: any) => api.post('/highlight', data),
  update: (id: string, data: any) => api.put(`/highlight/${id}`, data),
  delete: (id: string) => api.delete(`/highlight/${id}`),
};
