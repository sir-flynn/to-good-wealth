import { useEffect } from 'react'
import { Logo } from '../ui/Logo'
import { gameLink } from './address'
import styles from './PrivacyPage.module.css'

const CONTACT = 'hello@togoodwealth.com'

const Contact = () => <a href={`mailto:${CONTACT}`}>{CONTACT}</a>

/** Every claim here describes the code or the hosting, so a change to what either keeps must change this too. */
export function PrivacyPage() {
  useEffect(() => {
    document.title = 'Privacy | To Good Wealth'
  }, [])

  return (
    <main className={styles.page}>
      <a className={styles.home} href={gameLink()}><Logo variant="full" className={styles.logo} /></a>
      <h1 className={styles.title}>Privacy</h1>
      <p className={styles.lead}>
        You can play without giving us your real name, an email address or a password. There are no cookies,
        no tracking of who you are, and no code or pictures from other websites. We count a few things about how games go, as “Our logs”
        explains.
      </p>

      <h2>Who runs the game</h2>
      <p>
        To Good Wealth is a personal project by Flynn Robinson, who makes things as FLYNNINC. Write to <Contact />.
      </p>

      <h2>Your game</h2>
      <p>
        The nickname you type, your choices and your moves are held in our server’s memory and shown to everyone in the same
        game. They are never saved to a database. The game is deleted when every person has left it, within ten minutes of the
        last one disconnecting, or after an hour in which nobody does anything. If the game is paused, which lasts half an hour at
        most, that time is counted from the end of the pause.
      </p>
      <p>
        The server also works out how well you chose, from the choices you made in that game. When the game is over it sends that to you
        alone. The others see your score only if you choose to show it. It goes when the game does.
      </p>

      <h2>Your IP address</h2>
      <p>
        While you are in a game, our server uses your IP address to limit how many connections, games and messages can come from
        one place. It is held in memory only. Once you and any game you created have gone, the first new connection after 15
        minutes clears it.
      </p>
      <p>
        The game runs on Amazon Web Services, with its server in London. Amazon handles your IP address to deliver the page and
        to block floods of requests, as its <a href="https://aws.amazon.com/privacy/">privacy notice</a> explains. During an
        attack we may look at a sample of requests, which shows addresses from the last three hours, and block some of them. Its
        network is worldwide, so your IP address may be handled outside the UK, usually near where you are.
      </p>

      <h2>In your browser</h2>
      <p>These stay on your device until you clear this site’s data:</p>
      <ul className={styles.list}>
        <li>your last nickname, playing piece, colour and dream</li>
        <li>your sound and display settings, with whether the game may fly to real places by itself and fetch maps of them</li>
        <li>the name of your graphics card, with how finely it could draw the board smoothly and in how large a window, so the game begins at the right level</li>
        <li>which tips for a first game you have been shown, in which game, and whether you turned them off</li>
        <li>
          your last 50 finished games: the date, the length, your place, and how well you chose, as a score, a count and sums for each kind of
          choice. They name nobody and are never sent to us. “Games on this device” on the first page shows them, and can delete them.
        </li>
        <li>the codes and keys to your last few seats, so you can return to a game</li>
        <li>which news, reports and letters you have read in your last six games, as short marks without their words</li>
        <li>any seat you are giving up, until the server has heard</li>
      </ul>
      <p>
        Each tab also remembers its own seat, which hints and news it has shown you, which finished game it last added to your past games, the real places you have been
        flown to or shown a picture of, with that game’s code and the rounds it happened in, when it last reloaded for a new version, and any message to show you or game to
        enter afterwards. That goes when the tab is closed. Your browser keeps copies of our pictures, sounds and other files, as it does for any
        website.
      </p>

      <h2>Why we may use it</h2>
      <p>
        UK law calls our reason legitimate interests. We need your nickname and moves to run the game you asked for, and your IP
        address to deliver it and to stop anyone spoiling it for others.
      </p>

      <h2>Your right to object</h2>
      <p>
        You can object to our using your information in this way, at any time. Write to <Contact /> and tell us why.
      </p>

      <h2>Our logs</h2>
      <p>
        The server’s logs record how many games and connections are open, how many were refused, how many turns people took and how
        long those took in all, how many people chose each answer to the two questions after a game, and any faults, with
        where in the program each happened. The counts are only numbers: nothing says who or which game. The logs
        hold no nicknames or IP addresses, and are kept for 30 days.
      </p>

      <h2>Questions and requests</h2>
      <p>
        You can also ask for a copy of what we hold about you, or for it to be corrected, deleted or used less. Write
        to <Contact />. We will have your email address then too, and use it only to reply. Google handles our
        email, as its <a href="https://policies.google.com/privacy">privacy policy</a> explains. If you are unhappy with our answer, you
        can complain to the <a href="https://ico.org.uk/make-a-complaint/">Information Commissioner’s Office</a>.
      </p>

      <a className={`button button-primary ${styles.back}`} href={gameLink()}>Back to the game</a>
      <p className={styles.updated}>Last changed on 31 December 2026.</p>
    </main>
  )
}
