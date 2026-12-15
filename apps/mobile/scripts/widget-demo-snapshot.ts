// Prints the storage entries that make the two widgets draw the recorded demo data, for the preview images in
// assets/widget-preview (see docs/features/widget.md). Usage:
//   tsx scripts/widget-demo-snapshot.ts <api url> <wallet> <rows> <ticker,ticker,...>
// The API runs in demo mode. The entries are the saved snapshot and the followed tickers, built by the code the app uses.
import { afterHoursFeedSchema, boardSchema, healthSchema, portfolioSchema } from '@angler-pocket/shared'

import { composeSnapshot } from '../src/features/widget/util/widget-model'

async function main([apiUrl, wallet, rows, tickers]: readonly (string | undefined)[]) {
  if (apiUrl === undefined || wallet === undefined || rows === undefined || tickers === undefined) {
    throw new Error('usage: widget-demo-snapshot.ts <api url> <wallet> <rows> <ticker,ticker,...>')
  }

  async function read(path: string): Promise<unknown> {
    const response = await fetch(`${apiUrl}${path}`)
    if (!response.ok) throw new Error(`${path} answered ${response.status}`)
    return response.json()
  }

  const followed = tickers.split(',')
  const health = healthSchema.parse(await read('/health'))
  if (!health.demo) throw new Error('the API is not in demo mode: the previews must show the recorded data')

  const snapshot = composeSnapshot(null, {
    wallet,
    sample: false,
    now: new Date(),
    portfolio: portfolioSchema.parse(await read(`/portfolio/${wallet}`)),
    feed: afterHoursFeedSchema.parse(await read('/after-hours')),
    board: boardSchema.parse(await read('/after-hours/board')),
    followed,
    demo: health.demo,
    afterHoursRows: Number(rows),
    portfolioRows: Number(rows),
  })

  console.log(
    JSON.stringify({
      'angler-pocket.widget-snapshot': JSON.stringify(snapshot),
      'angler-pocket.following': JSON.stringify(followed),
    }),
  )
}

void main(process.argv.slice(2))
