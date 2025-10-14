import axios, { AxiosInstance, AxiosError } from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

class ApiService {
  private api: AxiosInstance;

  constructor() {
    this.api = axios.create({
      baseURL: API_BASE_URL,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    // Request interceptor для добавления токена
    this.api.interceptors.request.use(
      (config) => {
        const token = localStorage.getItem('accessToken');
        if (token) {
          config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
      },
      (error) => Promise.reject(error)
    );

    // Response interceptor для обработки ошибок
    this.api.interceptors.response.use(
      (response) => response,
      async (error: AxiosError) => {
        const originalRequest: any = error.config;

        // Если 401 и это не запрос на refresh
        if (error.response?.status === 401 && !originalRequest._retry) {
          originalRequest._retry = true;

          try {
            const refreshToken = localStorage.getItem('refreshToken');
            if (!refreshToken) throw new Error('No refresh token');

            const { data } = await axios.post(`${API_BASE_URL}/auth/refresh`, {
              refreshToken,
            });

            localStorage.setItem('accessToken', data.accessToken);
            originalRequest.headers.Authorization = `Bearer ${data.accessToken}`;

            return this.api(originalRequest);
          } catch (refreshError) {
            // Refresh failed - logout
            localStorage.removeItem('accessToken');
            localStorage.removeItem('refreshToken');
            window.location.href = '/login';
            return Promise.reject(refreshError);
          }
        }

        return Promise.reject(error);
      }
    );
  }

  // Auth
  async register(data: any) {
    const response = await this.api.post('/auth/register', data);
    return response.data;
  }

  async login(data: any) {
    const response = await this.api.post('/auth/login', data);
    return response.data;
  }

  async logout() {
    const refreshToken = localStorage.getItem('refreshToken');
    await this.api.post('/auth/logout', { refreshToken });
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
  }

  // Routes
  async getRoutes(params?: any) {
    const response = await this.api.get('/routes', { params });
    return response.data;
  }

  async getRouteById(id: string) {
    const response = await this.api.get(`/routes/${id}`);
    return response.data;
  }

  async getRouteContent(id: string) {
    const response = await this.api.get(`/routes/${id}/content`);
    return response.data;
  }

  async getRouteReviews(id: string, params?: any) {
    const response = await this.api.get(`/routes/${id}/reviews`, { params });
    return response.data;
  }

  async createReview(routeId: string, data: any) {
    const response = await this.api.post(`/routes/${routeId}/reviews`, data);
    return response.data;
  }

  async getCities() {
    const response = await this.api.get('/routes/cities');
    return response.data;
  }

  async getThemes() {
    const response = await this.api.get('/routes/themes');
    return response.data;
  }

  // User
  async getCurrentUser() {
    const response = await this.api.get('/users/me');
    return response.data;
  }

  async updateProfile(data: any) {
    const response = await this.api.put('/users/me', data);
    return response.data;
  }

  async getPurchases(params?: any) {
    const response = await this.api.get('/users/me/purchases', { params });
    return response.data;
  }

  // Payments
  async createPayment(data: any) {
    const response = await this.api.post('/payments/create', data);
    return response.data;
  }

  async getPaymentStatus(purchaseId: string) {
    const response = await this.api.get(`/payments/status/${purchaseId}`);
    return response.data;
  }

  // Author
  async getAuthorDashboard() {
    const response = await this.api.get('/author/dashboard');
    return response.data;
  }

  async getAuthorRoutes() {
    const response = await this.api.get('/author/routes');
    return response.data;
  }

  async createRoute(data: any) {
    const response = await this.api.post('/author/routes', data);
    return response.data;
  }

  async updateRoute(id: string, data: any) {
    const response = await this.api.put(`/author/routes/${id}`, data);
    return response.data;
  }

  async addRoutePoint(routeId: string, data: any) {
    const response = await this.api.post(`/author/routes/${routeId}/points`, data);
    return response.data;
  }

  async submitRoute(routeId: string) {
    const response = await this.api.post(`/author/routes/${routeId}/submit`);
    return response.data;
  }

  async getPayouts(params?: any) {
    const response = await this.api.get('/author/payouts', { params });
    return response.data;
  }

  // Admin
  async getPendingRoutes() {
    const response = await this.api.get('/admin/routes/pending');
    return response.data;
  }

  async approveRoute(routeId: string) {
    const response = await this.api.post(`/admin/routes/${routeId}/approve`);
    return response.data;
  }

  async rejectRoute(routeId: string, reason: string) {
    const response = await this.api.post(`/admin/routes/${routeId}/reject`, { reason });
    return response.data;
  }

  async getAnalytics() {
    const response = await this.api.get('/admin/analytics');
    return response.data;
  }
}

export const apiService = new ApiService();

