// Text shared into the app: how much of it is read and how many searches it may cost (see features/share).
export const shareTarget = {
  maxTextLength: 600,
  maxLookups: 8,
  minNameLength: 4,
  // A shared link is asked about once; a second open of the screen within this time uses the answer.
  storyStaleMs: 60 * 1000,
  // The search of the backend reads English news only; the related items of a story can be in other languages.
  languageCaption: 'English link search · related coverage may include other languages',
} as const
