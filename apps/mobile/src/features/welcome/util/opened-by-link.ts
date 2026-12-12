/**
 * Whether the app was opened to go somewhere: by a link of its own scheme (a widget row, a shared link) or by a tap on a
 * notification. Such a start skips the welcome screen, which would otherwise hide the route the link names. The link of the
 * development launcher has another scheme and is not one.
 */
export function openedByLink(url: string | null, appScheme: string, notificationTapped: boolean): boolean {
  return notificationTapped || (url !== null && url.startsWith(appScheme))
}
