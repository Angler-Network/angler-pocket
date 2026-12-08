import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

// react-native-android-widget calls the components as plain functions, outside a render. Compiled by the React Compiler
// they call useMemoCache there and throw, and the widget stays blank (issue 116).
describe('widget components', () => {
  const files = readdirSync(__dirname).filter((name) => name.endsWith('.tsx'))

  it('finds the widget components', () => {
    expect(files.length).toBeGreaterThan(0)
  })

  it.each(files)('%s opts out of the React Compiler', (name) => {
    const source = readFileSync(join(__dirname, name), 'utf8')
    const code = source.replace(/^(\s*\/\/.*\n)+/, '')
    expect(code).toMatch(/^'use no memo'/)
  })
})
