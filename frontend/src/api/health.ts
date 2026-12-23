export async function isBackendUp(): Promise<boolean> {
  try {
    const response = await fetch('/actuator/health', { signal: AbortSignal.timeout(10_000) })
    if (!response.ok) return false
    const body: { status: string } = await response.json()
    return body.status === 'UP'
  } catch {
    return false
  }
}
