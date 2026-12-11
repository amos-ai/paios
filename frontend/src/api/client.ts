/** A failed request. fieldErrors holds the backend's validation messages by field name. */
export class ApiError extends Error {
  readonly status: number
  readonly fieldErrors: Record<string, string>

  constructor(status: number, message: string, fieldErrors: Record<string, string> = {}) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.fieldErrors = fieldErrors
  }
}

/** The part of the backend's ProblemDetail (RFC 9457) that the UI uses. */
interface Problem {
  detail?: string
  errors?: Record<string, string>
}

export async function request<T>(path: string, method = 'GET', body?: unknown): Promise<T> {
  let response: Response
  try {
    response = await fetch(path, {
      method,
      headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch {
    throw new ApiError(0, 'Could not reach the server')
  }
  if (!response.ok) {
    // The body is not JSON when the failure comes from the proxy, e.g. the backend is down.
    const problem: Problem = await response.json().catch(() => ({}))
    throw new ApiError(
      response.status,
      problem.detail ?? `The request failed (${response.status})`,
      problem.errors,
    )
  }
  // 204 No Content, as after a delete, has no body to parse.
  if (response.status === 204) return undefined as T
  return response.json() as Promise<T>
}
