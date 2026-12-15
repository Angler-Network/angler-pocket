import { z } from 'zod'

import { slice } from './slice'

/** The scan of the recent news for the link that a user shares (`/news/first-publication`). */
export const firstPublication = slice(
  {
    FIRST_PUBLICATION_WINDOW_HOURS: z.coerce.number().int().positive().default(48),
    FIRST_PUBLICATION_MAX_PAGES: z.coerce.number().int().positive().default(250),
    FIRST_PUBLICATION_REFRESH_SECONDS: z.coerce.number().int().positive().default(60),
    FIRST_PUBLICATION_OVERLAP_MINUTES: z.coerce.number().int().positive().default(30),
  },
  (e) => ({
    firstPublication: {
      /** The news of this many hours is read; a link that is in no story of this news has no match. */
      windowHours: e.FIRST_PUBLICATION_WINDOW_HOURS,
      /** The most pages of 200 items that one read of the window may take. */
      maxPages: e.FIRST_PUBLICATION_MAX_PAGES,
      /** The scan is read again after this long, from where the last one ended. */
      refreshSeconds: e.FIRST_PUBLICATION_REFRESH_SECONDS,
      /** A read starts this long before the end of the last one, as Angler lists an item under the time of its source. */
      overlapMinutes: e.FIRST_PUBLICATION_OVERLAP_MINUTES,
    },
  }),
)
