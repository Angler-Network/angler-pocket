/**
 * The app icon as the app sends it in its identity: relative to the identity URI, with no leading slash. A wallet joins the
 * two with `Uri.withAppendedPath`, which puts a slash between them: "/app-icon.png" would give "https://host//app-icon.png".
 */
export const APP_ICON_FILE = 'app-icon.png'

/** Where the backend serves the app icon, relative to its origin. The wallet sheet draws it next to the app name. */
export const APP_ICON_PATH = `/${APP_ICON_FILE}`

/** Where Android wallets look for the Digital Asset Links that tie the app to the origin of its identity. */
export const ASSET_LINKS_PATH = '/.well-known/assetlinks.json'
