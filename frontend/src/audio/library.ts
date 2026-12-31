import { loadManifest, type Manifest } from './manifest'
import { STAND_INS } from './standIns'

/** Which files exist for each cue, or for what stands in for it. Until it has loaded, and for any other cue never recorded, the answer is none. */
export class Library {
  private manifest: Manifest = {}
  readonly ready = loadManifest().then((manifest) => {
    this.manifest = manifest
  })

  files(id: string): string[] {
    return (this.manifest[id] ?? this.manifest[STAND_INS[id]])?.files ?? []
  }

  name(id: string): string {
    return this.manifest[id]?.name ?? ''
  }
}
