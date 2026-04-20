import { api } from './api';

export const authService = {
  login: async (email: string, password: string) => {
    return api.post('/api/v1/auth/login', { email, password });
  },
  authenticateWithGoogle: async (idToken: string, acceptedTerms: boolean = true) => {
    return api.post('/api/v1/auth/authenticate-with-google', { idToken, acceptedTerms });
  },
  register: async (data: any) => {
    return api.post('/api/v1/users/register', data);
  },
  registerWithGoogle: async (idToken: string, acceptedTerms: boolean = true) => {
    return api.post('/api/v1/users/register-with-google', { idToken, acceptedTerms });
  },
  forgotPassword: async (email: string) => {
    return api.post('/api/v1/users/forgot-password', { email });
  },
  resetPassword: async (token: string, newPassword: string) => {
    return api.post('/api/v1/users/reset-password', { token, newPassword });
  },
  verifyEmail: async (token: string) => {
    return api.get(`/api/v1/users/verify`, { params: { token } });
  },
  resendVerification: async (email: string) => {
    return api.post('/api/v1/users/resend-verification', { email });
  }
};

