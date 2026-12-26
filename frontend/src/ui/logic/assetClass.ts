// Every class of property and business the server deals, as one of them and as several.
const MANY: Record<string, string> = {
  'block of flats': 'blocks of flats',
  'self storage': 'self storage sites',
  'car wash': 'car washes',
}

const ONE: Record<string, string> = { 'self storage': 'Self storage site' }

/** 'flat' as 'Flat', for a list of facts. */
export const oneOf = (name: string) => ONE[name] ?? name[0].toUpperCase() + name.slice(1)

/** 'flat' as 'flats', for what a buyer wants. */
export const manyOf = (name: string) => MANY[name] ?? `${name}s`
