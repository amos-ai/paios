import { afterEach, expect, test, vi } from 'vitest'
import { request } from './client.ts'

afterEach(() => vi.unstubAllGlobals())

/** A backend that accepts the connection and never answers. */
function hang() {
  vi.stubGlobal(
    'fetch',
    vi.fn((_: string, { signal }: RequestInit) =>
      new Promise((_, reject) => signal!.addEventListener('abort', () => reject(signal!.reason))),
    ),
  )
}

test('gives up on a server that does not answer', async () => {
  hang()

  await expect(request('/api/tasks', 'GET', undefined, 10)).rejects.toMatchObject({
    status: 0,
    message: 'The server took too long to answer',
  })
})

test('says that a change may still have been made', async () => {
  hang()

  await expect(request('/api/tasks', 'POST', {}, 10)).rejects.toThrow('The change may still have been made')
})

test('an answer that is cut off is an error too', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => new Response('{"half":')))

  await expect(request('/api/tasks')).rejects.toMatchObject({ status: 0, message: 'Could not reach the server' })
})
