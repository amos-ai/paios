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

/** Long enough for anything but a briefing, short enough that nobody waits for a backend that hangs. */
const TIMEOUT = 30_000

export async function request<T>(path: string, method = 'GET', body?: unknown, timeout = TIMEOUT): Promise<T> {
  try {
    const response = await fetch(path, {
      method,
      headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(timeout),
    })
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
    return (await response.json()) as T
  } catch (e) {
    if (e instanceof ApiError) throw e
    if ((e as Error).name !== 'TimeoutError') throw new ApiError(0, 'Could not reach the server')
    throw new ApiError(
      0,
      // The server may still finish what it was asked to change.
      `The server took too long to answer${method === 'GET' ? '' : '. The change may still have been made'}`,
    )
  }
}
