import { Button } from '../common/Button'
import text from '../common/text.module.css'

/** An answer that a player's dream has crossed out. It stays readable, and cannot be given. */
export const Struck = ({ label }: { label: string }) => (
  <Button aria-disabled onClick={() => {}}><s>{label}</s><span className={text.hidden}>, crossed out for you</span></Button>
)
