// Guards the stylesheet: a merge once dropped a closing brace and silently disabled
// every style after it. Lives outside src/ so it can read the file directly.
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const css = readFileSync(new URL('../src/index.css', import.meta.url), 'utf8')

describe('stylesheet', () => {
  it('has a closing brace for every opening brace', () => {
    let depth = 0
    for (const ch of css) {
      if (ch === '{') depth++
      if (ch === '}') depth--
      expect(depth).toBeGreaterThanOrEqual(0)
    }
    expect(depth).toBe(0)
  })
  it.each(['.tabs {', '.habit {', '.sheet {', '.who-picker {', '.actions.has-swap {', '.reorder-link {'])(
    'still styles %s',
    (selector) => expect(css).toContain(selector),
  )
})
