import { Answers } from '../table/Answers'

export const WELCOME = 'Welcome to The Good Life'

/** The one answer to a card that only has something to say. It is the solid button where the dice are not, which are that otherwise. */
export const Read = ({ onRead, only }: { onRead: () => void; only?: boolean }) => <Answers only={only} busy={false} answers={[{ label: 'Carry on', onPress: onRead }]} />
