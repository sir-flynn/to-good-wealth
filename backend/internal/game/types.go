// Package game is the pure, single-threaded rules engine. It does no I/O and knows nothing about sockets.
package game

// These types are the wire contract; frontend/src/net/protocol.ts mirrors them. Change both together.

// Pieces and Colours are the only looks a player may choose.
var (
	Pieces = []string{
		"roadster", "camper", "scooter", "vintage-racer", "golf-buggy", "austere-merton", "ferocci",
		"yacht", "sailing-boat", "speedboat", "seaplane", "swan-pedalo",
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
	Value    int     `json:"value"`            // what it costs in the real world, for show; Price is what wins
	Yearly   bool    `json:"yearly,omitempty"` // Value is for each year, not to own it
	Price    int     `json:"price"`
	Stamps   int     `json:"stamps"`
	Lat      float64 `json:"lat"`
	Lng      float64 `json:"lng"`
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
	Worth    int    `json:"worth,omitempty"` // what buyers base their offers on; for a listed company, today's share price
	Mortgage int    `json:"mortgage"`
	Cashflow int    `json:"cashflow"`
	Qty      int    `json:"qty"`
	Stage    int    `json:"stage,omitempty"` // for a business: 0 start-up, 1 growing, 2 listed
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

// Pension is a pot locked away until its owner leaves The Grind.
type Pension struct {
	Rate     int    `json:"rate"` // percent of salary
	Pot      int    `json:"pot"`
	Own      int    `json:"own"` // paid in so far, by the player and by the employer; the rest of the pot is growth
	Employer int    `json:"employer"`
	Years    int    `json:"years"`  // paydays so far; each counts as a year for the pot
	Growth   int    `json:"growth"` // percent, in the latest year
	News     string `json:"news,omitempty"`
	// Once it has paid out: what it paid, and what the same years would have paid with an earlier or a later start.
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

// Missed is what happened while a player was away, for them to read when they are back. It stays until they next roll.
type Missed struct {
	Turns  int      `json:"turns"`  // rolls made for them
	Offers []string `json:"offers"` // passed on for them, by title
	Before int      `json:"before"` // their cash when they left
	After  int      `json:"after"`  // and when they came back
}

type Player struct {
	ID          string     `json:"id"`
	Name        string     `json:"name"`
	Colour      string     `json:"colour"`
	Piece       string     `json:"piece"`
	Bot         bool       `json:"bot"`
	Connected   bool       `json:"connected"`
	Ready       bool       `json:"ready,omitempty"` // to start, in the lobby only; bots always are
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
	SkipWhy     string     `json:"skipWhy,omitempty"` // redundancy or freshStart, while there are turns to miss
	BoostTurns  int        `json:"boostTurns"`
	Goodwill    int        `json:"goodwill,omitempty"` // gifts people have yet to remember, one for each answer that loses 4 or more once they are known
	OuterIncome int        `json:"outerIncome"`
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
	Fame      *Fame    `json:"fame,omitempty"`      // their public life, once they have their dream
	DreamTurn int      `json:"dreamTurn,omitempty"` // when they bought it

	Relying []Relying `json:"relying"`        // who is counting on them, and why
	Next    *Next     `json:"next,omitempty"` // who would bring the next problem

	Craze  *Craze  `json:"craze,omitempty"` // their fifteen minutes of fame, once the first card has come
	Missed *Missed `json:"missed,omitempty"`

	habits habits // this turn's, for the bank to judge at the start of the next
	deeds  deeds  // this game's, for the public to judge once they have their dream

	letters  map[string]string // what became of the letter from each group
	landings int               // since they got their dream; every second one brings a problem
	faced    []string          // problems they have had
	turnsHad []string          // groups that have brought one, until all have
	metWorld bool              // they have had the problem that comes with the event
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

// Fame is the public life of a player who has their dream.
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
	Last   bool   `json:"last,omitempty"`  // it came out as the game ended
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
	Mark    int         `json:"mark,omitempty"`    // off their reputation on the day they get their dream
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
	Saved  int    `json:"saved"` // so far, for everybody together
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

// Listing is a company anyone in The Grind may invest in. Its reports are the only clue to how it will turn out.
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
	Stakes []Stake `json:"stakes"`
}

type Stake struct {
	PlayerID string `json:"playerId"`
	Kept     int    `json:"kept"` // shares still held at the end, and what they had cost
	Paid     int    `json:"paid"`
	Sold     int    `json:"sold"` // shares sold before it, and what they fetched
	Takings  int    `json:"takings"`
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
}

// Winner is kept apart from the players, so the result survives the winner leaving.
type Winner struct {
	Name    string  `json:"name"`
	DreamID string  `json:"dreamId"`
	Bought  bool    `json:"bought"` // whether they had their dream
	Stamps  []Stamp `json:"stamps"`
	Points  int     `json:"points"`
}

// Closing counts down the rounds left once somebody has their dream. The game ends when Least has run out and nobody is left in
// The Grind, or when Most has.
type Closing struct {
	Least   int    `json:"least"`
	Most    int    `json:"most"`
	Worth   Worth  `json:"worth"`
	FirstID string `json:"firstId"` // who had the first dream, even if they have since left
}

// Worth is what there is still to earn before the end, in points. What a dream brings differs, and is in each player's score.
type Worth struct {
	Freedom    int `json:"freedom"`
	Stamp      int `json:"stamp"`
	Reputation int `json:"reputation"` // to begin with, on the day a player gets their dream
}

type Score struct {
	PlayerID   string `json:"playerId"`
	Name       string `json:"name"`
	Freedom    int    `json:"freedom"`
	Dream      int    `json:"dream"`
	DreamWorth int    `json:"dreamWorth"` // what their dream brings, whether or not they have it yet
	DreamTurn  int    `json:"dreamTurn,omitempty"`
	Stamps     int    `json:"stamps"`
	Reputation int    `json:"reputation"`
	Lasting    int    `json:"lasting"` // for a legacy
	Total      int    `json:"total"`
	Style      string `json:"style,omitempty"`
}

type LogEntry struct {
	Seq      int    `json:"seq"`
	PlayerID string `json:"playerId,omitempty"`
	Text     string `json:"text"`
}

// State is everything clients may see. Slices are never nil, so they always encode as arrays.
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
	Closing   *Closing   `json:"closing"` // nil until somebody has their dream
	Scores    []Score    `json:"scores"`  // best first; empty until then
	Legacy    *Legacy    `json:"legacy"`  // nil unless somebody has changed the rules
	World     *World     `json:"world"`   // nil until the first round after a dream has been bought
	Pause     *Pause     `json:"pause,omitempty"`
	Passed    []Passed   `json:"passed,omitempty"` // whoever missed a turn just before this one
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
	DreamOff int         `json:"dreamOff"` // percent off every dream nobody has bought, from its arrival to the end of the game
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
	Option    int    `json:"option"`
}
