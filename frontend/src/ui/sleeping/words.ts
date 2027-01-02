export const FOR_REAL = 'If this is happening to you'

/** Checked on 30 December 2026: England on Shelter's own page, Scotland on mygov.scot, Northern Ireland on the Housing Executive's. The page of Shelter
 * Cymru would not open, so its number and hours are as search results quote it. */
export const WHO_TO_ASK = [
  { where: 'England', who: 'Shelter, free, Monday to Friday, 8am to 5pm', phone: '0808 800 4444', site: 'gov.uk/if-youre-homeless-at-risk-of-homelessness' },
  { where: 'Scotland', who: 'Shelter Scotland, free, Monday to Friday, 9am to 5pm', phone: '0808 800 4444' },
  { where: 'Wales', who: 'Shelter Cymru, Monday to Friday, 9am to 4pm', phone: '08000 495 495' },
  { where: 'Northern Ireland', who: 'Housing Executive, by day, and at night and weekends if you have nowhere safe to stay', phone: '03448 920 908' },
  { where: 'Debts', who: 'Free advisers', site: 'gov.uk/debt-advice' },
]
