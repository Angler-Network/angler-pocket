import { newsFeedSchema } from '@angler-pocket/shared'
import { describe, expect, it } from 'vitest'

import { createApp } from '../app'
import { testConfig } from '../testing'

const app = createApp(testConfig)

describe('news routes in demo mode', () => {
  it('serves fixture items on GET /news', async () => {
    const response = await app.request('/news?symbols=sol,JUP&limit=3')
    expect(response.status).toBe(200)
    const feed = newsFeedSchema.parse(await response.json())
    expect(feed.items).toHaveLength(3)
  })

  it('rejects a missing or malformed symbols list', async () => {
    expect((await app.request('/news')).status).toBe(400)
    expect((await app.request('/news?symbols=SOL,%20,x$')).status).toBe(400)
    expect((await app.request('/news?symbols=SOL&limit=500')).status).toBe(400)
  })

  it('answers 400 for a bad mint and 404 for a mint that the token directory does not know', async () => {
    expect((await app.request('/tokens/not-a-mint/news')).status).toBe(400)
    expect((await app.request('/tokens/11111111111111111111111111111111/news')).status).toBe(404)
  })
})
