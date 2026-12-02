import { haversine } from './geo'
import type { Layer, TownId } from './types'

/** The fields of a transformer a snapshot comparison looks at. */
export interface Pin {
  id: string
  name: string
  layer: Layer
  town: TownId
  lat: number
  lon: number
  description: string
}

export type ChangeKind = 'added' | 'removed' | 'moved' | 'renamed' | 'edited'

export interface Change {
  kind: ChangeKind
  /** The pin as it is after the change (as it was, for removed). */
  id: string
  name: string
  town: TownId
  /** renamed: the old name. */
  from?: string
  /** moved: how far, in metres. */
  meters?: number
}

/** One data build that changed something; the first entry is the first snapshot, with no changes. */
export interface LogEntry {
  at: string
  total: number
  changes: Change[]
}

/** A pin that vanished and one with the same name and layer that appeared within this distance are one pin moved. */
const MOVE_MAX_M = 1000

const ref = (p: Pin) => ({ id: p.id, name: p.name, town: p.town })

/** What changed between two snapshots of the map. Ids are coordinate hashes, so a moved pin has a new id. */
export function diffSnapshots(prev: Pin[], next: Pin[]): Change[] {
  const before = new Map(prev.map((p) => [p.id, p]))
  const after = new Set(next.map((p) => p.id))
  const changes: Change[] = []
  const added: Pin[] = []
  for (const p of next) {
    const old = before.get(p.id)
    if (!old) added.push(p)
    else {
      if (old.name !== p.name) changes.push({ kind: 'renamed', ...ref(p), from: old.name })
      if (old.description !== p.description) changes.push({ kind: 'edited', ...ref(p) })
    }
  }
  const removed = prev.filter((p) => !after.has(p.id))
  for (const p of added) {
    // ponytail: greedy nearest same-name pairing, fine for a few dozen changes per build.
    let best = -1
    let bestM = MOVE_MAX_M
    removed.forEach((r, i) => {
      if (r.name !== p.name || r.layer !== p.layer) return
      const m = haversine(r.lat, r.lon, p.lat, p.lon)
      if (m <= bestM) [best, bestM] = [i, m]
    })
    if (best < 0) changes.push({ kind: 'added', ...ref(p) })
    else {
      changes.push({ kind: 'moved', ...ref(p), meters: Math.round(bestM) })
      if (removed[best].description !== p.description) changes.push({ kind: 'edited', ...ref(p) })
      removed.splice(best, 1)
    }
  }
  for (const r of removed) changes.push({ kind: 'removed', ...ref(r) })
  return changes
}
