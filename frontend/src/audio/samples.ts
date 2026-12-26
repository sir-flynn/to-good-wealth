import { fileUrl } from './manifest'

/** Fetches and decodes on first use. A file that fails is remembered as silence. */
export async function decode(context: AudioContext, file: string): Promise<AudioBuffer | null> {
  try {
    const response = await fetch(fileUrl(file))
    return response.ok ? await context.decodeAudioData(await response.arrayBuffer()) : null
  } catch {
    return null
  }
}

/** Keeps the short effects in memory once heard. */
export class Samples {
  private readonly cache = new Map<string, Promise<AudioBuffer | null>>()

  constructor(private readonly context: AudioContext) {}

  get(file: string): Promise<AudioBuffer | null> {
    let sample = this.cache.get(file)
    if (!sample) this.cache.set(file, (sample = decode(this.context, file)))
    return sample
  }
}
