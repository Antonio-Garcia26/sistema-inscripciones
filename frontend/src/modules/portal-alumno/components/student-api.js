import { apiRequest } from '../../../api/client.js'

export async function requestStudentData(path) {
  const controller = new AbortController()
  const timeout = window.setTimeout(() => controller.abort(), 8000)

  try {
    return await apiRequest(path, { signal: controller.signal })
  } finally {
    window.clearTimeout(timeout)
  }
}
