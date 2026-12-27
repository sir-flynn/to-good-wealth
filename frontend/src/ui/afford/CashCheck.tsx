import { useCashCheck, type Asked } from './useCashCheck'

/** The check on a price that stands by itself. */
export const CashCheck = (asked: Asked) => useCashCheck(asked)
