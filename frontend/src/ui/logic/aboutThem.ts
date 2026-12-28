const SINGULAR: Record<string, string> = { are: 'is', have: 'has', own: 'owns', were: 'was' }

/**
 * Turns what one player is told into what the rest of the table is: "you own 3 hotels, and your eldest is grown up" becomes "Bea owns 3
 * hotels, and their eldest is grown up". Verbs in the past stay as they are.
 */
export function aboutThem(words: string, name: string): string {
  let named = false
  return words.replace(/\b(you|your)\b( (?:are|have|own|were)\b)?/gi, (_, who: string, verb: string = '') => {
    const whose = who.toLowerCase() === 'your'
    if (!named) {
      named = true
      return whose ? `${name}'s${verb}` : name + (verb && ` ${SINGULAR[verb.trim()]}`)
    }
    const word = whose ? 'their' : 'they'
    return (/^Y/.test(who) ? word.charAt(0).toUpperCase() + word.slice(1) : word) + verb
  })
}
