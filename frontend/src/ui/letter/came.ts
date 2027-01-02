import { MINISTRY } from '../logic/tax'

/** All that anybody but its reader ever learns of a letter with the seal, true or false. The server says the same in the log. */
export const letterCame = (name: string) => `A letter from the ${MINISTRY} came for ${name}.`
