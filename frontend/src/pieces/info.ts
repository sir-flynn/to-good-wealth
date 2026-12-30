import type { PieceId } from '../net/protocol'

export type PieceGroup = 'road' | 'water' | 'air' | 'keepsake'
export type PieceMotion = 'drive' | 'glide' | 'fly' | 'hop'
export interface PieceInfo { name: string; group: PieceGroup; motion: PieceMotion }

export const pieceInfo: Record<PieceId, PieceInfo> = {
  roadster: { name: 'Roadster', group: 'road', motion: 'drive' },
  camper: { name: 'Camper van', group: 'road', motion: 'drive' },
  scooter: { name: 'Scooter', group: 'road', motion: 'drive' },
  'vintage-racer': { name: 'Vintage racer', group: 'road', motion: 'drive' },
  'golf-buggy': { name: 'Golf buggy', group: 'road', motion: 'drive' },
  'austere-merton': { name: 'Austere Merton', group: 'road', motion: 'drive' },
  ferocci: { name: 'Ferocci', group: 'road', motion: 'drive' },
  voltaire: { name: 'Voltaire', group: 'road', motion: 'fly' }, // electric, and takes to the air
  yacht: { name: 'Yacht', group: 'water', motion: 'glide' },
  'sailing-boat': { name: 'Sailing boat', group: 'water', motion: 'glide' },
  speedboat: { name: 'Speedboat', group: 'water', motion: 'glide' },
  seaplane: { name: 'Seaplane', group: 'water', motion: 'fly' },
  'swan-pedalo': { name: 'Swan pedalo', group: 'water', motion: 'glide' },
  windhover: { name: 'Windhover', group: 'water', motion: 'glide' }, // a racing yacht on foils
  jet: { name: 'Private jet', group: 'air', motion: 'fly' },
  helicopter: { name: 'Helicopter', group: 'air', motion: 'fly' },
  balloon: { name: 'Hot-air balloon', group: 'air', motion: 'fly' },
  'paper-plane': { name: 'Paper plane', group: 'air', motion: 'fly' },
  greyhound: { name: 'Greyhound', group: 'keepsake', motion: 'hop' },
  horse: { name: 'Horse', group: 'keepsake', motion: 'hop' },
  flamingo: { name: 'Flamingo', group: 'keepsake', motion: 'hop' },
  suitcase: { name: 'Suitcase', group: 'keepsake', motion: 'hop' },
  'top-hat': { name: 'Top hat', group: 'keepsake', motion: 'hop' },
  piano: { name: 'Grand piano', group: 'keepsake', motion: 'hop' },
}
