/**
 * The nearest sound the game has, for cues in audio/spec.json that have no files yet. A cue's own files take over as soon as
 * scripts/sync_audio.sh has listed them, and then its line here can go.
 */
export const STAND_INS: Readonly<Record<string, string>> = {
  'sting-honour': 'sting-dream',
  'sting-honour-lost': 'sting-setback',
  'honour-letter': 'passport-page',
  'honour-draw': 'visit-restaurant', // a silver cloche, for the ring of it
  'honour-touch': 'ui-cancel',
  'honour-applause': 'win-applause',
}
