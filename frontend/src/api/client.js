const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '/api').replace(/\/+$/, '')

export async function apiRequest(path, options = {}) {
  const endpoint = `${API_BASE_URL}/${String(path).replace(/^\/+/, '')}`
  const headers = new Headers(options.headers)

  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }

  const response = await fetch(endpoint, { ...options, headers })
  if (!response.ok) {
    const detail = await response.text()
    throw new Error(`API request failed (${response.status}): ${detail || response.statusText}`)
  }

  if (response.status === 204) {
    return null
  }

  return response.json()
}

