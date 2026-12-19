import { setupServer } from 'msw/node'
import { http, HttpResponse } from 'msw'
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest'
import { api, API_URL, ApiError } from './api'

const server = setupServer()

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
afterEach(() => server.resetHandlers())
afterAll(() => server.close())

describe('api client', () => {
  it('requests paginated messages with limit and cursor query params', async () => {
    let seenUrl = ''
    server.use(
      http.get(`${API_URL}/chat/g1`, ({ request }) => {
        seenUrl = request.url
        return HttpResponse.json({
          items: [
            {
              id: 'm1',
              sender_type: 'user',
              agent_id: null,
              content: 'hi',
              created_at: '2026-01-01T00:00:00Z',
            },
          ],
          next_cursor: 'm1',
        })
      })
    )

    const page = await api.listMessages('g1', { limit: 25, before: 'cursor-1' })
    expect(seenUrl).toContain('limit=25')
    expect(seenUrl).toContain('before=cursor-1')
    expect(page.items).toHaveLength(1)
    expect(page.next_cursor).toBe('m1')
  })

  it('omits query string when no options are given', async () => {
    let seenUrl = ''
    server.use(
      http.get(`${API_URL}/chat/g2`, ({ request }) => {
        seenUrl = request.url
        return HttpResponse.json({ items: [], next_cursor: null })
      })
    )
    const page = await api.listMessages('g2')
    expect(seenUrl).toBe(`${API_URL}/chat/g2`)
    expect(page).toEqual({ items: [], next_cursor: null })
  })

  it('throws ApiError with backend message and code', async () => {
    server.use(
      http.post(`${API_URL}/providers`, () =>
        HttpResponse.json(
          { message: 'Provider name already exists', code: 'provider_exists' },
          { status: 409 }
        )
      )
    )

    const err = await api
      .createProvider({ name: 'x', provider_key: 'openai', api_key: 'k' })
      .catch((e: unknown) => e)

    expect(err).toBeInstanceOf(ApiError)
    expect(err).toMatchObject({
      status: 409,
      code: 'provider_exists',
      message: 'Provider name already exists',
    })
  })
})
