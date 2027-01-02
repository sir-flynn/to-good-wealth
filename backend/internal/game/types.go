// Package game is the pure, single-threaded rules engine. It does no I/O and knows nothing about sockets.
package game

// These types are the wire contract; frontend/src/net/protocol.ts mirrors them. Change both together.

// Pieces and Colours are the only looks a player may choose.
var (
	Pieces = []string{
		"roadster", "camper", "scooter", "vintage-racer", "golf-buggy", "austere-merton", "ferocci", "voltaire",
		"yacht", "sailing-boat", "speedboat", "seaplane", "swan-pedalo", "windhover",
		"jet", "helicopter", "balloon", "paper-plane",
		"greyhound", "horse", "flamingo", "suitcase", "top-hat", "piano",
	}
	Colours = []string{"#F4E9EF", "#9DB8AE", "#E58E9A", "#7FA3C7", "#D9B36C", "#B79AE0", "#C9704F", "#5FA7A0"}
)

type Place struct {
	ID       string  `json:"id"`
	Name     string  `json:"name"`
	Category string  `json:"category"`
	Lat      float64 `json:"lat"`
	Lng      float64 `json:"lng"`
	Michelin int     `json:"michelin,omitempty"`
	Note     string  `json:"note,omitempty"`
}

type Dream struct {
	ID       string  `json:"id"`
	Name     string  `json:"name"`
	Location string  `json:"location"`
	Blurb    string  `json:"blurb"`
	Value    int     `json:"value"`            // a loose worth picked for the game, for show; Price is what wins
	Yearly   bool    `json:"yearly,omitempty"` // Value is for each year, not to own it
	Price    int     `json:"price"`
	Stamps   int     `json:"stamps"`
	Lat      float64 `json:"lat"`
	Lng      float64 `json:"lng"`
	Day      string  `json:"day"`           // of the life that goes with it
	Brings   string  `json:"brings"`        // what it does for whoever has it
	Now      int     `json:"now,omitempty"` // today's price, while that is lower and somebody could still buy it
}

type Space struct {
	Kind    string `json:"kind"`
	Label   string `json:"label"`
	Place   *Place `json:"place,omitempty"`
	DreamID string `json:"dreamId,omitempty"`
	Price   int    `json:"price,omitempty"`
	Income  int    `json:"income,omitempty"`
	OwnerID string `json:"ownerId,omitempty"`
}

type Loan struct {
	ID      string `json:"id"`
	Name    string `json:"name"`
	Balance int    `json:"balance"`
	Payment int    `json:"payment"`
}

type Holding struct {
	ID       string `json:"id"`
	Kind     string `json:"kind"`
	Class    string `json:"class"`
	Name     string `json:"name"`
	Price    int    `json:"price"`
	Worth    int    `json:"worth,omitempty"`   // what buyers base their offers on; for a listed company, or any shares in The Good Life, today's share price
	Quarter  int    `json:"quarter,omitempty"` // where it stands, 1 to 4, in The Good Life. Shares stand nowhere
	Paid     int    `json:"paid,omitempty"`    // for shares brought from The Grind: what they cost in all, since their price is now that of the day they came
	Mortgage int    `json:"mortgage"`
	Cashflow int    `json:"cashflow"`
	Qty      int    `json:"qty"`
	Stage    int    `json:"stage,omitempty"` // for a business: 0 start-up, 1 growing, 2 listed
	// Where it stands on its owner's street, from 0. It never changes, so nothing moves when a neighbour goes. Shares and hotels have
	// none: shares have no building, and a hotel stands on its space of the outer ring.
	Plot    *int     `json:"plot,omitempty"`
	PlaceID string   `json:"placeId,omitempty"` // of a hotel
	Space   *int     `json:"space,omitempty"`   // of a hotel, on the outer ring
	Level   int      `json:"level,omitempty"`   // 0 as found, 1 done up, 2 extended
	RunDown bool     `json:"runDown,omitempty"`
	Arrived int      `json:"arrived,omitempty"` // what it paid as it came out of The Grind, which does not count in its quarter. See countsAt
	Snag    string   `json:"snag,omitempty"`    // what turned out to be wrong with it, until it is mended
	Works   *Works   `json:"works,omitempty"`
	Garden  []string `json:"garden,omitempty"` // ornaments given to its owner, by id
	Tied    bool     `json:"tied,omitempty"`   // they began with it, and may not sell it yet
	Quick   int      `json:"quick,omitempty"`  // what a quick sale would bring in now
	Ways    []Way    `json:"ways,omitempty"`   // to do it up or make it grow, properly first, while its owner may
	// In The Good Life: what it counts as having cost, for the tax on a gain, and what of that tax a quick sale would bring. Quick is after it.
	Base     int `json:"base,omitempty"`
	QuickTax int `json:"quickTax,omitempty"`
	// For an owner who lives abroad: what they would owe on a quick sale by coming home too soon, or that it was bought since they left and
	// so is never taxed here.
	QuickAway int  `json:"quickAway,omitempty"`
	Since     bool `json:"since,omitempty"`

	// Taken off what it pays and what it is worth, until it is put right. See spoil.
	lost, lostWorth int
	// What it has gained in worth by growing since its owner's last payday, which nobody pays for in a hurry.
	fresh   int
	brought bool // from The Grind
	vat     int  // percent of what it pays that VAT has taken already
	left    bool // it was theirs when they moved abroad
	held    int  // paydays in The Good Life since it was theirs
	paydays int  // the same in either ring
	raised  bool // it has gone up a level in the last lap, which it may do once
}

// Works are under way on something a player owns.
type Works struct {
	Level   int  `json:"level"` // what it will be once they are done
	Cheap   bool `json:"cheap,omitempty"`
	Started int  `json:"started"`        // the turn
	Left    int  `json:"left"`           // paydays to go
	Cost    int  `json:"cost,omitempty"` // still needed to finish, once they have stopped
	Stopped bool `json:"stopped,omitempty"`
	Adds    int  `json:"adds,omitempty"` // to each payday, once it is done

	paid, risk int  // as they were when the work began
	looked     bool // the builders have found whatever there was to find
}

// Way is one way of doing something up or making a business grow, with what it would do.
type Way struct {
	Cost  int   `json:"cost"`
	Adds  int   `json:"adds"` // to each payday
	Risk  int   `json:"risk"` // percent chance of overrunning
	Harms *Harm `json:"harms,omitempty"`
}

// Harm is who else would lose by it. The engine picks them: nobody can aim.
type Harm struct {
	PlayerID  string `json:"playerId"`
	HoldingID string `json:"holdingId"`
	What      string `json:"what"` // a sentence for the player who is choosing
}

// Remortgage is a home or a property that could carry a bigger mortgage, with the amounts on offer or the reason there are none.
type Remortgage struct {
	ID     string            `json:"id"` // "home", or that of the holding
	Name   string            `json:"name"`
	Worth  int               `json:"worth"`
	Owed   int               `json:"owed"`
	Limit  int               `json:"limit"` // the most the bank lends, as a percentage of what it is worth
	Quotes []RemortgageQuote `json:"quotes"`
	Why    string            `json:"why,omitempty"`
}

type RemortgageQuote struct {
	Amount  int `json:"amount"` // added to the mortgage
	Fee     int `json:"fee"`
	Cash    int `json:"cash"`    // what arrives, after the fee
	Monthly int `json:"monthly"` // more to pay each month; on a property, that much less passive income
	Owed    int `json:"owed"`    // the mortgage afterwards
}

type Stamp struct {
	Name     string `json:"name"`
	PlaceID  string `json:"placeId,omitempty"`
	Category string `json:"category,omitempty"`
}

// Rates is the central bank and the fixed deals on offer. Rates are in tenths of a percent, so 45 is 4.5%.
type Rates struct {
	Base       int       `json:"base"`
	Fix        int       `json:"fix"`   // what a fixed deal costs, or cost when they were last on offer; 0 before the first
	Offer      bool      `json:"offer"` // fixed deals are open now
	DecisionIn int       `json:"decisionIn"`
	DealsIn    int       `json:"dealsIn"` // rounds until fixed deals end and new ones open
	Forecast   *Forecast `json:"forecast"`
	Last       *Decision `json:"last"`
}

// Forecast is the only clue to which way the rate will go.
type Forecast struct {
	Title  string `json:"title"`
	Body   string `json:"body"`
	Prices int    `json:"prices"` // percent up over a year
	Jobs   int    `json:"jobs"`   // percent change in jobs on offer
	Tone   int    `json:"tone"`   // how the governor sounds: -1 relaxed, 1 tough
}

type Decision struct {
	ID    string `json:"id"`
	From  int    `json:"from"`
	To    int    `json:"to"`
	Title string `json:"title"`
	Body  string `json:"body"`
}

// DealResult is what a fixed rate saved a player over the last deals, or would have if they had taken one. Below zero, it cost.
type DealResult struct {
	Fixed   bool `json:"fixed"`
	Rate    int  `json:"rate"`
	Saved   int  `json:"saved"`
	Paydays int  `json:"paydays"`
}

type Finances struct {
	Passive  int `json:"passive"`
	Income   int `json:"income"`
	Expenses int `json:"expenses"`
	Cashflow int `json:"cashflow"`
	Pension  int `json:"pension,omitempty"` // put away each payday, and already taken off Cashflow
}

// Pension is a pot locked away until its owner leaves The Grind. From then on it pays them every payday.
type Pension struct {
	Rate     int    `json:"rate"` // percent of salary
	Pot      int    `json:"pot"`
	Own      int    `json:"own"` // paid in so far, by the player and by the employer; the rest of the pot is growth
	Employer int    `json:"employer"`
	Years    int    `json:"years"`  // paydays so far; each counts as a year for the pot
	Growth   int    `json:"growth"` // percent, in the latest year
	News     string `json:"news,omitempty"`
	// In The Good Life: what it pays each payday, and what the same years would have paid with an earlier or a later start.
	Paid       int `json:"paid,omitempty"`
	Waited     int `json:"waited,omitempty"` // paydays that went by before the first contribution
	Sooner     int `json:"sooner,omitempty"`
	SoonerCost int `json:"soonerCost,omitempty"`
	Later      int `json:"later,omitempty"`
}

// CashMove is one change to a player's cash and what it was for.
type CashMove struct {
	Change int    `json:"change"`
	Why    string `json:"why"`
	Toward string `json:"toward,omitempty"` // moneyCover or moneyLoan, where it was found only to meet the change after it
}

// Missed is what happened while a player was away, for them to read when they are back. It stays until they next roll,
// in a later turn than the one they came back in.
type Missed struct {
	Turns  int      `json:"turns"`  // rolls made for them
	Offers []string `json:"offers"` // passed on for them, by title: the first few
	Before int      `json:"before"` // their cash when they left
	After  int      `json:"after"`  // and when they came back

	Tax     int      `json:"tax,omitempty"`     // sent to the Ministry of Brown Envelopes for them
	VAT     bool     `json:"vat,omitempty"`     // registered for them
	More    int      `json:"more,omitempty"`    // offers passed on for them besides those
	Settled []string `json:"settled,omitempty"` // who took them to court, in cases that were settled for them

	reasons []CashMove     // why their cash changed, biggest first, once they are back. Only Mine sends it
	changes map[string]int // the same in full, by what it was for
	told    int            // how much there was to tell when they last came back
	backOn  int            // the turn that was in
}

type Player struct {
	ID          string     `json:"id"`
	Name        string     `json:"name"`
	Colour      string     `json:"colour"`
	Piece       string     `json:"piece"`
	Bot         bool       `json:"bot"`
	Connected   bool       `json:"connected"`
	Asleep      bool       `json:"asleep,omitempty"` // they have gone to bed: they are played for, and keep their place
	Still       bool       `json:"still,omitempty"`  // they are here but have not moved for two turns, so they are played for until they press something
	Street      *int       `json:"street,omitempty"` // where what they own is built, 0 to 5. Dealt in turn order at the start, and kept when others leave
	Ready       bool       `json:"ready,omitempty"`  // to start, in the lobby only; bots always are
	DreamID     string     `json:"dreamId"`
	Profession  string     `json:"profession"`
	Ring        string     `json:"ring"`
	Pos         int        `json:"pos"`
	Cash        int        `json:"cash"`
	CashMoves   []CashMove `json:"cashMoves"` // why it changed, newest last
	Salary      int        `json:"salary"`
	Tax         int        `json:"tax"`
	Living      int        `json:"living"`
	PerChild    int        `json:"perChild"`
	Children    int        `json:"children"`
	Home        int        `json:"home,omitempty"` // what the home they live in is worth, for the balance sheet and for the bank to lend against
	Loans       []Loan     `json:"loans"`
	Holdings    []Holding  `json:"holdings"`
	Stamps      []Stamp    `json:"stamps"`
	SkipTurns   int        `json:"skipTurns"`
	Rolled      int        `json:"rolled,omitempty"`  // the last turn on which they rolled for themselves, so had read what was new
	SkipWhy     string     `json:"skipWhy,omitempty"` // redundancy or freshStart, while there are turns to miss
	Haggled     bool       `json:"haggled,omitempty"` // they have made a seller an offer in this game
	BoostTurns  int        `json:"boostTurns"`
	Goodwill    int        `json:"goodwill,omitempty"` // gifts people have yet to remember, one for each answer that loses 4 or more once they have their dream
	OuterIncome int        `json:"outerIncome"`        // each payday in The Good Life: what everything they own pays, and their pension
	EscapedTurn int        `json:"escapedTurn"`
	Finances    Finances   `json:"finances"`
	Insurance   Insurance  `json:"insurance"`
	// What their mortgage and bank loan are priced at, in tenths of a percent, and how their last choice turned out.
	Rate     int         `json:"rate"`
	Fixed    bool        `json:"fixed"`
	LastDeal *DealResult `json:"lastDeal,omitempty"`
	tally    DealResult  // the same for the deals now running, kept back until they end
	Credit   Credit      `json:"credit"`
	// What the bank would lend against their home and properties today.
	Remortgages []Remortgage `json:"remortgages,omitempty"`
	buyer       *Card        // on their own turn, for the bank to value their properties by
	// What One Question Loans would lend them, and how earlier loans from it turned out. In The Good Life, only the second.
	Dear   *Dear     `json:"dear,omitempty"`
	lately bankShare // the bank's latest loan to them, in case the rest of it comes from One Question Loans

	Pension Pension `json:"pension"`
	years   []pensionYear

	Residency *Residency `json:"residency,omitempty"` // the hotel they are living in
	PastStay  *Residency `json:"pastStay,omitempty"`  // the last one they left

	Partner   *Partner `json:"partner,omitempty"`   // whoever they are seeing or have married
	Style     string   `json:"style"`               // the public figure they would make, as they have played so far
	Fame      *Fame    `json:"fame,omitempty"`      // what people make of them, from the day they arrive in The Good Life
	DreamTurn int      `json:"dreamTurn,omitempty"` // when they bought their dream, or 0. Being known and having a dream are two things

	DreamLife *DreamLife `json:"dreamLife,omitempty"` // what their dream does for them, from the day they buy it

	Relying []Relying `json:"relying"`        // who is counting on them, and why
	Next    *Next     `json:"next,omitempty"` // who would bring the next problem

	// In The Good Life. Scale is the highest payday they have had out here, which prices go by.
	Scale      int       `json:"scale,omitempty"`
	Owing      int       `json:"owing,omitempty"`    // to come out of their next payday
	Cover      bool      `json:"cover,omitempty"`    // paid up, and halves the next overrun or award
	Reserved   int       `json:"reserved,omitempty"` // put down on their dream, and part of its price
	Builder    bool      `json:"builder,omitempty"`  // their next works cannot overrun
	Standing   *Standing `json:"standing,omitempty"`
	Grounds    []Ground  `json:"grounds,omitempty"`    // for a lawsuit, oldest first
	Gifts      []Gift    `json:"gifts,omitempty"`      // sent to them, oldest first
	Carried    *Carried  `json:"carried,omitempty"`    // what came with them, on the turn they arrive
	LastChoice string    `json:"lastChoice,omitempty"` // running, handed or given: what becomes of what they built
	Resting    bool      `json:"resting,omitempty"`    // while the table plays on, somebody who did not say yes to that. They are played for
	Hobby      *Hobby    `json:"hobby,omitempty"`
	HobbyNews  string    `json:"hobbyNews,omitempty"` // the latest of its story, until they next roll
	Learnt     []Learnt  `json:"learnt,omitempty"`    // from hobbies, to be used once
	Car        *Car      `json:"car,omitempty"`       // in The Grind, once there is something to say about it
	Ministry   *Ministry `json:"ministry,omitempty"`  // in The Grind, from the first income that nobody has taxed
	Taxes      *Taxes    `json:"taxes,omitempty"`     // in The Good Life

	Giving []GiftOffer `json:"giving,omitempty"` // what they may send today, and to whom

	mine  Mine     // for their eyes only
	quiet []string // the cards they got away with in public, for now or for good

	numbered int // things of theirs that nobody else is told of. See ownID

	tight      tight    // a hard month, which is told to nobody else
	hobbiesMet []string // that they have been asked along to

	wheels wheels // what the engine keeps back about their car
	post   post   // and about their letters from the Ministry

	letterbox letterbox // those letters, for their eyes only
	chose     choices   // what the judge has seen

	VAT  *VAT `json:"vat,omitempty"` // in The Grind, while they own a business that trades
	till till // and what the engine keeps back about it

	Building *Building `json:"building,omitempty"` // in The Good Life, what the next part of a landmark would take
	backing  backing   // where their last money stands, for their eyes only

	jobs       jobs     // what they have done up, and who it touched
	kindness   kindness // what they have sent and kept
	lastNews   int      // what the last news of a business that could move up was. See newsFor
	sinceTreat int      // turns in The Grind since they were last offered an outing
	shaken     int      // paydays until losing their job would cost them the whole of it again

	casinoWait int // turns until they may be asked to the casino again
	taxWait    int // the same, for anything about tax

	Comebacks []Comeback `json:"comebacks,omitempty"` // from their real losses, open or made

	timesBroke int  // fresh starts so far
	toTheStart bool // of The Grind, once this turn is over
	past       past

	unaware bool // of what brings points, for a bot in a simulation

	Contract *Contract `json:"contract,omitempty"` // with another country
	RowBill  *RowBill  `json:"rowBill,omitempty"`  // still to pay for the trouble that came of one

	Honour  *Honour `json:"honour,omitempty"`
	honours honours

	dinner dinner // a table in the sky

	Craze  *Craze  `json:"craze,omitempty"` // their fifteen minutes of fame, once the first card has come
	Missed *Missed `json:"missed,omitempty"`

	trades  trades
	bedtime int // the turn in which the log last said that they had gone

	habits habits // this turn's, for the bank to judge at the start of the next
	deeds  deeds  // this game's, for the public to judge once they have their dream

	letters  map[string]string // what became of the letter from each group
	landings int               // since they got their dream. See meetPublic
	faced    []string          // problems they have had
	turnsHad []string          // groups that have brought one, until all have
	metWorld bool              // they have had the problem that comes with the event
}

// DreamLife is what a dream does for whoever has it. None of it counts as something they own.
type DreamLife struct {
	Paydays int         `json:"paydays"`           // since they bought it
	Pays    int         `json:"pays,omitempty"`    // at each payday for now, or what it costs. Part of their finances, and never of OuterIncome
	PaysFor string      `json:"paysFor,omitempty"` // what that is for
	Money   int         `json:"money,omitempty"`   // so far: brought in, or not spent
	Points  int         `json:"points,omitempty"`  // so far, on their reputation
	News    string      `json:"news,omitempty"`    // until they next roll
	Did     []DreamDeed `json:"did"`               // the last few things, newest last
	Soon    []DreamSoon `json:"soon"`              // what is still to come: first whatever waits until it is needed, then the soonest

	effects      []dreamEffect
	left, told   []int // for each of those: how often it can still help, and how often it has been told
	calls        []int // those waiting for a card
	been         int   // stamps it has seen
	floor        int   // their reputation on the day
	halved, shut bool  // what it earns
	acts         int   // so far, for the tests to count
}

type DreamDeed struct {
	Turn   int    `json:"turn"`
	Text   string `json:"text"`
	Money  int    `json:"money,omitempty"`
	Points int    `json:"points,omitempty"`
}

type DreamSoon struct {
	In   int    `json:"in,omitempty"`   // paydays away. Without it, it waits until it is needed
	Left int    `json:"left,omitempty"` // how often, where that is counted
	Text string `json:"text"`
}

// Mine is what the engine reckons for one player and nobody else. It goes out in their Private, and nothing in here may be put in Public.
type Mine struct {
	Evidence map[string]string `json:"evidence,omitempty"` // what they kept, by the id of the grounds or the case
	Hidden   *Hidden           `json:"hidden,omitempty"`   // what they have not told the Ministry
	Secrets  []Secret          `json:"secrets,omitempty"`  // everything of theirs that may come out as the game ends
	Arrival  string            `json:"arrival,omitempty"`  // on arriving in The Good Life, what they brought that nobody else knows about
	Sleeping *Sleeping         `json:"sleeping,omitempty"`
	Reasons  []CashMove        `json:"reasons,omitempty"` // why their cash changed while they were away, biggest first, once they are back
	Letters  int               `json:"letters,omitempty"` // goes up whenever their letters from the Ministry change. The letters are sent when asked for
	Backing  *Backing          `json:"backing,omitempty"` // their last money, from the moment they are asked about it until the quarters open
	Chose    *Choosing         `json:"chose,omitempty"`   // how well they chose, once the result is fixed. Nothing hints at it before
	Honours  *HonourNews       `json:"honours,omitempty"`
	Dinner   *DinnerNews       `json:"dinner,omitempty"`
}

// HonourNews is what has passed between a player and the Cabinet Office, which the table hears of only if they accept.
type HonourNews struct {
	Letter *OfferLetter `json:"letter,omitempty"` // until it is answered with "answerHonour". No turn is needed for that
	Near   string       `json:"near,omitempty"`   // a hint that one may come
	Reply  string       `json:"reply,omitempty"`  // what came of their answer, until their next turn
}

// OfferLetter offers a knighthood. The answers are to accept as Sir, as Dame or without a title, or to decline.
type OfferLetter struct {
	Title   string   `json:"title"`
	Body    string   `json:"body"`
	Answers []string `json:"answers"`
}

// DinnerNews is an invitation to a table in the sky, which the others hear of only if it is accepted.
type DinnerNews struct {
	Invitation *DinnerInvitation `json:"invitation,omitempty"` // until it is answered with "answerInvitation", or lapses
	Table      *DinnerTable      `json:"table,omitempty"`      // from then until "answerDinner", or until it lapses
	Reply      *DinnerReply      `json:"reply,omitempty"`      // what came of either, until their next turn begins
}

type DinnerInvitation struct {
	ID      string   `json:"id"` // "dinner-" and the number of the turn it came on. The same for the table that follows
	Title   string   `json:"title"`
	Body    string   `json:"body"`
	Answers []string `json:"answers"` // accept, decline
}

type DinnerTable struct {
	ID    string       `json:"id"`
	Title string       `json:"title"`
	Body  string       `json:"body"`
	Seats []DinnerSeat `json:"seats"` // always three
}

type DinnerSeat struct {
	Label string `json:"label"`
	Cost  int    `json:"cost,omitempty"` // what it takes for certain
}

type DinnerReply struct {
	ID   string `json:"id"`
	Kind string `json:"kind"` // declined, lapsed, missed or dined
	Text string `json:"text"`
	Cash int    `json:"cash,omitempty"` // below zero for what they paid
	Name int    `json:"name,omitempty"` // what it did to their reputation
}

// Honour is a knighthood that somebody has accepted. Their name has the title in it already.
type Honour struct {
	Title string `json:"title,omitempty"` // Sir or Dame, or nothing for somebody who would rather not use one
	Turn  int    `json:"turn"`
}

// Choosing is how well somebody chose in one game, apart from how lucky they were. It never touches the points.
type Choosing struct {
	ID     string       `json:"id"`              // random, for this player in this game, so that no page keeps it twice
	Score  *int         `json:"score,omitempty"` // 0 to 100, or nothing with too few choices to go by
	Judged int          `json:"judged"`          // choices that counted
	Enough int          `json:"enough"`          // how many it takes for a score
	Kinds  []ChoiceKind `json:"kinds"`           // only those with something in them
	Best   []Choice     `json:"best"`            // at most three of each, best or worst first
	Worst  []Choice     `json:"worst"`
	Clues  *CluesRead   `json:"clues,omitempty"` // which are no part of the score
	Luck   string       `json:"luck,omitempty"`  // a sentence, once there is a score
}

// ChoiceKind adds up one kind of choice. The score is 100 less the percentage of the stake that was lost, so that games can be added together.
type ChoiceKind struct {
	Kind   string `json:"kind"` // deal, haggle, stranger, repair, letter or return
	Judged int    `json:"judged"`
	Stake  int    `json:"stake"` // in hundredths of a payday
	Lost   int    `json:"lost"`  // of that
}

// Choice is one that somebody made, for the lists. It never says what the best one was.
type Choice struct {
	Kind  string `json:"kind"`
	Round int    `json:"round"`
	Title string `json:"title"` // of the card
	Chose string `json:"chose"` // what they did, in words
	Mark  string `json:"mark"`  // good or poor
	Paid  bool   `json:"paid"`  // whether it went well
	Words string `json:"words"` // what to say about it
}

// CluesRead is how many cards whose words gave them away somebody read rightly.
type CluesRead struct {
	Spotted int `json:"spotted"`
	Of      int `json:"of"`
}

// Backing is what somebody's last money comes to and, once they have chosen, which quarter it stands behind.
type Backing struct {
	Amount   int `json:"amount"`
	Strength int `json:"strength"` // what it counts as, beside what their things in one quarter pay each payday
	Quarter  int `json:"quarter,omitempty"`
}

// Building is what a player's next part of a landmark would take today.
type Building struct {
	Cost   int `json:"cost"`
	Bought int `json:"bought"`
	Most   int `json:"most"`           // that anybody may have
	From   int `json:"from,omitempty"` // the first round in which they may buy again, while they have to wait
}

// Secret is something that may cost its owner points once the game is over. Whether it will is never said, since the engine may know already.
type Secret struct {
	Kind  string `json:"kind"`  // tax, scheme or answer
	Title string `json:"title"` // of the card it came from
}

// Sleeping is a month that somebody could not pay for, and what they did about it. The table sees none of this. Going home is the action
// "goHome", with 0 to go and 1 to ask for help.
type Sleeping struct {
	Question *HomeQuestion `json:"question,omitempty"` // in place of the card on the table, and answered with "answer"
	InCar    bool          `json:"inCar,omitempty"`
	Home     int           `json:"home"`   // what it costs each month
	Costs    int           `json:"costs"`  // what living in the car costs
	GoHome   int           `json:"goHome"` // what going back would cost today
	Paydays  int           `json:"paydays"`
	Left     int           `json:"left"` // paydays until it is over
	Saved    int           `json:"saved"`
	Cost     int           `json:"cost"`           // of what went wrong
	Help     int           `json:"help,omitempty"` // paydays to come at half
	News     string        `json:"news,omitempty"` // until they next roll
}

type HomeQuestion struct {
	Title string `json:"title"`
	Body  string `json:"body"`
	Mending
}

// Hidden is what a player has not declared, and what owning up with the action "tellMinistry" would cost today.
type Hidden struct {
	Things   []string `json:"things"` // the cards it came from
	Tax      int      `json:"tax"`
	Interest int      `json:"interest"`
	Penalty  int      `json:"penalty"`
	Total    int      `json:"total"`
	Later    int      `json:"later"`            // what it would come to if the Ministry found it now
	Asking   bool     `json:"asking,omitempty"` // it has written, and finds it at their next payday
	Named    bool     `json:"named,omitempty"`  // it is so much that being found would be made public

	Points      int `json:"points,omitempty"` // off their reputation for telling it today
	LaterPoints int `json:"laterPoints"`      // and for being found
}

// Standing is what a player's name does for them, and against them.
type Standing struct {
	Name  string   `json:"name"` // doubted, known or trusted
	Lines []string `json:"lines"`
}

// Carried is how somebody arrived in The Good Life.
type Carried struct {
	Paid    int      `json:"paid"`    // the first payday
	Cleared int      `json:"cleared"` // of loans, out of it
	Loans   []string `json:"loans"`   // by name

	Tax int    `json:"tax,omitempty"` // settled on the way in, out of what was set aside and then the first payday
	Car string `json:"car,omitempty"` // how the story of one that ticked ended
	VAT string `json:"vat,omitempty"` // how it ended for somebody who registered late. What a split hides is in Mine
}

// Ground is something another player did that this one could take to court.
type Ground struct {
	ID   string `json:"id"`
	Kind string `json:"kind"` // works, staff, stay or unpaid
	ByID string `json:"byId"`
	What string `json:"what"`
	Harm int    `json:"harm"` // what it lost them
	Left int    `json:"left"` // turns of theirs to decide in
	Seen string `json:"seen"` // the fact that everybody knows
	Fee  int    `json:"fee"`
	Win  int    `json:"win"`  // what winning would bring them, with the fee back
	Lose int    `json:"lose"` // what losing would cost them besides the fee

	Waits bool `json:"waits,omitempty"` // nothing can be done about it today, and its clock has stopped
}

// Suit is a case in court. What either side kept is in their own Mine until it is heard.
type Suit struct {
	ID      string       `json:"id"` // that of the grounds it came from
	Kind    string       `json:"kind"`
	FromID  string       `json:"fromId"`
	ToID    string       `json:"toId"`
	What    string       `json:"what"`
	Harm    int          `json:"harm"`
	Fee     int          `json:"fee"`
	Seen    string       `json:"seen"`
	Settle  int          `json:"settle"` // what each answer costs
	Sorry   int          `json:"sorry"`
	Costs   int          `json:"costs"`
	Lose    int          `json:"lose"`  // what losing would cost whoever was sued besides those costs. Only they are told what cover takes off it
	Phase   string       `json:"phase"` // served, fighting or over
	Outcome *SuitOutcome `json:"outcome,omitempty"`

	bare int // Lose, before any cover
}

type SuitOutcome struct {
	Result  string       `json:"result"`           // settled, sorry, or won or lost by whoever sued
	Chance  int          `json:"chance,omitempty"` // percent that they would win, if it was heard
	Paid    int          `json:"paid"`             // from one side to the other; below zero, to whoever was sued
	Facts   []SuitFact   `json:"facts"`
	Changes []NameChange `json:"changes"`
	Line    string       `json:"line"`

	cover string // what Line says of the cover of whoever was sued, which is for them alone
}

type SuitFact struct {
	KeptBy string `json:"keptBy"` // everybody, from or to
	Text   string `json:"text"`
	Helps  string `json:"helps"` // from or to
}

type NameChange struct {
	PlayerID string `json:"playerId"`
	Change   int    `json:"change"`
}

// Gift is from one player to another. It is never money.
type Gift struct {
	ID       string `json:"id"`
	FromID   string `json:"fromId"`
	Kind     string `json:"kind"` // weekend, builder, garden or seat
	Note     string `json:"note"`
	Place    *Place `json:"place,omitempty"`    // for a weekend
	Ornament string `json:"ornament,omitempty"` // for the garden, by id
	Answered string `json:"answered,omitempty"` // kept or returned
}

// GiftOffer is something a player may send to another today. A weekend may be at any place they have been to and the other has not.
type GiftOffer struct {
	ToID string `json:"toId"`
	Kind string `json:"kind"`
	Cost int    `json:"cost"`
}

// Car is the one a player drives to work.
type Car struct {
	Ticking bool   `json:"ticking,omitempty"`
	Lesson  string `json:"lesson,omitempty"` // once its story is over
}

// Hobby is what a player does for its own sake. Giving it up is the action "giveUp".
type Hobby struct {
	ID      string `json:"id"`
	Name    string `json:"name"`
	Monthly int    `json:"monthly"`          // part of their expenses, but nothing in The Good Life
	Saves   int    `json:"saves,omitempty"`  // taken off their expenses
	Brings  int    `json:"brings,omitempty"` // each payday. It does not count towards leaving The Grind
	Sells   int    `json:"sells,omitempty"`  // what giving it up brings in, besides the kit
	Kit     int    `json:"kit,omitempty"`    // what they paid for it
	Spent   int    `json:"spent"`
	Paydays int    `json:"paydays"`
	Missed  int    `json:"missed,omitempty"` // for want of money
	Done    bool   `json:"done,omitempty"`
	Gives   string `json:"gives"`

	waits bool // this payday
}

// Learnt is something a hobby left a player with.
type Learnt struct {
	Kind string `json:"kind"` // friends, eye, meeting, pot or wings
	Text string `json:"text"`
}

// Ministry is what a player and the Ministry of Brown Envelopes have between them. Tax on their wages is taken before they see it, and is
// Player.Tax. This is the tax on everything else.
type Ministry struct {
	Untaxed int         `json:"untaxed"` // what their properties and businesses have paid since the last return
	Free    int         `json:"free"`    // how much of that nobody taxes
	Rate    int         `json:"rate"`    // percent, on the rest
	ToCome  int         `json:"toCome"`
	Pot     int         `json:"pot"`            // set aside for it, and no part of Cash
	Saving  bool        `json:"saving"`         // whether each payday adds to that
	DueIn   int         `json:"dueIn"`          // paydays until the next return
	Due     int         `json:"due,omitempty"`  // tax on a return that is asked for once the card on the table is done
	News    *TaxNews    `json:"news,omitempty"` // a letter that wants nothing today, until they next roll
	Late    *LateReturn `json:"late,omitempty"`

	share     int  // of what they are paying off in instalments, that goes each payday
	announced bool // whether they have been told that the next return is due
}

type TaxNews struct {
	Title   string   `json:"title"`
	Body    string   `json:"body"`
	Stamp   string   `json:"stamp,omitempty"`   // paid or late
	Figures *Figures `json:"figures,omitempty"` // those its words mention
}

// Figures are the sums in a letter. One that is nothing is left out.
type Figures struct {
	Tax      int `json:"tax,omitempty"`
	VAT      int `json:"vat,omitempty"`
	Fines    int `json:"fines,omitempty"`
	Interest int `json:"interest,omitempty"`
	Penalty  int `json:"penalty,omitempty"`
	Total    int `json:"total,omitempty"` // where there is more than one
}

// Letters is every letter from the Ministry that a player has kept, newest first. Only they are sent it, when they ask.
type Letters struct {
	Letters []Letter `json:"letters"`
	Older   int      `json:"older,omitempty"` // that were not kept
}

// Letter is one of them. Its stamp says how it was answered, and stays as it was: what came of it later is in later letters.
type Letter struct {
	No      int      `json:"no"` // in the order they came, from 1
	Round   int      `json:"round"`
	Title   string   `json:"title"`
	Body    string   `json:"body"`
	Stamp   string   `json:"stamp,omitempty"`
	Return  *Return  `json:"return,omitempty"`
	Figures *Figures `json:"figures,omitempty"`
	Cost    int      `json:"cost,omitempty"`  // what it took
	Gain    int      `json:"gain,omitempty"`  // or brought
	False   bool     `json:"false,omitempty"` // only once that has come out
}

// LateReturn is one that was put off. It can be sent before any roll, with the action "sendReturn", and costs more at every payday.
type LateReturn struct {
	Tax      int `json:"tax"`
	Fines    int `json:"fines"`
	Interest int `json:"interest"`
	Monthly  int `json:"monthly"` // each payday, if it were paid in instalments
	Next     int `json:"next"`    // what the next payday would add
	Left     int `json:"left"`    // paydays until the Ministry collects it
}

// Return is what a tax return comes to. The answers are in the Tax of the same card.
type Return struct {
	Untaxed int `json:"untaxed"`
	Free    int `json:"free"`
	Rate    int `json:"rate"`
	Tax     int `json:"tax"`
	Pot     int `json:"pot"`     // set aside, and used first
	Monthly int `json:"monthly"` // each payday, if they asked for time
	Fine    int `json:"fine"`    // at once, for putting it off
}

// VAT is what a player's businesses take in together, which decides whether they have to register, and where they stand with it.
type VAT struct {
	Turnover   int      `json:"turnover"` // a year, of all of them
	Line       int      `json:"line"`     // past which they have to register
	Trades     []Trade  `json:"trades"`   // one for each business
	Registered bool     `json:"registered,omitempty"`
	Small      int      `json:"small,omitempty"` // paydays in which nothing they own grows, by choice
	Split      bool     `json:"split,omitempty"` // in two, on paper
	Late       *LateVAT `json:"late,omitempty"`
	InTill     int      `json:"inTill,omitempty"` // each payday, VAT that nobody has sent on. It is in no figure in Finances
	News       *TaxNews `json:"news,omitempty"`   // until they next roll
}

// Trade is one business. On a card, it is what saying yes would bring.
type Trade struct {
	HoldingID string `json:"holdingId,omitempty"`
	Turnover  int    `json:"turnover"`        // a year
	Customers string `json:"customers"`       // public, business or zero
	Total     int    `json:"total,omitempty"` // with everything else they trade in
	Takes     int    `json:"takes,omitempty"` // each month, from somebody registered. From anybody in the drawer or split, what would not count as theirs
}

// LateVAT is owed by somebody who should have registered by now. It can be put right before any roll, with the action "registerVat".
type LateVAT struct {
	Owed    int `json:"owed"`
	Penalty int `json:"penalty"` // if they say so before the Ministry asks
	Monthly int `json:"monthly"` // each payday, if it were all paid over time
	Next    int `json:"next"`    // what the next payday would add
	Left    int `json:"left"`    // paydays until the Ministry asks
}

// Taxes is what the Ministry of Brown Envelopes has on somebody in The Good Life. Their paydays come after tax, and this is the rest.
type Taxes struct {
	Free      int      `json:"free"`             // of what they gain by selling this year, not taxed
	Losses    int      `json:"losses,omitempty"` // from earlier sales, to set against later gains
	Rate      int      `json:"rate"`             // percent, on the rest
	Lower     int      `json:"lower,omitempty"`  // gains on long owned businesses still to be taxed at LowerRate, once they have claimed that
	LowerRate int      `json:"lowerRate"`
	Saves     int      `json:"saves,omitempty"` // on each payday for now, by ordinary planning. It is part of their finances
	News      *TaxNews `json:"news,omitempty"`  // a letter that wants nothing today, until they next roll

	Abroad *Abroad `json:"abroad,omitempty"`

	paydays int      // since they arrived
	met     []string // what they have been offered or sent, by id
	plans   []savingPlan
	schemes []taxScheme
	joined  int // schemes, in all
	secrets []secret
	hid     int  // of those, in all
	asking  bool // about them. It is a private letter
	press   bool // has a question about their moving abroad
}

// Abroad is living somewhere else, for somebody who has moved there. Coming home is the action "comeHome".
type Abroad struct {
	Place  string `json:"place"`
	Costs  int    `json:"costs"`  // each payday. This and Brings are part of their finances
	Brings int    `json:"brings"` // each payday, by less tax on businesses and shares
	Days   int    `json:"days"`   // spent in Britain this year
	Limit  int    `json:"limit"`  // one more than this, and they count as living there
	Left   int    `json:"left"`   // paydays until they may come home owing nothing
	Due    int    `json:"due"`    // what they would owe if they came home today
	Year   int    `json:"year"`   // paydays until the days start again from none

	ThisYear int `json:"thisYear,omitempty"` // tax not paid on what they sold this year, which is owed after too many days, however long they have been away
	Suite    int `json:"suite,omitempty"`    // days that each payday uses, while they live in a hotel in Britain
}

// SaleTax is what selling something comes to, for its owner to see before they choose.
type SaleTax struct {
	Gain int `json:"gain"` // over what it counts as having cost. Below zero, a loss
	Free int `json:"free"` // of that, not taxed: this year's allowance, and earlier losses
	Tax  int `json:"tax"`
	Net  int `json:"net"`            // what is left for them
	Away int `json:"away,omitempty"` // for somebody who lives abroad, what the tax would have been, and will be if they come home too soon

	Never bool `json:"never,omitempty"` // they bought it since they moved abroad, so it is not taxed whatever they do
}

// Relying is a group of people who count on a player because of something they did.
type Relying struct {
	Group   string `json:"group"`
	Name    string `json:"name"`
	Size    int    `json:"size"` // 0 to 3. Putting a problem right costs two paydays for each
	Why     string `json:"why"`
	Eased   string `json:"eased,omitempty"`  // what they did to prepare, which made it a size smaller
	Advice  string `json:"advice,omitempty"` // or how to prepare, or how they could have
	Left    bool   `json:"left,omitempty"`   // they left a letter that was true
	Settled bool   `json:"settled,omitempty"`

	capped bool // it was as big as it could be before they left the letter
}

// Next is who is first in line. In is how many landings away their problem is, or 0 for somebody who has no dream yet.
type Next struct {
	Group string `json:"group"`
	Name  string `json:"name"`
	Size  int    `json:"size"`
	In    int    `json:"in"`
	Cost  int    `json:"cost,omitempty"` // what putting it all right would take today, once they are in The Good Life
}

// Credit is what the bank makes of a player. The score sets what their bank loan costs.
type Credit struct {
	Score   int    `json:"score"`
	Saved   int    `json:"saved"`   // against a middling score, on every payday so far; negative is what it has cost
	Proven  bool   `json:"proven"`  // has met a payday while owing the bank
	Cooling int    `json:"cooling"` // own turns until another loan would no longer look worrying
	Marks   []Mark `json:"marks"`   // why the score moved, newest last
}

type Mark struct {
	Turn   int    `json:"turn"`
	Change int    `json:"change"`
	Why    string `json:"why"`
}

// Dear is One Question Loans, which lends whatever the bank will not. Its loan is among the player's other loans, with the id "dear".
type Dear struct {
	Limit int        `json:"limit"` // the most it lends this player in all
	Room  int        `json:"room"`  // the most it would lend them now
	Price int        `json:"price"` // a month for each 1,000
	Now   *DearLoan  `json:"now,omitempty"`
	Past  []DearLoan `json:"past"` // newest last
}

// DearLoan is what a loan has cost so far and what came of it. Borrowing more before it is cleared adds to the same one. What it bought
// is followed after the loan has gone, for as long as the player is in The Grind.
type DearLoan struct {
	ID      string `json:"id"`
	Turn    int    `json:"turn"` // when it was taken out or, once it is over, when it ended
	Lent    int    `json:"lent"`
	Cost    int    `json:"cost"`    // paid for it so far, besides the loan itself
	Paydays int    `json:"paydays"` // on which that was paid
	// Lent by the bank for the same thing, and paid for that until this loan has ended and the thing has gone.
	Bank     int      `json:"bank,omitempty"`
	BankCost int      `json:"bankCost,omitempty"`
	Bought   []string `json:"bought"`          // from the cards it was taken out for: properties, businesses and shares
	Brought  int      `json:"brought"`         // paid by those so far and, for any sold or lost, what that made or cost
	Lost     int      `json:"lost,omitempty"`  // the part of that put into whatever went in a fresh start
	Sold     bool     `json:"sold,omitempty"`  // none of those is left: sold, closed down or gone in a fresh start
	Ended    string   `json:"ended,omitempty"` // repaid, left or freshStart

	bankOwed  int    // of what the bank lent
	card      string // the latest it was taken out for
	purchases []purchase
}

type Card struct {
	ID       string `json:"id"`
	Kind     string `json:"kind"`
	Title    string `json:"title"`
	Body     string `json:"body"`
	Place    *Place `json:"place,omitempty"`
	Cost     int    `json:"cost,omitempty"`
	Class    string `json:"class,omitempty"`
	Price    int    `json:"price,omitempty"`
	Worth    int    `json:"worth,omitempty"`
	Mortgage int    `json:"mortgage,omitempty"`
	Cashflow int    `json:"cashflow,omitempty"`
	Month    *Month `json:"month,omitempty"` // what Cashflow is made of, for a property, a business or a stake in a hotel to buy
	Low      int    `json:"low,omitempty"`
	High     int    `json:"high,omitempty"`
	Mult     int    `json:"mult,omitempty"`
	OwnerID  string `json:"ownerId,omitempty"`
	Taken    bool   `json:"taken,omitempty"`
	// For company cards: which business, what happens to it, the stage that leaves it at, and any cash it brings in.
	About     string `json:"about,omitempty"`
	HoldingID string `json:"holdingId,omitempty"`
	Effect    string `json:"effect,omitempty"`
	Stage     int    `json:"stage,omitempty"`
	Gain      int    `json:"gain,omitempty"`
	Covered   int    `json:"covered,omitempty"` // how much of a compulsory cost insurance paid
	Gift      int    `json:"gift,omitempty"`    // what a cause would get, where Cost is after tax relief
	// For properties and businesses: a clue to the seller, the prices a player may try, how that went and, only once the deal is
	// settled, the least the seller would have taken.
	Seller string  `json:"seller,omitempty"`
	Offers []int   `json:"offers,omitempty"`
	Haggle *Haggle `json:"haggle,omitempty"`
	Floor  int     `json:"floor,omitempty"`

	Approach *Approach `json:"approach,omitempty"`

	Residency *Residency `json:"residency,omitempty"`

	Partner   *Partner   `json:"partner,omitempty"` // on a meeting
	Publicity *Publicity `json:"publicity,omitempty"`

	Lifts *Lift `json:"lifts,omitempty"` // whose problem would grow if the player said yes

	Craze *CrazeCard `json:"craze,omitempty"`
	Saved int        `json:"saved,omitempty"` // what the legacy took off this bill, which Cost already leaves out, or off a letter that was put right

	Sayso    bool  `json:"sayso,omitempty"`    // the figures are only the seller's word
	Quarters []int `json:"quarters,omitempty"` // on a big deal: the one it would stand in, and the next one round. "buy" says which with its option, 0 or 1

	Snag   string      `json:"snag,omitempty"`   // what was wrong with it, sent only once it is bought
	Repair *Mending    `json:"repair,omitempty"` // of what HoldingID names
	Ways   []Way       `json:"ways,omitempty"`   // for a business that could grow
	Casino *CasinoCard `json:"casino,omitempty"`
	Car    *Mending    `json:"car,omitempty"`
	Hobby  *HobbyCard  `json:"hobby,omitempty"`
	Favour *Mending    `json:"favour,omitempty"` // something their dream asks
	Row    *RowCard    `json:"row,omitempty"`
	Help   string      `json:"help,omitempty"` // what their dream has done about this card

	From  string `json:"from,omitempty"`  // ministry, for a letter with its seal. Whether it is a real one is for its reader to judge. An adviser has none
	Stamp string `json:"stamp,omitempty"` // on such a letter: paid or late
	Aside string `json:"aside,omitempty"` // what somebody else has to say about it

	Tax    *Mending `json:"tax,omitempty"`    // a letter about tax that wants an answer
	Return *Return  `json:"return,omitempty"` // the figures, where that is a return
	Sale   *SaleTax `json:"sale,omitempty"`   // in The Good Life, what saying yes to a buyer or a float comes to after tax

	Days int `json:"days,omitempty"` // for somebody who lives abroad, how many of their days in Britain saying yes would use

	VAT   string `json:"vat,omitempty"`   // what it asks about VAT: early, near, due or, in The Good Life, squeeze
	Trade *Trade `json:"trade,omitempty"` // for a business to buy, or one that could grow, in The Grind

	home *Mending // whose words are only in Mine

	Reserve int `json:"reserve,omitempty"` // on a dream too dear today: what "buy" puts down on it. That does not make it Taken
}

// Mending is something that needs putting right, or anything else with a price on each answer. Its words are the only clue to how deep the trouble goes. It is answered with "answer".
type Mending struct {
	Answers []string        `json:"answers"`
	Costs   []int           `json:"costs"`
	Notes   []string        `json:"notes,omitempty"` // what each would mean, where a price does not say it
	Outcome *MendingOutcome `json:"outcome,omitempty"`
}

// HobbyCard asks somebody along. Its answers are to join, to join and buy everything, or not to.
type HobbyCard struct {
	Mending
	ID      string `json:"id"`
	Join    int    `json:"join"`
	Monthly int    `json:"monthly"`
	All     int    `json:"all"` // joining, and the five paydays it takes
	Kit     int    `json:"kit"`
	Gives   string `json:"gives"`
}

type MendingOutcome struct {
	Chosen int    `json:"chosen"` // -1 for not answering
	Result string `json:"result"` // mended, wasted or worse; for tax, sent, time, late or kept; for a hobby, joined or left; for a dream, done or left
	Text   string `json:"text"`
	Paid   int    `json:"paid,omitempty"`
}

// CasinoCard is an evening at the tables. The odds are true and shown before every bet.
type CasinoCard struct {
	Bets   []CasinoBet `json:"bets"`
	Stakes []int       `json:"stakes"`
	Spins  int         `json:"spins"` // left this evening
	Table  int         `json:"table"` // winnings left on it, which may be a stake too, and go home with the player
	Net    int         `json:"net"`   // so far this evening; below zero, lost
	Last   *CasinoSpin `json:"last,omitempty"`
	Lesson string      `json:"lesson,omitempty"` // on leaving

	Most int `json:"most"` // the most that this evening may still win. Nothing left is news, so it is always sent
}

type CasinoBet struct {
	Kind string `json:"kind"` // even, dozen or number
	In   int    `json:"in"`   // chances out of 37
	Pays int    `json:"pays"` // to 1
}

type CasinoSpin struct {
	Kind  string `json:"kind"`
	On    int    `json:"on"` // the number, the dozen from 1 to 3, or the half: 1 for 1 to 18, 2 for 19 to 36
	Stake int    `json:"stake"`
	Ball  int    `json:"ball"`
	Won   int    `json:"won"` // with the stake; 0 if it lost
}

// Partner is somebody a player has met, is seeing or has married. What they are really like stays with the engine until the wedding.
type Partner struct {
	Name    string   `json:"name"`
	Job     string   `json:"job"`
	Status  string   `json:"status"` // seeing or married
	Since   int      `json:"since"`
	Clues   []string `json:"clues"`   // what the player has noticed, oldest first
	Wedding int      `json:"wedding"` // what getting married would cost today
	// Once married: what they turned out to be like, and what they add to monthly expenses. Below zero, it saves.
	Truths  []string `json:"truths,omitempty"`
	Monthly int      `json:"monthly,omitempty"`

	character
}

// Publicity is a brush with the public. Which answer is best depends on the words of the card and on who is answering.
type Publicity struct {
	Answers []string `json:"answers"`
	Costs   []int    `json:"costs,omitempty"`   // of each answer, on a letter or a problem
	Problem *Problem `json:"problem,omitempty"` // on the same
	Struck  *int     `json:"struck,omitempty"`  // a wrong answer, crossed out by their dream. It cannot be given
	Absent  *int     `json:"absent,omitempty"`  // the answer that nobody is in, from the same
	Outcome *Outcome `json:"outcome,omitempty"`
}

// Problem is who a letter or a problem comes from, and why.
type Problem struct {
	Group string `json:"group"`
	Name  string `json:"name"`
	Size  int    `json:"size"`
	Why   string `json:"why"`
	Helps *int   `json:"helps,omitempty"` // the answer that also pays the other players, if there is one
	Note  string `json:"note,omitempty"`  // what to say about that
}

// Lift is a group that would become a bigger problem.
type Lift struct {
	Name string `json:"name"`
	Size int    `json:"size"`
}

// Outcome is how an answer went down, sent once the player has given it.
type Outcome struct {
	Chosen     int      `json:"chosen"` // -1 for saying nothing
	Change     int      `json:"change"`
	Reputation int      `json:"reputation"`
	Text       string   `json:"text"`
	Style      string   `json:"style,omitempty"` // how it sounded coming from this kind of public figure
	Notes      []string `json:"notes"`           // what else made it better or worse
	Lesson     string   `json:"lesson"`
	Paid       int      `json:"paid,omitempty"`    // for the answer
	Because    string   `json:"because,omitempty"` // why it came to them, and what made it bigger or smaller
}

// Fame is the reputation and public life of a player whom people know.
type Fame struct {
	Reputation int          `json:"reputation"` // 0 to 100
	Style      string       `json:"style"`
	Name       string       `json:"name"`  // of the style, for people
	About      string       `json:"about"` // what suits it
	Why        string       `json:"why"`
	Since      int          `json:"since"`
	News       *FameNews    `json:"news,omitempty"` // since their last turn
	Past       []Appearance `json:"past"`           // newest last

	manners  []string // of every answer so far
	met      []string // situations they have been in
	mistakes int
	due      []owed
}

type FameNews struct {
	Text   string `json:"text"`
	Change int    `json:"change"`
	About  string `json:"about,omitempty"` // the title of the card it was kept back on, if it was
}

type Appearance struct {
	Turn   int    `json:"turn"`
	Title  string `json:"title"`
	Change int    `json:"change"`
	Lesson string `json:"lesson"`
}

// Craze is a player's fifteen minutes of fame: the thing they are famous for, how long it has lasted and how it ended.
type Craze struct {
	Name    string      `json:"name"`
	Caption string      `json:"caption"`
	Minutes int         `json:"minutes"`           // 15, 30, 60, or 120 for good
	Left    int         `json:"left"`              // turns still to use
	Spoiled bool        `json:"spoiled,omitempty"` // they signed a bad offer
	Ended   string      `json:"ended,omitempty"`   // home, faded, kept, sold, given, righted or silent
	Mark    int         `json:"mark,omitempty"`    // off their reputation, from the day they arrive in The Good Life
	Past    []CrazeTurn `json:"past"`

	story crazeStory
	rung  int
	quiet string // what is being said, once they have signed a bad offer
}

type CrazeTurn struct {
	Title   string `json:"title"`
	Chose   string `json:"chose"`
	Doubled bool   `json:"doubled"`
}

// CrazeCard is one turn of fame. Nothing here says which answer doubles the time until one has been given.
type CrazeCard struct {
	Step    int           `json:"step"` // 1 to 4
	How     string        `json:"how"`  // the rule, or a hint; empty on the last card
	Ladder  []CrazeRung   `json:"ladder"`
	Answers []CrazeAnswer `json:"answers"`
	Outcome *CrazeOutcome `json:"outcome,omitempty"`
}

type CrazeRung struct {
	Minutes int    `json:"minutes"`
	Name    string `json:"name"`
	Worth   string `json:"worth"`
}

type CrazeAnswer struct {
	Label  string `json:"label"`
	Detail string `json:"detail"`
	Cash   int    `json:"cash"` // below zero, it costs
}

type CrazeOutcome struct {
	Chosen  int    `json:"chosen"` // -1 for not answering
	Before  int    `json:"before"` // the clock, and what it says now
	Minutes int    `json:"minutes"`
	Doubled bool   `json:"doubled"`
	Spoiled bool   `json:"spoiled,omitempty"`
	Text    string `json:"text"`
	Why     string `json:"why"`
	Ending  string `json:"ending,omitempty"` // the last word on something that never lasted
}

// Legacy is what somebody gave to the whole table. It outlives them leaving.
type Legacy struct {
	Name   string `json:"name"`
	Line   string `json:"line"`
	By     string `json:"by"`
	ByID   string `json:"byId"`
	Colour string `json:"colour"`
	Turn   int    `json:"turn"`
	Worth  int    `json:"worth"` // what it could have been sold for
	Saved  int    `json:"saved"` // so far, for everybody together. What it took off a letter from the Ministry is for its reader alone, and is not in here
}

// Residency is a long stay in a hotel: on offer on a card, under way, or over. The bill comes every payday, whatever the month leads to.
type Residency struct {
	Place   Place       `json:"place"`
	Nightly int         `json:"nightly"`
	Nights  int         `json:"nights"`        // a month
	Cost    int         `json:"cost"`          // a month
	Fee     int         `json:"fee,omitempty"` // what one useful introduction pays, in The Grind
	Longest int         `json:"longest"`       // months
	Months  []StayMonth `json:"months"`        // so far
	Spent   int         `json:"spent"`
	Brought int         `json:"brought"`
	// Once it is over.
	Ended  string `json:"ended,omitempty"` // left, full, broke or escaped
	Turn   int    `json:"turn,omitempty"`
	Lesson string `json:"lesson,omitempty"`

	useful bool
	lesson string
}

// StayMonth is what a month in a hotel led to, if anything.
type StayMonth struct {
	Text    string `json:"text"`
	Brought int    `json:"brought,omitempty"`
	Stamp   string `json:"stamp,omitempty"`
}

// Insurance is a player's cover: what is on offer until they roll, what they pay for, and how earlier cover turned out.
type Insurance struct {
	Quote    *Quote      `json:"quote"`
	Policies []Policy    `json:"policies"`
	Past     []PastCover `json:"past"` // newest last
}

// Quote reports the claims an insurer's last customers made between them, which hints at whether the premium is fair.
type Quote struct {
	Plan      string `json:"plan"`
	Name      string `json:"name"`
	About     string `json:"about"`
	Print     string `json:"print"`
	For       string `json:"for"`     // what it covers, in a word or two: "losing your job"
	Premium   int    `json:"premium"` // a month
	Months    int    `json:"months"`
	Excess    int    `json:"excess"`
	Limit     int    `json:"limit"` // the most it pays for one claim
	Loss      int    `json:"loss"`  // the biggest single cost it covers
	Typical   int    `json:"typical"`
	Claims    int    `json:"claims"`
	Customers int    `json:"customers"`
}

type Policy struct {
	ID      string `json:"id"`
	Plan    string `json:"plan"`
	Name    string `json:"name"`
	Print   string `json:"print"`
	Premium int    `json:"premium"`
	Excess  int    `json:"excess"`
	Limit   int    `json:"limit"`
	Live    bool   `json:"live"`   // cover starts at the first payday
	Months  int    `json:"months"` // of cover to come
	Left    int    `json:"left"`   // premiums still to pay
	Paid    int    `json:"paid"`
	Claimed int    `json:"claimed"`
}

// PastCover is how cover worked out, or how it would have if the player had taken it.
type PastCover struct {
	ID      string `json:"id"`
	Name    string `json:"name"`
	For     string `json:"for"` // as on the quote
	Taken   bool   `json:"taken"`
	Paid    int    `json:"paid"`
	Claimed int    `json:"claimed"`
	Turn    int    `json:"turn"` // when it ended
}

// Haggle is the one offer a player made on a deal, and the answer: yes, meet, firm or gone. The card holds any new price.
type Haggle struct {
	Asked   int    `json:"asked"`
	Offered int    `json:"offered"`
	Answer  string `json:"answer"`
	Reply   string `json:"reply"`
}

// Approach is an offer from a stranger, which may be genuine or a scam. Whether it is stays with the engine until the player
// has decided: before that the card holds only what anybody could notice, and nothing here says which clues are warning signs.
type Approach struct {
	Pays   int      `json:"pays"` // what they say you would get back
	Fee    int      `json:"fee"`  // to have it checked first
	Clues  []Clue   `json:"clues"`
	Check  *Finding `json:"check,omitempty"`
	Reveal *Reveal  `json:"reveal,omitempty"`
}

type Clue struct {
	Key  string `json:"key"`
	Text string `json:"text"`
}

// Finding is what a check turned up. It is usually right.
type Finding struct {
	Clean bool   `json:"clean"`
	Title string `json:"title"`
	Body  string `json:"body"`
}

// Reveal is what the offer really was, sent only once the player has decided.
type Reveal struct {
	Kind   string `json:"kind"` // scam, paid or flop
	Title  string `json:"title"`
	Body   string `json:"body"`
	Back   int    `json:"back"` // what saying yes brought back, or would have
	Signs  []Sign `json:"signs"`
	Misled string `json:"misled,omitempty"` // why the check was wrong, if it was
}

// Sign is a warning sign that was there to see, and what lay behind it.
type Sign struct {
	Key  string `json:"key"`
	Text string `json:"text"`
	Note string `json:"note"`
}

// Listing is a company anyone may invest in. Its reports are the only clue to how it will turn out.
type Listing struct {
	ID      string   `json:"id"`
	Name    string   `json:"name"`
	About   string   `json:"about"`
	Price   int      `json:"price"`
	Reports []Report `json:"reports"`
}

type Report struct {
	Title  string `json:"title"`
	Body   string `json:"body"`
	Price  int    `json:"price"`
	Sales  int    `json:"sales"`  // percent up or down
	Runway int    `json:"runway"` // months until its cash runs out
	Bosses int    `json:"bosses"` // with their own shares: -1 selling, 0 neither, 1 buying
}

// Ending is how a company's story finished, and what that meant for everyone who had held its shares.
type Ending struct {
	ID     string  `json:"id"`
	Name   string  `json:"name"`
	Kind   string  `json:"kind"`
	Title  string  `json:"title"`
	Body   string  `json:"body"`
	Price  int     `json:"price"`
	Turn   int     `json:"turn"` // the last one before it
	Stakes []Stake `json:"stakes"`
}

type Stake struct {
	PlayerID string `json:"playerId"`
	Kept     int    `json:"kept"` // shares still held at the end, and what they had cost
	Paid     int    `json:"paid"`
	Sold     int    `json:"sold"` // shares sold before it, and what they fetched
	Takings  int    `json:"takings"`
	Extra    int    `json:"extra,omitempty"` // how many more those sold would have become, had they come to The Good Life
}

type Roll struct {
	Seq      int    `json:"seq"`
	PlayerID string `json:"playerId"`
	Dice     []int  `json:"dice"`
	Ring     string `json:"ring"`
	From     int    `json:"from"`
	To       int    `json:"to"`
	// What compulsory costs along the way did besides taking cash.
	Borrowed   int         `json:"borrowed,omitempty"`
	FreshStart *FreshStart `json:"freshStart,omitempty"`
}

// FreshStart records what a player lost and kept when their money ran out.
type FreshStart struct {
	Sold    []string `json:"sold"`
	Cleared int      `json:"cleared"`        // from the bank and One Question Loans together
	Dear    int      `json:"dear,omitempty"` // the part of that owed to One Question Loans
	Cash    int      `json:"cash"`

	Job string `json:"job,omitempty"` // the second time and later, what they begin again as

	Pot int `json:"pot,omitempty"` // what they had set aside for tax, which went too
	Tax int `json:"tax,omitempty"` // written off: what was to come, late or being paid off
}

// Winner is kept apart from the players, so the result survives the winner leaving.
type Winner struct {
	Name    string  `json:"name"`
	DreamID string  `json:"dreamId"`
	Bought  bool    `json:"bought"` // whether they had their dream
	Stamps  []Stamp `json:"stamps"`
	Points  int     `json:"points"`
}

// Race is how long the table has chosen to play, and where the flag stands.
type Race struct {
	Length    string `json:"length"`    // short, normal or long
	HeadStart bool   `json:"headStart"` // everybody begins with two things that already pay them
	Flag      int    `json:"flag"`      // points that call the last lap, today
	Planted   int    `json:"planted"`   // and to begin with
	Walks     int    `json:"walks"`     // the first round in which it comes closer
	Rounds    int    `json:"rounds"`    // that the middle one of many games takes
	Round     int    `json:"round"`     // under way, from 1. In the lobby it is 0

	Minutes int      `json:"minutes,omitempty"` // to go, at the pace of this table, once it has played enough rounds to tell
	Second  bool     `json:"second,omitempty"`  // whoever has the turn is having their second of the round
	Worth   Worth    `json:"worth"`             // what brings points, so that no page has to know it
	Choices []Course `json:"choices,omitempty"` // in the lobby, what each length would mean for this table
}

// Course is one length that a table may choose, and what it comes to for as many as are sitting at it.
type Course struct {
	Length  string `json:"length"`
	Flag    int    `json:"flag"`
	Walks   int    `json:"walks"`
	Rounds  int    `json:"rounds"`  // in the middle one of many games between bots
	Minutes int    `json:"minutes"` // that so many rounds take, at a guess
}

// Worth is what there is to earn, in points. What a dream brings is in each player's score.
type Worth struct {
	Freedom  int   `json:"freedom"`
	Rungs    []int `json:"rungs"`    // what somebody's businesses, properties and hotels have to pay each payday
	Rung     int   `json:"rung"`     // for each of those
	NameFrom int   `json:"nameFrom"` // the reputation from which a name brings anything
	NameStep int   `json:"nameStep"`
	Name     int   `json:"name"` // for each full step above that

	Quarter    int `json:"quarter"`    // for each one somebody runs at the final count
	Part       int `json:"part"`       // of a landmark
	HonourFrom int `json:"honourFrom"` // the reputation that may bring a knighthood in a game of this length. That brings no points
	MoneyPer   int `json:"moneyPer"`   // how much of somebody's last money counts as one pound of what their things pay each payday
}

// Closing is the last lap: the round in which it was called is finished, and then everybody has one more turn, or AloneID has two. Reaching the flag begins it,
// or everybody agreeing to, or the flag having walked all the way. Nothing calls it off.
type Closing struct {
	Left  int    `json:"left"`           // rounds, counting this one
	Total int    `json:"total"`          // rounds from start to finish, counting the one it began in
	Why   string `json:"why"`            // flag, called or late
	Skip  bool   `json:"skip,omitempty"` // only one person is left, who may go straight to the end

	FirstID string `json:"firstId"`           // who reached the flag, even if they have since left; empty if nobody did
	AloneID string `json:"aloneId,omitempty"` // with two players, the other one, who has the last round alone
}

// Comeback is one from a real loss. Points are theirs once Back is true, and never before.
type Comeback struct {
	Kind   string `json:"kind"`           // business, case or broke
	Mark   int    `json:"mark,omitempty"` // what their things have to pay again, or where their reputation was
	Points int    `json:"points"`
	Back   bool   `json:"back,omitempty"`

	ref string // the case
}

// Score is a player's points by where they come from.
type Score struct {
	PlayerID   string `json:"playerId"`
	Name       string `json:"name"`
	Freedom    int    `json:"freedom"`
	Dream      int    `json:"dream"`
	DreamWorth int    `json:"dreamWorth"` // what their dream brings, whether or not they have it yet
	DreamTurn  int    `json:"dreamTurn,omitempty"`
	Reputation int    `json:"reputation"` // points for a name, which a bad one takes away
	Landmarks  int    `json:"lasting"`
	Empire     int    `json:"kept,omitempty"` // for what their businesses, properties and hotels pay
	Comebacks  int    `json:"comebacks,omitempty"`
	Total      int    `json:"total"`
	Style      string `json:"style,omitempty"`

	Pays   int `json:"pays,omitempty"`   // what those pay each payday, for how far it is to the next rung
	Coming int `json:"coming,omitempty"` // and what work that has been paid for will add. The final count takes it as done

	Quarters int `json:"quarters,omitempty"` // for those they run, at the final count only
	InHand   int `json:"inHand,omitempty"`   // what those would bring today. It is never in the total
}

// Quarter is a fourth of the outer ring. Whoever's things there pay the most runs it.
type Quarter struct {
	ID        int        `json:"id"` // 1 to 4
	Name      string     `json:"name"`
	RunnerID  string     `json:"runnerId,omitempty"` // nobody, where the first two are level or nothing there pays
	Strengths []Strength `json:"strengths"`          // strongest first, and only those above nought
}

// Strength is what somebody's things in one quarter pay each payday. Pages say it in those words.
type Strength struct {
	PlayerID string `json:"playerId"`
	Pays     int    `json:"pays"`            // with their money, once the quarter has been opened
	Money    int    `json:"money,omitempty"` // the part of that which their last money added
}

// Opened is a quarter as the final count opened it.
type Opened struct {
	ID        int        `json:"id"`
	WasID     string     `json:"wasId,omitempty"` // who ran it until then
	RunnerID  string     `json:"runnerId,omitempty"`
	Strengths []Strength `json:"strengths"`
	Order     []string   `json:"order"` // everybody after this one, best first
}

// Landmark is something the whole table can build. It keeps the names of those who paid, since players leave.
type Landmark struct {
	ID    string `json:"id"` // ferry, tram, lookout or workshop
	Name  string `json:"name"`
	Does  string `json:"does"` // for everybody, once it is finished
	Parts []Part `json:"parts"`
	Of    int    `json:"of"`
	Open  bool   `json:"open,omitempty"` // parts of it are for sale
	Done  int    `json:"done,omitempty"` // the turn on which it was finished

	words landmarkContent
}

type Part struct {
	PlayerID string `json:"playerId"`
	Name     string `json:"name"`
	Colour   string `json:"colour"`
}

// Placing is where somebody finished, and the source of points that did most for them, by its name in Score.
type Placing struct {
	PlayerID string `json:"playerId"`
	Place    int    `json:"place"` // shared by those that nothing tells apart
	By       string `json:"by"`

	Moments []Moment `json:"moments,omitempty"` // the best of their game, in the order they came
}

// Moment is something that happened to a player in front of everybody, worth telling once the game is over.
type Moment struct {
	Kind   string `json:"kind"` // out, dream, back, flag, climbed, court, deal, floated, payday or honour
	Round  int    `json:"round"`
	Amount int    `json:"amount,omitempty"` // of money or, for back and climbed, of points
	What   string `json:"what,omitempty"`   // the thing, the kind of loss or whoever lost the case
	From   int    `json:"from,omitempty"`   // for climbed, the place they were in
}

// Result is how the game ended. It is kept apart, so that playing on cannot change it.
type Result struct {
	WinnerIDs []string   `json:"winnerIds"` // more than one if they share it
	Scores    []Score    `json:"scores"`
	Decided   string     `json:"decided"` // the part of the score that settled it, by its name in Score; cash, or shared if nothing did; empty with nobody to beat
	Places    []Placing  `json:"places"`  // in the order of Scores
	Before    []string   `json:"before"`  // the order before any secret came out, best first
	Loose     []LooseEnd `json:"loose"`
	Epilogues []Epilogue `json:"epilogues"`          // in the order of the seats, then whoever had left
	Quarters  []Opened   `json:"quarters,omitempty"` // in the order they opened, before any secret came out
	CarryOn   *Vote      `json:"carryOn,omitempty"`
	Watching  []string   `json:"watching,omitempty"` // whoever is still being shown the end, which nothing new starts without
	Shown     []Shown    `json:"shown,omitempty"`    // by whoever chose to, in the order they did. Nobody is told who did not
}

// Shown is a score for choosing that its owner has shown to the table with the action "showChoosing", and nothing else of it.
type Shown struct {
	PlayerID string `json:"playerId"`
	Score    int    `json:"score"`
}

// LooseEnd is something that was still open on the last day.
type LooseEnd struct {
	Kind     string `json:"kind"` // suit or news
	PlayerID string `json:"playerId"`
	Ref      string `json:"ref,omitempty"`   // the case
	About    string `json:"about,omitempty"` // what they did, for news. The text is written to them
	Text     string `json:"text"`
	Change   int    `json:"change,omitempty"`

	Points int      `json:"points,omitempty"` // that a secret cost
	Order  []string `json:"order,omitempty"`  // everybody after a secret had come out, best first, where that changed it
}

// Epilogue is somebody's life ten years on.
type Epilogue struct {
	PlayerID  string   `json:"playerId"`
	Name      string   `json:"name"`
	HoldingID string   `json:"holdingId,omitempty"` // the best thing they own, for the camera
	Lines     []string `json:"lines"`
	Left      bool     `json:"left,omitempty"` // before the end
}

// Vote is a question to everybody who is connected.
type Vote struct {
	ByID    string   `json:"byId"`
	Yes     []string `json:"yes"`
	Waiting []string `json:"waiting"`
}

// Encore is a table playing on after the result.
type Encore struct {
	Rounds   int    `json:"rounds"` // so far
	Postcard string `json:"postcard,omitempty"`
}

// Happening is one thing for the board to show. Everything lasting is in the rest of the state, so a page that missed one is not wrong.
type Happening struct {
	Seq       int    `json:"seq"` // always rises, through a rematch too
	Kind      string `json:"kind"`
	PlayerID  string `json:"playerId"`
	OtherID   string `json:"otherId,omitempty"`
	HoldingID string `json:"holdingId,omitempty"` // which may have gone by now, so its plot and class come too
	Plot      *int   `json:"plot,omitempty"`      // on the street of PlayerID
	Class     string `json:"class,omitempty"`
	Space     *int   `json:"space,omitempty"`   // on the outer ring
	PlaceID   string `json:"placeId,omitempty"` // of somewhere they went, a hotel they moved in to or out of, or one they bought a stake in
	Amount    int    `json:"amount,omitempty"`
	Level     int    `json:"level,omitempty"`
	Result    string `json:"result,omitempty"`
	Ref       string `json:"ref,omitempty"` // the case, the gift or the row
	Shot      int    `json:"shot"`          // 1 everybody goes to look, 2 only if the camera is free, 3 no camera
}

// Ticker is today's price of a company whose shares come on cards.
type Ticker struct {
	Class string `json:"class"`
	Name  string `json:"name"`
	Price int    `json:"price"`
}

type LogEntry struct {
	Seq      int    `json:"seq"`
	PlayerID string `json:"playerId,omitempty"`
	Text     string `json:"text"`
	Part     int    `json:"part,omitempty"` // of a line that the others do not get at all, and so take no number for: which of those that follow Seq it is

	private bool   // for its player alone
	others  string // what everybody else reads in its place, if anything
}

// State is everything the engine has to show. Clients get it as Public, and what only one of them may see as Private. Slices are never nil, so they always encode as arrays.
type State struct {
	Code      string     `json:"code"`
	HostID    string     `json:"hostId"`
	Phase     string     `json:"phase"`
	TurnID    string     `json:"turnId"`
	TurnNo    int        `json:"turnNo"`
	Players   []*Player  `json:"players"`
	Dreams    []Dream    `json:"dreams"` // the whole catalogue in the lobby, then only those on the board
	Inner     []Space    `json:"inner"`
	Outer     []Space    `json:"outer"`
	Card      *Card      `json:"card"`
	Waiting   []string   `json:"waiting"`
	LastRoll  *Roll      `json:"lastRoll"`
	Log       []LogEntry `json:"log"`
	WinnerID  string     `json:"winnerId"`
	Winner    *Winner    `json:"winner"`
	Deadline  int64      `json:"deadline"`
	Companies []Listing  `json:"companies"`
	Endings   []Ending   `json:"endings"` // newest last
	Rates     *Rates     `json:"rates"`   // nil in the lobby
	Race      Race       `json:"race"`
	Closing   *Closing   `json:"closing"` // nil until the last lap is called
	Scores    []Score    `json:"scores"`  // best first, from the first turn on
	Legacy    *Legacy    `json:"legacy"`  // nil unless somebody has changed the rules
	World     *World     `json:"world"`   // nil until the first dream, or some rounds after the first of them left The Grind

	Quarters  []Quarter  `json:"quarters,omitempty"`  // all four, while the game is on
	Landmarks []Landmark `json:"landmarks,omitempty"` // all four, in the order they come up for sale

	Row *Row `json:"row,omitempty"` // the contract that is open, or the trouble that came of it

	// What everybody's towns are drawn from, so that every page draws the same ones. It is new for each game, comes from the room and never
	// from the dice, and nothing in the rules looks at it. Missing in the lobby.
	TownSeed uint32 `json:"townSeed,omitempty"`
	Streets  int    `json:"streets,omitempty"` // how many were dealt at the start, whoever has left since. Missing in the lobby

	Happenings []Happening `json:"happenings"` // the last few, newest last
	Suits      []Suit      `json:"suits"`      // those open, and the last few that were
	Tickers    []Ticker    `json:"tickers,omitempty"`
	House      int         `json:"house,omitempty"`  // what the casino has made tonight, from everybody together
	Call       *Vote       `json:"call,omitempty"`   // somebody has asked to call time
	CallIn     int         `json:"callIn,omitempty"` // rounds until anybody may ask again
	Result     *Result     `json:"result,omitempty"` // once the game is over
	Encore     *Encore     `json:"encore,omitempty"` // while the table plays on after it
	Pause      *Pause      `json:"pause,omitempty"`
	Passed     []Passed    `json:"passed,omitempty"` // whoever missed a turn just before this one
}

// Passed is a turn that somebody missed, why, and how many more they will.
type Passed struct {
	PlayerID string `json:"playerId"`
	Why      string `json:"why,omitempty"`
	Left     int    `json:"left"`
}

// Pause is one that somebody has asked for or, once everybody who is here has agreed, one that is on. The room runs it, not the rules.
type Pause struct {
	ByID   string   `json:"byId"`
	Agreed []string `json:"agreed"`
	On     bool     `json:"on"`
	Until  int64    `json:"until"` // when the question lapses or, once it is on, when the game carries on by itself
}

// World is the one event in a game that touches everybody.
type World struct {
	ID       string      `json:"id"`
	Title    string      `json:"title"`
	Body     string      `json:"body"`
	Phase    string      `json:"phase"`    // coming, on or over
	Left     int         `json:"left"`     // rounds until it arrives, or until it ends
	DreamOff int         `json:"dreamOff"` // percent off every dream nobody has bought, once it has arrived and somebody has theirs
	Lines    []WorldLine `json:"lines"`    // what it has cost, for each player it has cost anything

	event worldEvent
	round int
}

type WorldLine struct {
	PlayerID string `json:"playerId"`
	Cost     int    `json:"cost"`
	Why      string `json:"why"`
	Ready    string `json:"ready,omitempty"` // what halved it
}

// Row is a contract that another country has offered everybody in The Good Life, or the trouble that came of it. Everybody sees it.
type Row struct {
	ID    string    `json:"id"` // new for each contract
	Story string    `json:"story"`
	Here  string    `json:"here"` // the two countries
	Other string    `json:"other"`
	Phase string    `json:"phase"` // open, papers or over
	Title string    `json:"title"`
	Body  string    `json:"body"`           // what is on offer, then the headline and, once it is over, what came of it
	Left  int       `json:"left"`           // rounds until the news, once the papers have spoken
	Came  *bool     `json:"came,omitempty"` // whether it happened, only once that is known
	Lines []RowLine `json:"lines"`          // one for everybody who signed
}

type RowLine struct {
	PlayerID string `json:"playerId"`
	Answer   string `json:"answer,omitempty"` // in words, once given
	Text     string `json:"text,omitempty"`   // what came of it for them
	Cost     int    `json:"cost"`             // in all, as far as it is settled
}

// Contract pays its owner a little at every payday, until the papers speak. None of it counts as something they own.
type Contract struct {
	RowID string `json:"rowId"`
	Title string `json:"title"`
	Each  int    `json:"each"`
	Base  int    `json:"base"` // their best payday on the day they signed, which what it may cost goes by
	Had   int    `json:"had"`  // paid so far

	paydays      int // since they signed
	here, things string
}

// RowBill is what the next paydays still have to pay, the first of them first.
type RowBill struct {
	Title string `json:"title"`
	Dues  []int  `json:"dues"`
}

// RowCard is a contract to sign, or a notice that wants an answer. It is answered with "answer", and with the row as Ref. Nothing on a
// notice says how likely anything is: only its words do.
type RowCard struct {
	RowID   string      `json:"rowId"`
	Step    string      `json:"step"` // contract or notice
	Answers []RowAnswer `json:"answers"`
	Most    int         `json:"most,omitempty"` // the most that any of them could cost
	More    []string    `json:"more,omitempty"` // why the countries ask
	Outcome *RowOutcome `json:"outcome,omitempty"`

	paydays, trouble int // about how many a contract will pay at, and what the row then costs. Its words say both
}

type RowAnswer struct {
	Label string `json:"label"`
	Now   int    `json:"now"`            // below nought, it pays them
	Each  int    `json:"each,omitempty"` // what it brings at each payday
	If    int    `json:"if"`             // what it costs besides, if it happens
}

type RowOutcome struct {
	Chosen int    `json:"chosen"` // -1 for not answering
	Text   string `json:"text"`
	Lesson string `json:"lesson,omitempty"`
}

// Action is a move sent by a player. Which fields matter depends on Type.
type Action struct {
	Type      string `json:"type"`
	Dice      int    `json:"dice"`
	Size      string `json:"size"`
	Qty       int    `json:"qty"`
	HoldingID string `json:"holdingId"`
	CompanyID string `json:"companyId"`
	LoanID    string `json:"loanId"`
	Amount    int    `json:"amount"`
	Owed      int    `json:"owed"` // the mortgage a remortgage would leave, or what a loan would leave owing to One Question Loans
	PolicyID  string `json:"policyId"`
	Price     int    `json:"price"` // of a share, as the player saw it when they traded
	Held      int    `json:"held"`  // shares they had in that company then
	Option    int    `json:"option"`
	Card      string `json:"card"` // that an "answer" is for, or nothing from a page of before there was one
	Ref       string `json:"ref"`  // grounds, a case, a gift, a place, an ornament, a row or a landmark
	ToID      string `json:"toId"`
}
