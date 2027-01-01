import { Answers } from '../table/Answers'

export const WELCOME = 'Welcome to The Good Life'

/** The one answer to a card that only has something to say. */
export const Read = ({ onRead }: { onRead: () => void }) => <Answers busy={false} answers={[{ label: 'Carry on', onPress: onRead }]} />
