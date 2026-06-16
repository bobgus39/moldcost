import axios from 'axios';

// Base URL relativa; Vite proxy redirige /api → localhost:3001 en desarrollo
const api = axios.create({
  baseURL: '/api',
  headers: { 'Content-Type': 'application/json' },
});

export default api;
