'use client'

import { ChevronDown, Minus, Move, PencilLine, Plus, Type, type LucideIcon } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import { ScrollArea } from '@/components/ui/scroll-area'
import type { Change, ChangeKind, LogEntry } from '@/lib/changelog'
import { townById } from '@/lib/towns'
import type { TownId } from '@/lib/types'

interface Props {
  /** null while loading; 'error' if it couldn't load. */
  log: LogEntry[] | null | 'error'
  town: TownId | null
  /** Ids on the map now: those changes can be clicked to fly there (removed pins can't). */
  known: ReadonlySet<string>
  onPick: (id: string) => void
}

const KINDS: { kind: ChangeKind; label: string; icon: LucideIcon }[] = [
  { kind: 'added', label: 'Added', icon: Plus },
  { kind: 'removed', label: 'Removed', icon: Minus },
  { kind: 'moved', label: 'Moved', icon: Move },
  { kind: 'renamed', label: 'Renamed', icon: Type },
  { kind: 'edited', label: 'Description edited', icon: PencilLine },
]

const date = (iso: string) => new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })

/** Reports: what changed in the Google My Maps layers at each data build, newest first. My Maps keeps no edit history,
    so each entry is the difference between two builds (`npm run data`). The city picked on the map filters it. */
export function ChangeLog({ log, town, known, onPick }: Props) {
  if (log === null) return <p className="p-2 text-sm text-muted-foreground">Loading changes…</p>
  if (log === 'error') return <p className="p-2 text-sm text-muted-foreground">Couldn&apos;t load the change log. Reload the page to try again.</p>
  const entries = log
    .map((e, i) => ({ ...e, first: i === 0, changes: e.changes.filter((c) => !town || c.town === town) }))
    .filter((e) => e.first || e.changes.length)
    .reverse()
  return (
    <div className="flex h-full min-h-0 flex-col gap-3">
      {/* Same row as the list's count line, so the divider below lands where the list's does. */}
      <p className="flex min-h-7 items-center truncate text-xs text-muted-foreground">
        {log.length} snapshot{log.length === 1 ? '' : 's'}{town && ` · ${townById(town).name}`} · last build {date(log[log.length - 1].at)}
      </p>
      <ScrollArea className="-mx-4 min-h-0 flex-1 border-t border-sidebar-border [&>[data-slot=scroll-area-viewport]]:overscroll-contain">
        <ol aria-label="Map changes" className="flex flex-col gap-1 px-4 pt-2 pb-4">
          {entries.map((e) => <Entry key={e.at} entry={e} current={e.at === log[log.length - 1].at} known={known} onPick={onPick} />)}
        </ol>
      </ScrollArea>
    </div>
  )
}

function Entry({ entry, current, known, onPick }: { entry: LogEntry & { first: boolean }; current: boolean; known: ReadonlySet<string>; onPick: (id: string) => void }) {
  const groups = KINDS.map((k) => ({ ...k, items: entry.changes.filter((c) => c.kind === k.kind) })).filter((g) => g.items.length)
  return (
    <li className="animate-in fade-in duration-300">
      <Collapsible disabled={entry.first}>
        <CollapsibleTrigger
          className="group flex w-full flex-col gap-1.5 rounded-lg px-3 py-2 text-left transition-colors duration-150 enabled:hover:bg-foreground/[.04] data-[panel-open]:bg-foreground/[.04]">
          <span className="flex w-full items-baseline justify-between gap-3">
            <span className="flex items-center gap-2">
              <span className="text-sm font-medium">{date(entry.at)}</span>
              {/* The build the map shows now. */}
              {current && <Badge variant="outline" className="h-[18px] px-1.5 text-[11px]">Current</Badge>}
            </span>
            <span className="flex items-center gap-1 text-xs text-muted-foreground tabular-nums">
              {entry.total.toLocaleString('en-US')} pins
              {!entry.first && <ChevronDown className="size-3.5 transition-transform duration-200 group-data-[panel-open]:rotate-180" aria-hidden />}
            </span>
          </span>
          {entry.first
            ? <span className="text-xs text-muted-foreground">First snapshot of the map</span>
            : (
              <span className="flex flex-wrap gap-1">
                {groups.map((g) => <Badge key={g.kind} variant="secondary" className="font-normal"><g.icon />{g.items.length} {g.kind}</Badge>)}
              </span>
            )}
        </CollapsibleTrigger>
        <CollapsibleContent
          className="h-[var(--collapsible-panel-height)] overflow-hidden transition-[height] duration-200 ease-out data-[ending-style]:h-0 data-[starting-style]:h-0 motion-reduce:transition-none">
          <div className="flex flex-col gap-3 pt-2 pb-1">
            {groups.map((g) => (
              <section key={g.kind} aria-label={g.label}>
                <h3 className="flex items-center gap-1.5 px-3 pb-1 text-xs font-medium text-muted-foreground"><g.icon className="size-3" aria-hidden />{g.label} · {g.items.length}</h3>
                <ul>{g.items.map((c, i) => <ChangeRow key={`${c.id}-${i}`} c={c} live={known.has(c.id)} onPick={onPick} />)}</ul>
              </section>
            ))}
          </div>
        </CollapsibleContent>
      </Collapsible>
    </li>
  )
}

function ChangeRow({ c, live, onPick }: { c: Change; live: boolean; onPick: (id: string) => void }) {
  const detail = c.kind === 'renamed' ? `was “${c.from}”` : c.kind === 'moved' ? `${c.meters!.toLocaleString('en-US')} m` : null
  return (
    <li>
      <button type="button" disabled={!live} onClick={() => onPick(c.id)} title={live ? 'Show on the map' : 'No longer on the map'}
        className="flex w-full flex-col rounded-lg px-3 py-1.5 text-left transition-colors duration-150 enabled:hover:bg-foreground/[.04] disabled:opacity-60">
        <span className="flex w-full items-baseline justify-between gap-3">
          <span className="truncate text-sm">{c.name}</span>
          <span className="shrink-0 text-xs text-muted-foreground">{townById(c.town).name}</span>
        </span>
        {detail && <span className="truncate text-xs text-muted-foreground">{detail}</span>}
      </button>
    </li>
  )
}
