import { z } from 'zod'

/**
 * The base URL of the API. A development build reaches the host at an IP address (the emulator at `10.0.2.2`), and
 * `z.httpUrl()` accepts only a domain name, so the scheme is checked and the host is left open.
 */
export const apiUrlSchema = z.url({ protocol: /^https?$/ })
