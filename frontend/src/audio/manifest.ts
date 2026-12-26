export type CueType = 'music' | 'ambience' | 'sfx'
export interface CueFiles { type: CueType; name: string; files: string[] }
export type Manifest = Readonly<Record<string, CueFiles>>

const BASE = `${import.meta.env.BASE_URL}audio/`

/** What scripts/sync_audio.sh found. No manifest, or a dev server's HTML in its place, simply means no sound. */
export async function loadManifest(): Promise<Manifest> {
  try {
    const response = await fetch(`${BASE}manifest.json`)
    return response.ok ? ((await response.json()) as Manifest) : {}
  } catch {
    return {}
  }
}

export const fileUrl = (file: string) => BASE + file
