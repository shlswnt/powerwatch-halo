import { describe, expect, it } from 'vitest'
import { diffSnapshots, type Pin } from './changelog'

const pin = (id: string, name: string, lat = 8.4, lon = -13.2, description = ''): Pin =>
  ({ id, name, layer: 'freetown', town: 'freetown', lat, lon, description })

describe('diffSnapshots', () => {
  it('no changes → nothing', () => expect(diffSnapshots([pin('a', 'A')], [pin('a', 'A')])).toEqual([]))
  it('added, removed, renamed, edited', () => {
    const changes = diffSnapshots([pin('a', 'A'), pin('b', 'B'), pin('c', 'C')], [pin('a', 'A2'), pin('b', 'B', 8.4, -13.2, 'new'), pin('d', 'D', 9, -12)])
    expect(changes.map((c) => [c.kind, c.name])).toEqual([['renamed', 'A2'], ['edited', 'B'], ['added', 'D'], ['removed', 'C']])
    expect(changes[0].from).toBe('A')
  })
  it('a same-name pin reappearing nearby is a move; far away is remove + add', () => {
    const moved = diffSnapshots([pin('a', 'A', 8.4, -13.2)], [pin('a2', 'A', 8.401, -13.2)])
    expect(moved).toEqual([{ kind: 'moved', id: 'a2', name: 'A', town: 'freetown', meters: 111 }])
    expect(diffSnapshots([pin('a', 'A', 8.4, -13.2)], [pin('a2', 'A', 8.5, -13.2)]).map((c) => c.kind)).toEqual(['added', 'removed'])
  })
})
