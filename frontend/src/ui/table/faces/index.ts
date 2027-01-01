import type { ThingName } from '../../logic/things'
import { bookFace } from './book'
import { dreamFace } from './dream'
import { keysFace } from './keys'
import { passportFace } from './passport'
import { plateFace } from './plate'
import type { Face } from './props'
import { sharesFace } from './shares'

export const FACES: Record<ThingName, Face> = { dream: dreamFace, book: bookFace, keys: keysFace, passport: passportFace, shares: sharesFace, plate: plateFace }
