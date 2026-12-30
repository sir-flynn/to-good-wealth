import type { IconName } from '../common/icons'

/** All that somebody needs before their first turn. */
export const GOALS = [
  { title: 'Escape The Grind.', text: 'Buy things that pay you every month, until they cover what you spend.' },
  { title: 'Enjoy The Good Life.', text: 'Collect passport stamps, and save up for your dream.' },
  { title: 'Buy your dream.', text: 'The first one starts the final rounds. When they end, the most points wins.' },
]

export const REAL_PLACES = 'We name real places because we like them. They have no connection with the game, and every price and offer in it is made up.'

/** One subject each, folded until somebody wants it. */
export const TOPICS = [
  { title: 'Leaving The Grind', text: 'Everyone starts on the inner ring with a job, bills and a little cash. Buy property, businesses and shares. When they pay you more each month than you spend, you are out. Repaying loans helps too, because it cuts what you spend: look under Money and loans on your turn.' },
  { title: 'If your money runs out', text: 'Nobody is ever out of the game. If a bill comes that you cannot cover, the bank makes you borrow the rest. If that is not enough, you get a fresh start: everything you bought is sold, what you borrowed is written off, you miss two turns, and your credit score drops by up to 150.' },
  { title: 'Borrow when it helps', text: 'If you are short of a price in The Grind, borrow the rest on the card itself, or under Money and loans on your turn. The bank lends what your income can carry. Each £1,000 costs £100 a month to begin with, and the price moves with interest rates and your credit score. A loan helps when what you buy pays you more than that. What you pay each month is only the cost: you still owe the whole loan until you repay it. Do that in steps of £1,000, on your turn, and the payments shrink. If a bill comes that you cannot cover, you are made to borrow, and that hurts your credit score. There are no loans in The Good Life.' },
  { title: 'Borrow more than the bank likes', text: 'Where the bank stops, One Question Loans will lend you up to three months\' salary. It charges £200 a month for each £1,000, for as long as you owe it, and has to be repaid before any other loan. You may end up losing money every month. That can work for a while, if your savings last until something you bought pays off or sells. If they run out, you get a fresh start, and lose whatever you put into the things you bought.' },
  { title: 'Remortgage, if it pays for itself', text: 'You can swap a mortgage for a bigger one and take the difference in cash. The bank keeps 4% of the whole new mortgage as its fee, and you are worse off every month. It helps when the cash buys something that pays you more than the extra costs. It does not help if the cash only sits there, or goes on treats. For your home, look under Money and loans, then Borrowing: you need a Good credit score. A property you bought waits until your own turn brings a buyer for one like it. Then you can sell it, or keep it and borrow against it.' },
  { title: 'What The Good Life is like', text: 'The outer ring has bigger paydays, stakes in hotels, and places worth going. You can visit them on the way round.' },
  { title: 'What a dream takes', text: 'You need its deposit, or the money to set aside for it, in cash, and enough passport stamps. Reach or pass its space with both and it is yours. The game is not over yet.' },
  { title: 'How points are counted', text: 'After the first dream, everybody plays at least eight more rounds, and until nobody is left in The Grind, but never more than 14. Leaving The Grind is worth 20 points, each stamp 3, your dream 10 for every £1m of its price, and your reputation up to 100.' },
  { title: 'The stock market', text: 'Three companies always have shares for sale. Each publishes reports as the game goes on, until it is bought or goes bust. Headlines move the price, but the figures tell you more. Read them under Stock market at any time, and buy or sell at the start of your turn, before you roll. Shares from an opportunity card are different: you can sell those when a card for the same company comes up.' },
  { title: 'Cover yourself, or do not', text: 'About once a lap an insurer brings you a quote. Cover costs a little every month, and pays out if the bad luck it names comes round. If you could pay for the damage yourself, you may not need it.' },
  { title: 'Fix your rate, or take your chances', text: 'What a mortgage or a bank loan costs moves with the bank\'s interest rate. Now and then you can fix yours: it costs a little more, and nothing can change it until the deal ends. The forecast hints at which way the rate will go.' },
  { title: 'Mind your credit score', text: 'It is how far the bank trusts you, and it sets what a bank loan costs. Meeting paydays while you owe the bank raises it. Being forced to borrow, or asking for loans close together, lowers it. Look under Money and loans, then Borrowing, to see why it moved.' },
  { title: 'Think about later', text: 'Your job comes with a pension. Under Money and loans, then Pension and cover, you can put part of your salary away each payday, and your employer adds to it. It grows, but it is locked until you leave The Grind, and until then it buys nothing.' },
  { title: 'Live in a hotel, for a while', text: 'A hotel may offer you a residency. You pay every month until you check out. With a good reason to be there, the first month or two can lead to work or, in The Good Life, to passport stamps. After that you are mostly paying for the towels.' },
  { title: 'Meet somebody, or do not', text: 'On a payday you may meet somebody. See them for a while and you notice things: how they are with money, with secrets and with a crowd. Most of what you notice is typical of them. Marry at the start of any turn, or part. The right person saves you a little now, and a lot of trouble once you are well known. Staying single costs you nothing.' },
  { title: 'Fifteen minutes of fame', text: 'Now and then somebody at the table becomes famous overnight, for something small. They have three turns to make it last. Taking the money is never foolish. But if they build something and read each offer closely, it can become a business worth £7,000, or £500 a month, or change a rule for everybody.' },
  { title: 'Counting on you', text: 'Homes you buy, businesses you grow, strangers you trust, hotels you own, your family: they all leave people who count on you, and Money shows who. Each has a size, and a little care on the way makes it smaller: insure a home and a business, pay into your pension, have a stranger checked, fix your rate, marry somebody discreet, give something away. In The Good Life some of them write to you. Put a true letter right and that is settled for good. Leave it, and it comes back bigger.' },
  { title: 'When it goes wrong', text: 'After your dream, every second turn brings a serious problem from somebody who counts on you. You always see who is next, so keep some cash back. Putting it all right costs two paydays for a small one, three and a half for a large one and five for a very large one. Half measures cost half, and one answer is always free. Read the card twice: the words say which is right, and paying the most is right only about half the time. What you hide can come out later.' },
  { title: 'The wide world', text: 'Soon after the first dream, something happens that touches everybody. You read about it two rounds before it arrives, and it lasts three. It takes a small bill from anybody in The Grind, and part of each payday from anybody who owns hotels. Being ready halves it. From then on, a dream that nobody has bought yet costs 15% less.' },
  { title: 'Look after your name', text: 'Once you have your dream, people know who you are. On most turns somebody wants an interview, a favour or an explanation, wherever you land. How you have played decides what sort of public figure you are, and the same answer goes down differently from each. Read the card closely: a small detail usually settles it. Your partner and your grown children get noticed too.' },
]

export const SPACES: { icon: IconName; text: string }[] = [
  { icon: 'kind:payday', text: 'Payday. Land or pass to collect what is left after expenses.' },
  { icon: 'kind:property', text: 'Opportunity. Something to buy that can pay you monthly. Some are bad deals, so check what it pays and what similar ones sell for. You may offer less than the asking price, and what you save comes off the deposit first, but push the wrong seller and they will sell to somebody else.' },
  { icon: 'kind:market', text: 'Market. A buyer may want something you own.' },
  { icon: 'kind:approach', text: 'A stranger with an offer. They may turn up at the market when there is nothing to sell. Some are genuine and some are scams, so weigh up the clues, and pay for a check if you are not sure.' },
  { icon: 'kind:company', text: 'Company. Start a business, grow it, and ring the bell when it joins the stock market, which is called an IPO. Not every year is a good one.' },
  { icon: 'kind:meeting', text: 'Somebody new. They may turn up on a payday while you are single.' },
  { icon: 'kind:publicity', text: 'In the public eye. Once you have your dream, every space brings this or a problem.' },
  { icon: 'kind:problem', text: 'A problem. Every second turn after your dream, from somebody who counts on you because of what you did.' },
  { icon: 'kind:craze', text: 'Fifteen minutes. In some games, one player is suddenly famous. For a few turns, people reach them before the board does.' },
  { icon: 'kind:splurge', text: 'Splurge. Pay for a treat and earn a passport stamp. Now and then a hotel asks you to stay for longer.' },
  { icon: 'kind:bill', text: 'Bill. It has to be paid.' },
  { icon: 'kind:giving', text: 'Giving. Give some away if you can spare it. You choose your dice next turn, and people remember it later, once you have your dream and an answer goes badly wrong. Passing costs you nothing.' },
  { icon: 'kind:baby', text: 'Baby. A new arrival, and higher expenses.' },
  { icon: 'kind:redundancy', text: 'Redundancy. Pay a month of expenses and miss two turns.' },
  { icon: 'kind:venture', text: 'Venture. Buy a stake in a hotel for a stamp and a bigger payday, and other players pay to stay.' },
  { icon: 'kind:visit', text: 'Visit. Pay to go, and earn a passport stamp.' },
  { icon: 'kind:letter', text: 'Letter. Somebody writes about something you did on the way up. Putting it right now costs a fifth of what it would after your dream, but not every letter is true.' },
  { icon: 'kind:dream', text: 'Dream. Six stand round the board, and one of them is yours.' },
]
