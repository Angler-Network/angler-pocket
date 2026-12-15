import { firstPublicationSchema } from '@angler-pocket/shared'
import { describe, expect, it, vi } from 'vitest'

import { createApp } from '../../app'
import { testConfig } from '../../../test-support/helpers'
import { firstPublicationRoutes } from './first-publication'

const link = 'https://www.cnbc.com/2026/12/14/india-indigo-flights-cancelled-microsoft-outage.html?utm_source=share#top'
const scope = { hours: 48, language: 'en' }

describe('GET /news/first-publication', () => {
  it('looks the normalized link up and answers with the schema', async () => {
    const answer = vi.fn(() => Promise.resolve({ status: 'none' as const, scope }))
    const response = await firstPublicationRoutes(answer).request(
      `/news/first-publication?url=${encodeURIComponent(link)}`,
    )
    expect(response.status).toBe(200)
    expect(firstPublicationSchema.parse(await response.json())).toEqual({ status: 'none', scope })
    expect(answer).toHaveBeenCalledWith('cnbc.com/2026/12/14/india-indigo-flights-cancelled-microsoft-outage.html')
  })

  it('refuses a missing url, text that is not an http link, and a link that is too long', async () => {
    const routes = firstPublicationRoutes(() => Promise.reject(new Error('not asked')))
    for (const query of [
      '',
      '?url=',
      '?url=hello',
      `?url=${encodeURIComponent('ftp://example.com/a')}`,
      `?url=https://a.co/${'a'.repeat(3000)}`,
    ]) {
      const response = await routes.request(`/news/first-publication${query}`)
      expect(response.status).toBe(400)
      expect(await response.json()).toEqual({ error: 'invalid_query' })
    }
  })

  it('is unavailable in demo mode, without a read', async () => {
    const response = await createApp(testConfig).request(`/news/first-publication?url=${encodeURIComponent(link)}`)
    expect(response.status).toBe(200)
    expect(firstPublicationSchema.parse(await response.json())).toEqual({ status: 'unavailable' })
  })
})
