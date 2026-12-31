/** Everything that may be painted over a door or on a board. All of it is ours: none is a real firm's name. */
export const WORDS = [
  'BAKER', 'GROCER', 'BOOKS', 'FLOWERS', 'IRONMONGER', 'FISHMONGER', 'TAILOR', 'SWEETS', 'CAFE', 'TEA ROOMS', 'LAUNDRETTE', 'WASH & DRY', 'GARAGE', 'MOTORS', 'CHEMIST', 'HATS',
  'FISH & CHIPS', 'DANCE SCHOOL', 'COBBLER', 'LAMPS', 'GUEST HOUSE', 'SEA VIEW', 'HOTEL', 'STATION', 'CINEMA', 'STORAGE', 'LIBRARY', 'FIRE STATION', 'CAR WASH', 'JET WASH', 'VENDING', 'HOT DRINKS',
  'POST', 'WOOL', 'PYJAMAS', 'BANDANAS', 'COURSES', 'TEMPLATES', 'TOASTIES', 'SOUP', 'POTATOES', 'COLD STORE', 'THE PLAIN BILL', 'HAT WORKS', 'BUSES', 'DEPARTURES', 'SCONES', 'CAKE',
  'CONCEPT', 'BATHS', 'MARKET', 'CUSTOMS', 'TRAVEL', 'FERRY', 'CORN EXCHANGE', 'FISH MARKET', 'STUDENTS', 'LINEN', 'FRIDAY', 'TO LET', 'CAFE 1', 'CAFE 2', 'CAFE 3', 'BOATS',
] as const
export type Word = (typeof WORDS)[number]
