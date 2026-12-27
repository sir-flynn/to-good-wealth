import { Dialog } from '../common/Dialog'
import { Icon } from '../common/Icon'
import type { IconName } from '../common/icons'
import styles from './HowToPlay.module.css'

const STEPS = [
  { title: 'Escape The Grind', text: 'Everyone starts on the inner ring with a job, bills and a little cash. Buy property, businesses and shares. When they pay you more each month than you spend, you are out. Repaying loans helps too, because it cuts what you spend: look under Money and loans on your turn.' },
  { title: 'Back a company, if you dare', text: 'Three companies are always open to investors. Each publishes reports as the game goes on, until it is bought or goes bust. Headlines move the price, but the figures tell you more. Before you roll, look under Investor reports and decide whether to buy, hold or sell.' },
  { title: 'Cover yourself, or do not', text: 'About once a lap an insurer brings you a quote. Cover costs a little every month, and pays out if the bad luck it names comes round. If you could pay for the damage yourself, you may not need it.' },
  { title: 'Fix your rate, or take your chances', text: 'What a mortgage or a bank loan costs moves with the bank\'s interest rate. Now and then you can fix yours: it costs a little more, and nothing can change it until the deal ends. The forecast hints at which way the rate will go.' },
  { title: 'Mind your credit score', text: 'It is how far the bank trusts you, and it sets what a bank loan costs. Meeting paydays while you owe the bank raises it. Being forced to borrow, or asking for loans close together, lowers it. Money and loans shows why it moved.' },
  { title: 'Think about later', text: 'Your job comes with a pension. Under Money and loans you can put part of your salary away each payday, and your employer adds to it. It grows, but it is locked until you leave The Grind, and until then it buys nothing.' },
  { title: 'Live in a hotel, for a while', text: 'A hotel may offer you a residency. You pay every month until you check out. With a good reason to be there, the first month or two can lead to work or, in The Good Life, to passport stamps. After that you are mostly paying for the towels.' },
  { title: 'Enjoy The Good Life', text: 'The outer ring has bigger paydays, stakes in hotels, and places worth going. You can visit them on the way round.' },
  { title: 'Buy your dream', text: 'You need its deposit, or the money to set aside for it, in cash, and enough passport stamps. Reach or pass its space with both and it is yours. The game is not over yet.' },
  { title: 'Meet somebody, or do not', text: 'On a payday you may meet somebody. See them for a while and you notice things: how they are with money, with secrets and with a crowd. Most of what you notice is typical of them. Marry at the start of any turn, or part. The right person saves you a little now, and a lot of trouble once you are well known. Staying single costs you nothing.' },
  { title: 'Look after your name', text: 'Once you have your dream, people know who you are. Wherever you land, somebody wants an interview, a favour or an explanation. How you have played decides what sort of public figure you are, and the same answer goes down differently from each. Read the card closely: a small detail usually settles it. Your partner and your grown children get noticed too.' },
  { title: 'Most points wins', text: 'After the first dream, everybody plays at least eight more rounds, and until nobody is left in The Grind, but never more than 14. Leaving The Grind is worth 20 points, each stamp 3, your dream 10 for every £1m of its price, and your reputation up to 100.' },
]

const SPACES: { icon: IconName; text: string }[] = [
  { icon: 'kind:payday', text: 'Payday. Land or pass to collect what is left after expenses.' },
  { icon: 'kind:property', text: 'Opportunity. Something to buy that can pay you monthly. Some are bad deals, so check what it pays and what similar ones sell for. You may offer less than the asking price, but push the wrong seller and they will sell to somebody else.' },
  { icon: 'kind:market', text: 'Market. A buyer may want something you own.' },
  { icon: 'kind:approach', text: 'A stranger with an offer. They may turn up at the market when there is nothing to sell. Some are genuine and some are scams, so weigh up the clues, and pay for a check if you are not sure.' },
  { icon: 'kind:company', text: 'Company. Start a business, grow it, and ring the bell when it joins the stock market. Not every year is a good one.' },
  { icon: 'kind:meeting', text: 'Somebody new. They may turn up on a payday while you are single.' },
  { icon: 'kind:publicity', text: 'In the public eye. Once you have your dream, this is what every space brings.' },
  { icon: 'kind:splurge', text: 'Splurge. Pay for a treat and earn a passport stamp. Now and then a hotel asks you to stay for longer.' },
  { icon: 'kind:bill', text: 'Bill. It has to be paid.' },
  { icon: 'kind:giving', text: 'Giving. Give some away, then roll extra dice for three turns.' },
  { icon: 'kind:baby', text: 'Baby. A new arrival, and higher expenses.' },
  { icon: 'kind:redundancy', text: 'Redundancy. Pay a month of expenses and miss two turns.' },
  { icon: 'kind:venture', text: 'Venture. Buy a stake in a hotel for a stamp and a bigger payday, and other players pay to stay.' },
  { icon: 'kind:visit', text: 'Visit. Pay to go, and earn a passport stamp.' },
  { icon: 'kind:setback', text: 'Setback. Costs you a share of your cash.' },
  { icon: 'kind:dream', text: 'Dream. Six stand round the board, and one of them is yours.' },
]

export function HowToPlay({ onClose }: { onClose: () => void }) {
  return (
    <Dialog title="How to play" onClose={onClose}>
      <ol className={styles.steps}>
        {STEPS.map(({ title, text }) => (
          <li key={title}>
            <h3>{title}</h3>
            <p>{text}</p>
          </li>
        ))}
      </ol>
      <h3 className={styles.heading}>Spaces on the board</h3>
      <ul className={styles.spaces}>
        {SPACES.map(({ icon, text }) => (
          <li key={icon}>
            <Icon name={icon} size={28} />
            <span>{text}</span>
          </li>
        ))}
      </ul>
    </Dialog>
  )
}
