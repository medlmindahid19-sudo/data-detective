import axios from 'axios'
const api = axios.create({ baseURL: import.meta.env.VITE_API_URL || 'http://localhost:8000/api' })
api.interceptors.request.use((c) => { const t = localStorage.getItem('token'); if (t) c.headers.Authorization = `Token ${t}`; return c })
api.interceptors.response.use((r) => r, (e) => { if (e.response?.status === 401) { localStorage.removeItem('token'); if (!location.pathname.match(/^\/(login|register)?$/)) location.href = '/login' } return Promise.reject(e) })
export const errMsg = (e) => e.response?.data?.detail || 'Une erreur est survenue. Vérifiez que le serveur est lancé.'
export async function downloadPdf(id) {
  const { data } = await api.get(`/reports/${id}/pdf/`, { responseType: 'blob' })
  const a = document.createElement('a'); a.href = URL.createObjectURL(data); a.download = `rapport_${id}.pdf`; a.click()
}
export default api
