const isLocal = ['localhost', '127.0.0.1'].includes(location.hostname);

export const API_BASE_URL = isLocal
  ? 'http://localhost:3000/api'
  : 'https://routewise-backend-esdi.onrender.com/api';

export const MAP_TILE_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
