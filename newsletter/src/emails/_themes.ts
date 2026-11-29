import type { Theme } from './_parts.tsx'
import { theme as christmas } from './christmas.tsx'
import { theme as regular } from './regular.tsx'

const dark: Theme = { page: '#141414', pageText: '#b3b3b3', surface: '#000000', text: '#ffffff', muted: '#b3b3b3', accent: '#e50914', playBar: '#333333' }

export const THEMES = { dark, regular, christmas }
