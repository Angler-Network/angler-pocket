import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

import { z } from 'zod'

const PUBLIC_DIR = new URL('../../../public/', import.meta.url)

const FINGERPRINT = /^([0-9A-F]{2}:){31}[0-9A-F]{2}$/

const assetLinksSchema = z
  .array(
    z.object({
      relation: z.array(z.string()).min(1),
      target: z.object({
        namespace: z.literal('android_app'),
        package_name: z.string().min(1),
        sha256_cert_fingerprints: z.array(z.string().regex(FINGERPRINT)).min(1),
      }),
    }),
  )
  .min(1)

export function parseAssetLinks(raw: unknown) {
  return assetLinksSchema.parse(raw)
}

export type IdentityFiles = { assetLinks: string; icon: Uint8Array<ArrayBuffer> }

const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47]

/** A missing or malformed file stops the start, not a wallet that asks for it. */
export function loadIdentityFiles(dir: URL = PUBLIC_DIR): IdentityFiles {
  const assetLinks = readFileSync(fileURLToPath(new URL('assetlinks.json', dir)), 'utf8')
  parseAssetLinks(JSON.parse(assetLinks))
  const icon = new Uint8Array(readFileSync(fileURLToPath(new URL('app-icon.png', dir))))
  if (!PNG_SIGNATURE.every((byte, i) => icon[i] === byte)) throw new Error('app-icon.png is not a PNG file')
  return { assetLinks, icon }
}
