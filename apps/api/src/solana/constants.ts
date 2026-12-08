// Protocol constants, not configuration.
export const TOKEN_PROGRAM_IDS = [
  'TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA', // SPL Token
  'TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb', // Token-2022
] as const

export const WSOL_MINT = 'So11111111111111111111111111111111111111112'
// Seeker's token (Coingecko id "seeker"). A Seeker owner expects to see it, even when the balance is small.
export const SKR_MINT = 'SKRbvo6Gf7GondiT3BbTfuRDPqLWei4j2Qy2NPGZhW3'
// Tokens that the dust and liquidity rules never drop.
export const ALWAYS_SHOWN_MINTS: ReadonlySet<string> = new Set([SKR_MINT])
export const LAMPORTS_PER_SOL = 1_000_000_000

// Angler knows the native coin by its ticker; Coingecko calls the wrapped token by the same mint.
export const NATIVE_COIN_SYMBOLS: Readonly<Record<string, string>> = { [WSOL_MINT]: 'SOL' }
