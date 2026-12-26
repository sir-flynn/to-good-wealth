const pounds = new Intl.NumberFormat('en-GB', { maximumFractionDigits: 0 })
const short = new Intl.NumberFormat('en-GB', { notation: 'compact', maximumSignificantDigits: 3 })

function signed(n: number, digits: string) {
  return n < 0 && digits !== '0' ? `-£${digits}` : `£${digits}`
}

/** '£12,400', '-£300' */
export const money = (n: number) => signed(n, pounds.format(Math.abs(n)))

/** '£1.2m', '£340k', for places too small for every digit. */
export const shortMoney = (n: number) => signed(n, short.format(Math.abs(n)).toLowerCase())
