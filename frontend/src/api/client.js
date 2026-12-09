const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8080/api";

export async function apiFetch(endpoint, options = {}) {
  const token = localStorage.getItem("token");
  const esFormData = typeof FormData !== "undefined" && options.body instanceof FormData;
  const headers = {
    ...(esFormData ? {} : { "Content-Type": "application/json" }),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers,
  });

  if (response.status === 401) {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    if (!window.location.pathname.startsWith("/login")) {
      window.location.assign("/login");
    }
  }

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(errorText || `Error HTTP ${response.status}`);
  }

  if (response.status === 204) {
    return null;
  }

  const contentType = response.headers.get("content-type");
  return contentType && contentType.includes("application/json")
    ? response.json()
    : response.text();
}

// Alias de compatibilidad para los módulos que usan la API original del portal.
export const apiRequest = apiFetch;
