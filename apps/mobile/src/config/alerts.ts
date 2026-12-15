export const alerts = {
  // Every tokenized stock is a US listing; the backend has the sessions of XNYS only, which Nasdaq shares. The Markets
  // header and the trade screen name it the same way.
  marketName: 'Wall Street',
  // Android WorkManager runs periodic work at most every 15 minutes.
  pollMinutes: 15,
  // A poll asks this far before its last check, so news that reached the backend late is still found; ids stop repeats.
  overlapMinutes: 30,
  rememberedIds: 100,
  // More new items than this in one poll become one summary notification.
  maxPerPoll: 3,
  // High importance, so an alert pops up as a banner. Android keeps the importance a channel was made with, so a new
  // importance needs a new id; the channel of the old id is deleted at start-up.
  channelId: 'news-alerts-high',
  retiredChannelId: 'news-alerts',
  channelName: 'News alerts',
  // The categories that give an After Hours alert its buttons: Buy only, or Buy and Sell for a stock the wallet holds.
  buyCategoryId: 'after-hours-buy',
  // The ongoing notification of an earnings night has its own channel, with no sound: it updates in place on every poll.
  earningsChannelId: 'earnings-night',
  earningsChannelName: 'Earnings night',
  earningsIdPrefix: 'earnings-',
  earningsStorageKey: 'angler-pocket.earnings-night',
  // A backend clock that differs from the phone by more than this is a recording (demo mode): the night is replayed from now.
  earningsRecordedAfterMs: 60 * 60 * 1000,
  tradeCategoryId: 'after-hours-trade',
  // What each alert read when it was made, for the "since your alert" card: how many alerts are kept, and how many new
  // stories the card lists.
  snapshotsStorageKey: 'angler-pocket.alert-snapshots',
  snapshotsKept: 30,
  sinceStoriesMax: 3,
  storageKey: 'angler-pocket.alerts',
  taskName: 'angler-pocket.alerts-poll',
} as const

// The rules a user sets per stock for its After Hours alerts: the choices on the stock screen, and where they are saved.
export const alertRules = {
  storageKey: 'angler-pocket.alert-rules',
  // Percent of move since the last close that an alert waits for.
  moveChoicesPct: [1, 2, 3, 5],
  // The least liquidity of the top pool, in USD, that an alert waits for.
  liquidityChoicesUsd: [100_000, 1_000_000, 5_000_000],
} as const
