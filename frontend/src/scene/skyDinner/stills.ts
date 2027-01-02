const pictures = import.meta.glob<string>('./stills/*.webp', { query: '?url', import: 'default', eager: true })

/** For somebody for whom nothing is to move, or whose card cannot. Each was drawn by this scene itself. `address` is empty until the picture is there. */
export const DINNER_STILLS: Record<'table' | 'city', { address: string; alt: string }> = {
  table: {
    address: pictures['./stills/table.webp'] ?? '',
    alt: 'A heavy white tablecloth and ten places on a balcony of glass and brass, high on the side of a tower. Nine people are talking over dinner. Far below, avenues run away to the water in late sun.',
  },
  city: {
    address: pictures['./stills/city.webp'] ?? '',
    alt: 'A great invented city from very high in hazy evening sun: thousands of roofs, a green square, a slender pale tower with a gilded cap, and bright water round the far towers.',
  },
}
