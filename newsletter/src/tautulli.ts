import { getJson } from './http.ts'

export type Added = {
  rating_key: string
  section_id: string
  parent_rating_key?: string
  grandparent_rating_key?: string
  media_type: 'movie' | 'show' | 'season' | 'episode'
  title: string
  parent_title?: string
  grandparent_title?: string
  year?: string
  media_index?: string
  added_at: string
}

const call = async <T>(cmd: string, params: Record<string, string> = {}): Promise<T> => {
  const query = new URLSearchParams({ apikey: process.env.TAUTULLI_KEY ?? '', cmd, ...params })
  const body = await getJson<{ response: { data: T } }>(`https://plex.toddseller.dev/api/v2?${query}`, cmd)
  return body.response.data
}

const LIBRARIES = ['1', '2']

// Unfiltered, Tautulli collapses a whole season or show into one item; with section_id it lists every episode.
// Its start offset skips around on the unfiltered list, so ask for a longer list until it reaches past the cutoff.
export const recentlyAdded = async (cutoff: number) => {
  for (let count = 100; ; count *= 2) {
    const { recently_added: list } = await call<{ recently_added: Added[] }>('get_recently_added', { count: String(count) })
    const end = list.findIndex((item) => Number(item.added_at) < cutoff)
    if (end >= 0 || list.length < count) {
      return list.slice(0, end >= 0 ? end : undefined).filter((item) => LIBRARIES.includes(item.section_id))
    }
  }
}

export const metadata = (ratingKey: string) => call<{ guids?: string[] }>('get_metadata', { rating_key: ratingKey })

// Every Plex link needs this, so a missing one fails the run rather than sending dead links.
export const serverId = async () => {
  const { machine_identifier } = await call<{ machine_identifier?: string }>('get_server_identity')
  if (!machine_identifier) throw new Error('Tautulli gave no server identity')
  return machine_identifier
}

export type Item = { rating_key: string, media_type: string, title: string, year: string, summary: string }

// A Plex collection belongs to one library, so a movie and a TV collection can share a name.
export const collection = async (name: string) => {
  const tables = await Promise.all(LIBRARIES.map((section_id) =>
    call<{ data: { ratingKey: string, title: string, summary: string }[] }>('get_collections_table', { section_id, length: '500' })))
  const all = tables.flatMap((table) => table.data)
  const found = all.filter((row) => row.title.toLowerCase() === name.toLowerCase())
  if (found.length === 0) {
    throw new Error(`No collection called "${name}". Collections: ${[...new Set(all.map((row) => row.title))].sort().join(', ')}`)
  }

  const items: Item[] = []
  for (const { ratingKey } of found) {
    const { children_list = [] } = await call<{ children_list?: Item[] }>('get_children_metadata', { rating_key: ratingKey, media_type: 'collection' })
    // Tautulli also lists nothing when it can't read a collection, so one empty half must not pass unnoticed.
    if (children_list.length === 0) throw new Error(`"${found[0].title}" has no titles`)
    items.push(...children_list)
  }
  return { title: found[0].title, summary: found.find((row) => row.summary)?.summary ?? '', items }
}
