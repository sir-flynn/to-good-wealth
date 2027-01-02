import { partOf } from '../../part'

// All of an evening in the sky is one small download, since most games never have one. It is fetched as soon as there is an invitation.
const words = () => import('./AtDinner')

export const DinnerSlips = partOf(() => words().then(({ DinnerSlips }) => ({ DinnerSlips })), 'DinnerSlips')
export const OnTheWay = partOf(() => words().then(({ OnTheWay }) => ({ OnTheWay })), 'OnTheWay')
export const AtDinner = partOf(() => words().then(({ AtDinner }) => ({ AtDinner })), 'AtDinner')

export const fetchWords = () => Promise.all([DinnerSlips, OnTheWay, AtDinner].map((part) => part.fetch()))
