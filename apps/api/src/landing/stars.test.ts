import { describe, expect, it } from 'vitest'

import { testConfig } from '../../test-support/helpers'
import { renderPage } from './page'
import { createGithubStars, formatStars } from './stars'

const TEMPLATE = '<a aria-label="{{starsLabel}}">GitHub{{stars}}</a>'
const json = (body: unknown) => () => Promise.resolve(new Response(JSON.stringify(body), { status: 200 }))
const down = () => Promise.reject(new Error('offline'))

describe('the GitHub button of the landing', () => {
  it('writes the count like an open-source site: whole under a thousand, one decimal in k above', () => {
    expect(formatStars(0)).toBe('0')
    expect(formatStars(999)).toBe('999')
    expect(formatStars(1000)).toBe('1k')
    expect(formatStars(1234)).toBe('1.2k')
    expect(formatStars(12_345)).toBe('12.3k')
  })

  it('shows the count GitHub gives, and only "GitHub" while it is 0', async () => {
    const five = createGithubStars(testConfig, json({ stargazers_count: 5 }))
    const page = renderPage(TEMPLATE, testConfig.landing, null, undefined, await five())
    expect(page).toContain('<span class="gh-count">5</span>')
    expect(page).toContain('aria-label="Angler Pocket on GitHub, 5 stars"')
    const none = createGithubStars(testConfig, json({ stargazers_count: 0 }))
    const empty = renderPage(TEMPLATE, testConfig.landing, null, undefined, await none())
    expect(empty).not.toContain('gh-count')
    expect(empty).toContain('aria-label="Angler Pocket on GitHub"')
  })

  // A failed read must never pass for a repository with no stars.
  it('shows the button with no number when GitHub cannot be read', async () => {
    const stars = createGithubStars(testConfig, down)
    const count = await stars()
    expect(count).toBeNull()
    const page = renderPage(TEMPLATE, testConfig.landing, null, undefined, count)
    expect(page).toBe('<a aria-label="Angler Pocket on GitHub">GitHub</a>')
  })

  it('refuses an answer without a valid count instead of showing 0', async () => {
    expect(await createGithubStars(testConfig, json({ stargazers_count: 'many' }))()).toBeNull()
  })
})
