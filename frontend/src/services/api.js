import axios from 'axios'

// VITE_API_BASE_URL comes from frontend/.env
// Locally: http://localhost:7071
// In production: your Azure Functions URL
const base = import.meta.env.VITE_API_BASE_URL

export const getProfile = () =>
  axios.get(`${base}/api/get_profile`)

export const saveProfile = (profile) =>
  axios.post(`${base}/api/save_profile`, profile)

export const generateDraft = (payload) =>
  axios.post(`${base}/api/generate_draft`, payload)

export const publishPost = (payload) =>
  axios.post(`${base}/api/publish_post`, payload)
