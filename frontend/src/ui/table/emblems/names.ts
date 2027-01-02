import type { Card, CardKind, GroupId, PlaceCategory } from '../../../net/protocol'

/** Every picture there may be. Those of a group are drawn in its file beside this one. */
export type EmblemName =
  | 'toast' | 'laundry' | 'car wash' | 'storage' | 'vending' | 'online shop' | 'food truck' | 'certificate'
  | 'terrace' | 'flat' | 'garage' | 'student house' | 'block' | 'guest house' | 'holiday let'
  | 'plate' | 'bell' | 'glass' | 'mask' | 'anchor' | 'plane' | 'bag' | 'arch'
  | 'coats' | 'boiler' | 'suitcase' | 'scooter' | 'town clock' | 'piggy bank'
  | 'bill' | 'car' | 'pram' | 'box' | 'spanner' | 'coins' | 'envelope' | 'till'
  | 'jar' | 'cups' | 'telephone' | 'microphone' | 'wheel' | 'flags' | 'clock' | 'parcel' | 'ribbon' | 'roofs' | 'picture' | 'bee'
  | 'sign'

const CLASSES: Record<string, EmblemName> = {
  cafe: 'toast', laundrette: 'laundry', 'car wash': 'car wash', 'self storage': 'storage', 'vending round': 'vending', 'online shop': 'online shop', 'food truck': 'food truck',
  terrace: 'terrace', flat: 'flat', garage: 'garage', 'student house': 'student house', 'block of flats': 'block', 'guest house': 'guest house', 'holiday let': 'holiday let',
}

const PLACES: Record<PlaceCategory, EmblemName> = { restaurant: 'plate', hotel: 'bell', bar: 'glass', club: 'mask', harbour: 'anchor', airfield: 'plane', store: 'bag', landmark: 'arch' }

const GROUPS: Record<GroupId, EmblemName> = { staff: 'coats', tenants: 'boiler', guests: 'suitcase', family: 'scooter', town: 'town clock', savers: 'piggy bank', money: 'coins' }

const KINDS: Partial<Record<CardKind, EmblemName>> = {
  shares: 'certificate', bill: 'bill', baby: 'pram', redundancy: 'box', payday: 'coins', giving: 'jar', meeting: 'cups', approach: 'telephone', caller: 'ribbon', publicity: 'microphone', craze: 'clock',
  hobby: 'bee', favour: 'picture', dream: 'picture', row: 'flags', repair: 'spanner', car: 'car', casino: 'wheel', tax: 'envelope', letter: 'envelope', last: 'parcel', backing: 'roofs', residency: 'bell',
  venture: 'bell', visit: 'plane', splurge: 'plate',
}

/** What a card shows, by what is for sale, where it is, whose problem it is and what kind of card it is, in that order. */
export function emblemOf({ class: type, place, publicity, hobby, kind }: Pick<Card, 'class' | 'place' | 'publicity' | 'hobby' | 'kind'>): EmblemName {
  if (hobby && hobby.id !== 'bees') return 'cups' // most are company, whatever else they are
  const group = publicity?.problem?.group
  return (type !== undefined && Object.hasOwn(CLASSES, type) && CLASSES[type]) || (place && PLACES[place.category]) || (group && group !== 'world' && GROUPS[group]) || KINDS[kind] || 'sign'
}
