import type { Exchange } from './sessions'

/** Every tokenized stock that Coingecko lists is a US listing, so a ticker with a token is on this exchange. */
export const TOKENIZED_STOCK_EXCHANGE: Exchange = 'XNYS'
