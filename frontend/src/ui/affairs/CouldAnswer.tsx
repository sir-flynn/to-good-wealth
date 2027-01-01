import styles from './CouldAnswer.module.css'

/** For an onlooker, who has nothing to press: what could be answered, and for what. */
export const CouldAnswer = ({ answers }: { answers: { label: string; price: string }[] }) => (
  <ul className={styles.answers} aria-label="What they can answer">
    {answers.map(({ label, price }) => <li key={label}><span>{label}</span> <span>{price}</span></li>)}
  </ul>
)
