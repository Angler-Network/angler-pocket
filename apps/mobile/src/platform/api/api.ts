import { config } from '@/config'

import { createApiClient } from './api-client'

export const apiClient = createApiClient({ baseUrl: config.apiUrl, timeoutMs: config.apiTimeoutMs })
