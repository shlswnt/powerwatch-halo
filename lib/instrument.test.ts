import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { INSTRUMENT_IDS } from './instrument'

it('every planned site is a transformer in the built data', () => {
  const ids = new Set((JSON.parse(readFileSync('public/data/transformers.json', 'utf8')) as { id: string }[]).map((t) => t.id))
  expect([...INSTRUMENT_IDS].filter((id) => !ids.has(id))).toEqual([])
})
