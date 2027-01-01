import { partOf } from '../../../part'

const fetchRare = () => import('./rare')
export const LandmarksDialog = partOf(fetchRare, 'LandmarksDialog')
export const RowDialog = partOf(fetchRare, 'RowDialog')
export const WorldDialog = partOf(fetchRare, 'WorldDialog')

export const fetchSheets = () => Promise.all([LandmarksDialog, RowDialog, WorldDialog].map((part) => part.fetch()))
