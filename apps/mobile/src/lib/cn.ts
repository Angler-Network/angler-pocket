import { type ClassNameValue, extendTailwindMerge } from 'tailwind-merge'

/**
 * Joins class names and drops the ones a later class overrides. The stock merge does not know the text sizes of
 * `global.css`, reads `text-metric-lg` as a text color and drops the `text-app-ink` that comes before it: the
 * text then has no color and renders black on the dark theme. Keep the names here in step with `@theme`.
 */
const merge = extendTailwindMerge({
  extend: {
    theme: {
      text: ['metric', 'metric-lg', 'title', 'row', 'body', 'label', 'caption'],
      radius: ['card', 'inset', 'control'],
    },
  },
})

export function cn(...inputs: ClassNameValue[]): string {
  return merge(inputs)
}
