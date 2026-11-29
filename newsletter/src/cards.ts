import { getJson } from './http.ts'
import { group, type Group } from './group.ts'
import { metadata, serverId, type Added, type Item } from './tautulli.ts'

export type Card = { title: string, year?: string, label?: string, poster?: string, link: string }
export type Hero = Card & { kind: 'Movie' | 'Series', backdrop: string }

type Art = { poster?: string, backdrop?: string, titledArt?: string }

export type Layout = 'spotlight' | 'showcase' | 'grid'
export type CollectionCard = Card & Art & { blurb?: string }

const plexLink = (server: string, ratingKey: string) =>
  `https://app.plex.tv/desktop/#!/server/${server}/details?key=${encodeURIComponent(`/library/metadata/${ratingKey}`)}`

const tmdb = <T>(path: string) =>
  getJson<T>(`https://api.themoviedb.org/3/${path}`, 'TMDB', { Authorization: `Bearer ${process.env.TMDB_TOKEN}`, Accept: 'application/json' })

const wideImage = (path: string) => `https://image.tmdb.org/t/p/w780${path}`

// The default backdrop is usually textless; the ones TMDB files under a language carry the title.
const titledBackdrop = async (path: string) => {
  const { backdrops = [] } = await tmdb<{ backdrops?: { file_path: string }[] }>(`${path}/images?include_image_language=en`)
  return backdrops[0] && wideImage(backdrops[0].file_path)
}

const tmdbArt = async (ratingKey: string, kind: 'movie' | 'tv', onTitledError?: (error: Error) => undefined): Promise<Art> => {
  // A title with no IDs still lists none; Tautulli answers a title it couldn't read with nothing at all.
  const { guids } = await metadata(ratingKey)
  if (!guids) throw new Error('Tautulli gave no metadata')
  const id = guids.find((guid) => guid.startsWith('tmdb://'))?.slice('tmdb://'.length)
  if (!id) return {}
  const { poster_path, backdrop_path } = await tmdb<{ poster_path?: string, backdrop_path?: string }>(`${kind}/${id}`)
  const titledArt = onTitledError ? await titledBackdrop(`${kind}/${id}`).catch(onTitledError) : undefined
  return {
    ...(titledArt && { titledArt }),
    ...(poster_path && { poster: `https://image.tmdb.org/t/p/w342${poster_path}` }),
    ...(backdrop_path && { backdrop: wideImage(backdrop_path) }),
  }
}

// One at a time, so a long week doesn't fire dozens of lookups at Tautulli at once and time out.
const toCards = async (groups: Group[], kind: 'movie' | 'tv', server: string) => {
  const result: (Card & Art)[] = []
  for (const { ratingKey, linkKey = ratingKey, ...rest } of groups) {
    const art = await tmdbArt(ratingKey, kind).catch(() => ({}))
    result.push({ ...rest, ...art, link: plexLink(server, linkKey) })
  }
  return result
}

export const cards = async (items: Added[]) => {
  const server = await serverId()
  const groups = group(items)
  const movies = await toCards(groups.movies, 'movie', server)
  const shows = await toCards(groups.shows, 'tv', server)
  const wide = [...movies.map((card) => ({ card, kind: 'Movie' as const })),
    ...shows.map((card) => ({ card, kind: 'Series' as const }))].filter(({ card }) => card.backdrop)
  // Any title with wide artwork can lead, so the hero varies from week to week.
  const pick = wide[Math.floor(Math.random() * wide.length)]
  if (!pick) return { hero: undefined, movies, shows }
  const list = pick.kind === 'Movie' ? movies : shows
  list.splice(list.indexOf(pick.card), 1)
  const hero: Hero = { ...pick.card, kind: pick.kind, backdrop: pick.card.backdrop! }
  return { hero, movies, shows }
}

const fallback = (card: CollectionCard, layout: Layout, first: boolean) => {
  if (layout === 'grid') {
    // Grid shows its first title wide and the rest as posters.
    if (first && card.backdrop) return undefined
    if (!card.poster) return 'no artwork'
    return first ? 'no wide artwork, shown as a tile' : undefined
  }
  if (!card.backdrop && !card.titledArt) return 'no artwork'
  return layout === 'spotlight' && !card.titledArt ? 'no titled artwork, using the plain one' : undefined
}

// A season's or episode's TMDB ID would find an unrelated show.
const KINDS: Record<string, 'movie' | 'tv'> = { movie: 'movie', show: 'tv' }

export const collectionCards = async (items: Item[], layout: Layout) => {
  const server = await serverId()
  const cards: CollectionCard[] = []
  const fallbacks: string[] = []
  const failures: string[] = []
  for (const { rating_key, media_type, title, year, summary } of items) {
    let failure: string | undefined
    // TMDB not knowing an ID won't change on a rerun, so it counts as missing artwork rather than a failure.
    const note = (error: Error) => {
      if (error.message !== 'TMDB answered 404') failure = error.message
      return undefined
    }
    const kind = KINDS[media_type]
    const art: Art = !kind ? {} :
      await tmdbArt(rating_key, kind, layout === 'spotlight' ? note : undefined).catch((error) => { note(error); return {} })
    const card = { title, year: year || undefined, blurb: summary || undefined, ...art, link: plexLink(server, rating_key) }
    const missing = fallback(card, layout, cards.length === 0)
    if (failure) failures.push(`${title}: artwork lookup failed (${failure})`)
    else if (missing) fallbacks.push(`${title}: ${missing}`)
    cards.push(card)
  }
  return { cards, fallbacks, failures }
}
