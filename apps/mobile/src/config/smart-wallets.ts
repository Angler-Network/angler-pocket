export const smartWallets = {
  // One list of followed wallets per signed-in address: the key is this prefix and the address.
  followKeyPrefix: 'angler-pocket.smart-wallets-followed.',
  // Where the poll keeps what it has told the user: the last read per wallet and the buys and news it notified.
  activityStorageKey: 'angler-pocket.smart-wallets-activity',
  // The list is a track record of past news: a minute of staleness changes nothing.
  staleMs: 60 * 1000,
  // News can come out up to an hour after a buy, so a poll asks back this far; the remembered keys stop repeats.
  lookbackMinutes: 90,
  rememberedKeys: 200,
  // More new buys than this in one poll become one summary notification.
  maxPerPoll: 3,
} as const
