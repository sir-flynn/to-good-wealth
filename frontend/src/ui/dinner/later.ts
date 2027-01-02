import { partOf } from '../../part'

// All that is read and pressed of an evening in the sky is one small download, since most games never have one. It is fetched with the invitation.
const words = () => import('./AtDinner')

export const InvitationCard = partOf(() => words().then(({ InvitationCard }) => ({ InvitationCard })), 'InvitationCard')
export const Chairs = partOf(() => words().then(({ Chairs }) => ({ Chairs })), 'Chairs')
export const PictureOfDinner = partOf(() => words().then(({ PictureOfDinner }) => ({ PictureOfDinner })), 'PictureOfDinner')
export const AtDinner = partOf(() => words().then(({ AtDinner }) => ({ AtDinner })), 'AtDinner')

export const fetchWords = () => Promise.all([InvitationCard, Chairs, PictureOfDinner, AtDinner].map((part) => part.fetch()))
