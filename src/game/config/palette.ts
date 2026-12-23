import type { Colour } from '../logic/types'

export interface Tone { face: string; light: string; dark: string }

export const TONES: Record<Colour, Tone> = {
  red: { face: '#e5342f', light: '#ff8a7c', dark: '#8f1220' },
  blue: { face: '#2272ee', light: '#82bcff', dark: '#0f3a94' },
  yellow: { face: '#ffc814', light: '#fff09a', dark: '#a86a00' },
  green: { face: '#25a944', light: '#86e58f', dark: '#0c5c28' },
  purple: { face: '#8a41dc', light: '#cf9dff', dark: '#491a86' },
  orange: { face: '#ff7a12', light: '#ffc07d', dark: '#9c3d00' },
  pink: { face: '#ff6cb5', light: '#ffc6e2', dark: '#a92468' },
  teal: { face: '#14b8b4', light: '#91f1e6', dark: '#066263' },
}

export const hexNumber = (css: string): number => parseInt(css.slice(1), 16)
