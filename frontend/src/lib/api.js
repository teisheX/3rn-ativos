const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001/api'

export function getToken() {
  return localStorage.getItem('3rn_token')
}

export function setToken(token) {
  localStorage.setItem('3rn_token', token)
}

export function clearToken() {
  localStorage.removeItem('3rn_token')
}

export async function apiRequest(path, options = {}) {
  const token = getToken()

  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
  })

  const data = await response.json().catch(() => null)

  if (!response.ok) {
    throw new Error(data?.error || 'Erro na requisição')
  }

  return data
}

export const api = {
  login: (email, senha) => apiRequest('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, senha }),
  }),
  me: () => apiRequest('/auth/me'),
  dashboard: () => apiRequest('/dashboard'),
  ativos: {
    list: (search = '') => apiRequest(`/ativos${search ? `?search=${encodeURIComponent(search)}` : ''}`),
    get: (id) => apiRequest(`/ativos/${id}`),
    create: (payload) => apiRequest('/ativos', { method: 'POST', body: JSON.stringify(payload) }),
    update: (id, payload) => apiRequest(`/ativos/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
    remove: (id) => apiRequest(`/ativos/${id}`, { method: 'DELETE' }),
  },
  usuarios: {
    list: () => apiRequest('/usuarios'),
    create: (payload) => apiRequest('/usuarios', { method: 'POST', body: JSON.stringify(payload) }),
    update: (id, payload) => apiRequest(`/usuarios/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
    remove: (id) => apiRequest(`/usuarios/${id}`, { method: 'DELETE' }),
  },
  termos: {
    list: () => apiRequest('/termos'),
    createZapSign: (payload) => apiRequest('/termos/zapsign', { method: 'POST', body: JSON.stringify(payload) }),
  },
  cadastros: {
    categorias: () => apiRequest('/cadastros/categorias'),
    marcas: () => apiRequest('/cadastros/marcas'),
    localizacoes: () => apiRequest('/cadastros/localizacoes'),
  },
  auditoria: () => apiRequest('/auditoria'),
}
