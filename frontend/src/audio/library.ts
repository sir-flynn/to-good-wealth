import { loadManifest, type Manifest } from './manifest'

/** Which files exist for each cue. Until it has loaded, and for any cue never recorded, the answer is none. */
export class Library {
  private manifest: Manifest = {}
  readonly ready = loadManifest().then((manifest) => {
    this.manifest = manifest
  })

  files(id: string): string[] {
    return this.manifest[id]?.files ?? []
  }

  name(id: string): string {
    return this.manifest[id]?.name ?? ''
  }
}
