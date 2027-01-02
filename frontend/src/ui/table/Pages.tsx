import { type HTMLAttributes, type ReactNode } from 'react'
import { Explain } from '../common/Explain'
import styles from './Pages.module.css'

/** Two pages side by side where there is room for them, and else one under the other. One alone has the whole sheet. */
export const Pages = ({ children }: { children: ReactNode }) => <div className={styles.pages}>{children}</div>
export const Page = (props: HTMLAttributes<HTMLElement>) => <div {...props} className={styles.page} />

interface PartProps { title: string; /** What the question mark calls it, where that is not the title. */ about?: string; explain?: string; /** A figure at the end of the heading. */ aside?: ReactNode; /** It says what the title of the sheet does, which a wide window only reads out. */ titled?: boolean; /** For whatever leads here, which then takes the focus to it. */ id?: string; children: ReactNode }

/** One part of a page, under a ruled heading. */
export function Part({ title, about = title, explain, aside, titled, id, children }: PartProps) {
  return (
    <section id={id} tabIndex={id ? -1 : undefined} className={`${styles.part} ${titled ? styles.titled : ''}`}>
      <div className={styles.heading}>
        <h2>{title}{explain && <Explain about={about}>{explain}</Explain>}</h2>
        {aside && <p className={styles.aside}>{aside}</p>}
      </div>
      {children}
    </section>
  )
}

/** The foot of a page, for what has to stay in view. */
export const Band = ({ children }: { children: ReactNode }) => <section className={styles.band}>{children}</section>
