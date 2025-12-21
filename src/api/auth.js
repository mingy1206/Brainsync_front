import api from './axios';

export async function login(email, password) {
  const response = await api.post('/api/user/login', { email, password });
  const { accessToken, refreshToken } = response.data.data;
  localStorage.setItem('accessToken', accessToken);
  localStorage.setItem('refreshToken', refreshToken);
  return response.data;
}

export async function register(name, email, password) {
  return api.post('/api/user/register', { name, email, password });
}

export async function logout() {
  try {
    await api.post('/api/user/logout');
  } catch (error) {
    console.error("Logout API call failed, but clearing tokens anyway.", error);
  } finally {
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
  }
}

export async function me() {
  const response = await api.get('/api/user/me');
  return response.data.data;
}