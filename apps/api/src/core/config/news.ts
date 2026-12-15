import { z } from 'zod'

import { MS_PER_DAY } from '../time'
import { csv, importanceScore, slice } from './slice'

const MAX_NEWS_AGE_DAYS = 3650

export const news = slice(
  {
    NEWS_MAX_MINTS: z.coerce.number().int().positive().default(20),
    NEWS_MIN_ENTITY_CONFIDENCE: z.coerce.number().min(0).max(1).default(0.95),
    NEWS_LANGUAGES: z
      .string()
      .default('en')
      .transform((value) => csv(value).map((language) => language.toLowerCase()))
      .pipe(z.array(z.string()).min(1)),
    NEWS_MAX_AGE_DAYS: z.coerce.number().positive().max(MAX_NEWS_AGE_DAYS).default(30),
    NEWS_MAX_COIN_TAGS: z.coerce.number().int().positive().default(5),
    NEWS_MAX_EQUITY_TAGS: z.coerce.number().int().positive().default(3),
    ALERTS_MIN_IMPORTANCE: importanceScore.default(35),
  },
  (e) => ({
    news: {
      maxMints: e.NEWS_MAX_MINTS,
      /** An item is kept for a coin or a ticker only when Angler is at least this sure that the item is about it. */
      minEntityConfidence: e.NEWS_MIN_ENTITY_CONFIDENCE,
      /** ISO 639-1 codes of the languages of the news that is shown; an item in another language is left out unless it has an English title. */
      languages: e.NEWS_LANGUAGES,
      /** The news of a token goes back this far; an older story is no news about it now. */
      maxAgeMs: e.NEWS_MAX_AGE_DAYS * MS_PER_DAY,
      /** An item that Angler tags with more coins than this is a roundup or a promotion: it is kept for none of them. */
      maxCoinTags: e.NEWS_MAX_COIN_TAGS,
      /** The same for the equities (companies with a ticker) that an item is tagged with. */
      maxEquityTags: e.NEWS_MAX_EQUITY_TAGS,
    },
    alerts: { minImportance: e.ALERTS_MIN_IMPORTANCE },
  }),
)
