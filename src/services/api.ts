import axios, { AxiosInstance, InternalAxiosRequestConfig } from 'axios';

// La URL base usualmente viene de variables de entorno, default a '/api/v1'
// pero en tu app React asumo que vite o el proxy ya direcciona '/api/v1'.
// Por si acaso, configuramos para que tome la default de tu server Localhost:8080 si lo necesitas
const baseURL = import.meta.env.VITE_API_URL || '';

export const api: AxiosInstance = axios.create({
  baseURL,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const token = localStorage.getItem('token');
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

api.interceptors.response.use(
  (response) => {
    return response;
  },
  (error) => {
    // Si la API responde con 401 Unauthorized, usualmente quieres cerrar sesión
    // o limpiar el token.
    if (error.response && error.response.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      // window.location.href = '/login'; // Opcional, forzar redirección al login
    }
    return Promise.reject(error);
  }
);

