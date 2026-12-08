import { describe, expect, it } from 'vitest'

import { apiUrlSchema } from './api-url'

describe('apiUrlSchema', () => {
  it.each(['http://10.0.2.2:8787', 'http://localhost:8787', 'http://192.168.1.20:8787', 'https://api.example.com'])(
    'accepts %s, the API of an emulator, a LAN or a deploy',
    (url) => {
      expect(apiUrlSchema.safeParse(url).success).toBe(true)
    },
  )

  it.each(['javascript:alert(1)', 'ftp://example.com', 'api.example.com'])('refuses %s', (url) => {
    expect(apiUrlSchema.safeParse(url).success).toBe(false)
  })
})
