package game

import (
	"fmt"
	"slices"
	"strings"
)

// What goes to everybody, and what goes to one player besides. The engine keeps everything in State, and nothing else in this package
// reads what is made here.

// Public is the state as the whole table gets it. Like Seen it is a list of what is allowed, so whatever is added to State goes to nobody until it
// is let in here. TestTheOthersGetOnlyWhatIsAllowedOfTheTable has every field of it, and of everything inside it.
type Public struct {
	Code       string      `json:"code"`
	HostID     string      `json:"hostId"`
	Phase      string      `json:"phase"`
	TurnID     string      `json:"turnId"`
	TurnNo     int         `json:"turnNo"`
	Players    []Seen      `json:"players"`
	Dreams     []Dream     `json:"dreams"`
	Inner      []Space     `json:"inner"`
	Outer      []Space     `json:"outer"`
	Card       *Card       `json:"card"`
	Waiting    []string    `json:"waiting"`
	LastRoll   *Roll       `json:"lastRoll"`
	Log        []LogEntry  `json:"log"`
	WinnerID   string      `json:"winnerId"`
	Winner     *Winner     `json:"winner"`
	Deadline   int64       `json:"deadline"`
	Companies  []Listing   `json:"companies"`
	Endings    []Ending    `json:"endings"`
	Rates      *Rates      `json:"rates"`
	Race       Race        `json:"race"`
	Closing    *Closing    `json:"closing"`
	Scores     []Score     `json:"scores"`
	Legacy     *Legacy     `json:"legacy"`
	World      *World      `json:"world"`
	Quarters   []Quarter   `json:"quarters,omitempty"`
	Landmarks  []Landmark  `json:"landmarks,omitempty"`
	Row        *Row        `json:"row,omitempty"`
	TownSeed   uint32      `json:"townSeed,omitempty"`
	Streets    int         `json:"streets,omitempty"`
	Happenings []Happening `json:"happenings"`
	Suits      []Suit      `json:"suits"`
	Tickers    []Ticker    `json:"tickers,omitempty"`
	House      int         `json:"house,omitempty"`
	Call       *Vote       `json:"call,omitempty"`
	CallIn     int         `json:"callIn,omitempty"`
	Result     *Result     `json:"result,omitempty"`
	Encore     *Encore     `json:"encore,omitempty"`
	Pause      *Pause      `json:"pause,omitempty"`
	Passed     []Passed    `json:"passed,omitempty"`
}

// Seen is a player as the others get them. It is a list of what is allowed, so whatever is added to Player stays with its own player until
// it is let in here.
type Seen struct {
	ID        string  `json:"id"`
	Name      string  `json:"name"`
	Colour    string  `json:"colour"`
	Piece     string  `json:"piece"`
	Bot       bool    `json:"bot"`
	Connected bool    `json:"connected"`
	Asleep    bool    `json:"asleep,omitempty"`
	Still     bool    `json:"still,omitempty"`
	PlayedFor bool    `json:"playedFor,omitempty"` // moves have been made for them while they were away. What those were is in Missed
	Street    *int    `json:"street,omitempty"`
	Ready     bool    `json:"ready,omitempty"`
	Resting   bool    `json:"resting,omitempty"`
	Honour    *Honour `json:"honour,omitempty"`

	DreamID   string  `json:"dreamId"`
	DreamTurn int     `json:"dreamTurn,omitempty"`
	Reserved  int     `json:"reserved,omitempty"` // the board tells everybody as it happens
	Ring      string  `json:"ring"`
	Pos       int     `json:"pos"`
	Stamps    []Stamp `json:"stamps"`

	SkipTurns   int    `json:"skipTurns"`
	SkipWhy     string `json:"skipWhy,omitempty"`
	BoostTurns  int    `json:"boostTurns"`
	EscapedTurn int    `json:"escapedTurn"`

	Cash        int          `json:"cash"`
	OuterIncome int          `json:"outerIncome"`
	Finances    SeenFinances `json:"finances"`
	Comebacks   []Comeback   `json:"comebacks,omitempty"` // which bring points

	// What the towns are drawn from, and the labels over them.
	Children int           `json:"children"`
	Holdings []SeenHolding `json:"holdings"`

	Fame     *SeenFame     `json:"fame,omitempty"`
	Standing *SeenStanding `json:"standing,omitempty"` // which may help or hurt whoever meets them in court
	Craze    *SeenCraze    `json:"craze,omitempty"`
	Gifts    []SeenGift    `json:"gifts,omitempty"` // for whoever sent them to hear what became of them
	Car      *SeenCar      `json:"car,omitempty"`
}

// SeenFinances is how near somebody is to leaving The Grind, and what a payday does to their cash, which everybody sees. Both agree with what
// their things pay and with the line in the log at a payday, whoever adds it up.
type SeenFinances struct {
	Passive  int `json:"passive"`
	Expenses int `json:"expenses"`
	Cashflow int `json:"cashflow"`
}

// SeenHolding is something that stands on the board. Shares stand nowhere, and are not sent.
type SeenHolding struct {
	ID       string     `json:"id"`
	Kind     string     `json:"kind"`
	Class    string     `json:"class"`
	Name     string     `json:"name"`
	Cashflow int        `json:"cashflow"`
	Quarter  int        `json:"quarter,omitempty"`
	Stage    int        `json:"stage,omitempty"`
	Plot     *int       `json:"plot,omitempty"`
	PlaceID  string     `json:"placeId,omitempty"`
	Space    *int       `json:"space,omitempty"`
	Level    int        `json:"level,omitempty"`
	RunDown  bool       `json:"runDown,omitempty"` // or it has a snag. The log tells everybody that there is one, and only its owner what it is
	Works    *SeenWorks `json:"works,omitempty"`
	Garden   []string   `json:"garden,omitempty"`
}

type SeenWorks struct {
	Level   int  `json:"level"`
	Cheap   bool `json:"cheap,omitempty"`
	Stopped bool `json:"stopped,omitempty"`
}

type SeenFame struct {
	Reputation int    `json:"reputation"`
	Style      string `json:"style"`
	Name       string `json:"name"`
	Why        string `json:"why"` // for the results
}

type SeenStanding struct {
	Name string `json:"name"`
}

// SeenCraze leaves out what it will do to their name later.
type SeenCraze struct {
	Name    string      `json:"name"`
	Caption string      `json:"caption"`
	Minutes int         `json:"minutes"`
	Left    int         `json:"left"`
	Spoiled bool        `json:"spoiled,omitempty"`
	Ended   string      `json:"ended,omitempty"`
	Past    []CrazeTurn `json:"past"`
}

// SeenGift leaves out the note, which is for whoever it was sent to.
type SeenGift struct {
	ID       string `json:"id"`
	FromID   string `json:"fromId"`
	Kind     string `json:"kind"`
	Place    *Place `json:"place,omitempty"`
	Ornament string `json:"ornament,omitempty"`
	Answered string `json:"answered,omitempty"`
}

type SeenCar struct {
	Lesson string `json:"lesson,omitempty"`
}

// Private is everything that goes to one player and to nobody else: what Mine has, themselves in full, and whatever the table gets less of.
type Private struct {
	*Mine
	Player *Player    `json:"player"`
	Card   *Card      `json:"card,omitempty"`  // the one on the table, if it is theirs
	Roll   *Roll      `json:"roll,omitempty"`  // the latest, if it is theirs and the others get less of it
	Log    []LogEntry `json:"log,omitempty"`   // their own lines that the others read otherwise, or not at all
	Suits  []Suit     `json:"suits,omitempty"` // against them, where cover of theirs brings down what they stand to lose, or did
	Ready  string     `json:"ready,omitempty"` // why the world event cost them half, which is about their insurance or their loans
}

// Public is for encoding at once: it shares what it holds with the live state, so the caller must hold its lock until that is done.
func (g *Game) Public() Public {
	s := &g.state
	all := Public{
		Code: s.Code, HostID: s.HostID, Phase: s.Phase, TurnID: s.TurnID, TurnNo: s.TurnNo, Players: make([]Seen, 0, len(s.Players)),
		Dreams: s.Dreams, Inner: s.Inner, Outer: s.Outer, Card: s.Card.seen(), Waiting: s.Waiting, LastRoll: s.LastRoll.seen(), Log: []LogEntry{},
		WinnerID: s.WinnerID, Winner: s.Winner, Deadline: s.Deadline, Companies: s.Companies, Endings: s.Endings, Rates: s.Rates, Race: s.Race,
		Closing: s.Closing, Scores: s.Scores, Legacy: s.Legacy, World: s.World.seen(), Quarters: s.Quarters, Landmarks: s.Landmarks, Row: s.Row,
		TownSeed: s.TownSeed, Streets: s.Streets, Happenings: make([]Happening, 0, len(s.Happenings)), Suits: make([]Suit, 0, len(s.Suits)),
		Tickers: s.Tickers, House: s.House, Call: s.Call, CallIn: s.CallIn, Result: s.Result, Encore: s.Encore, Pause: s.Pause, Passed: s.Passed,
	}
	for _, p := range s.Players {
		all.Players = append(all.Players, p.seen())
	}
	for _, e := range s.Log {
		if seen, ok := e.seen(); ok {
			all.Log = append(all.Log, seen)
		}
	}
	for _, h := range s.Happenings {
		all.Happenings = append(all.Happenings, h.seen())
	}
	for _, x := range s.Suits {
		all.Suits = append(all.Suits, x.seen())
	}
	return all
}

// Private is for one player, or nil if they are not in the game. Like Public, it is for encoding at once.
func (g *Game) Private(playerID string) *Private {
	p := g.player(playerID)
	if p == nil {
		return nil
	}
	s := &g.state
	own := &Private{Mine: g.Mine(playerID), Player: p}
	if s.Card != nil && s.Card.Kind != kindBacking && p.ID == s.TurnID {
		own.Card = s.Card
	}
	if r := s.LastRoll; r != nil && r.PlayerID == p.ID && (r.Borrowed != 0 || r.FreshStart != nil) {
		own.Roll = r
	}
	for _, e := range s.Log {
		if e.private && e.PlayerID == p.ID {
			own.Log = append(own.Log, e)
		}
	}
	for _, x := range s.Suits {
		if x.ToID == p.ID && x.covered() {
			own.Suits = append(own.Suits, x)
		}
	}
	if s.World != nil {
		for _, l := range s.World.Lines {
			if l.PlayerID == p.ID {
				own.Ready = l.Ready
			}
		}
	}
	return own
}

func (p *Player) seen() Seen {
	s := Seen{
		ID: p.ID, Name: p.Name, Colour: p.Colour, Piece: p.Piece, Bot: p.Bot, Connected: p.Connected, Asleep: p.Asleep, Still: p.Still,
		PlayedFor: p.Missed.begun(), Street: p.Street, Ready: p.Ready, Resting: p.Resting, Honour: p.Honour,
		DreamID: p.DreamID, DreamTurn: p.DreamTurn, Reserved: p.Reserved, Ring: p.Ring, Pos: p.Pos, Stamps: p.Stamps,
		SkipTurns: p.SkipTurns, SkipWhy: p.SkipWhy, BoostTurns: p.BoostTurns, EscapedTurn: p.EscapedTurn,
		Cash: p.Cash, OuterIncome: p.OuterIncome, Finances: p.seenFinances(),
		Comebacks: p.Comebacks, Children: p.Children, Holdings: []SeenHolding{},
	}
	for _, h := range p.Holdings {
		if h.Kind != kindShares {
			s.Holdings = append(s.Holdings, h.seen())
		}
	}
	if f := p.Fame; f != nil {
		s.Fame = &SeenFame{f.Reputation, f.Style, f.Name, f.Why}
	}
	if p.Standing != nil {
		s.Standing = &SeenStanding{p.Standing.Name}
	}
	if c := p.Craze; c != nil {
		s.Craze = &SeenCraze{c.Name, c.Caption, c.Minutes, c.Left, c.Spoiled, c.Ended, c.Past}
	}
	for _, x := range p.Gifts {
		s.Gifts = append(s.Gifts, SeenGift{x.ID, x.FromID, x.Kind, x.Place, x.Ornament, x.Answered})
	}
	if p.Car != nil && p.Car.Lesson != "" {
		s.Car = &SeenCar{p.Car.Lesson}
	}
	return s
}

// coversAtMost is the percentage of their expenses from which the others are not told how near somebody is to leaving The Grind.
const coversAtMost = 90

// seenFinances has the VAT in it that somebody has yet to pay. To the others it is money like any other, or the sums would tell them that it is
// there. With it somebody may seem to cover all they spend and still not leave, so nobody is ever seen to cover more than most of it: the
// expenses are then sent as more than they are. That is for the page, which would say it aloud. Whoever does the sums can still find out, since cash
// and what each thing pays are there for all to see: docs/RULES.md says so.
func (p *Player) seenFinances() SeenFinances {
	f, till := p.Finances, 0
	if p.Ring == ringInner {
		till = p.vatInTill()
	}
	s := SeenFinances{f.Passive + till, f.Expenses, f.Cashflow + till}
	if p.Ring == ringInner {
		s.Expenses = max(s.Expenses, s.Passive*100/coversAtMost)
	}
	return s
}

func (h Holding) seen() SeenHolding {
	s := SeenHolding{
		ID: h.ID, Kind: h.Kind, Class: h.Class, Name: h.Name, Cashflow: h.Cashflow, Quarter: h.Quarter, Stage: h.Stage,
		Plot: h.Plot, PlaceID: h.PlaceID, Space: h.Space, Level: h.Level, RunDown: h.RunDown || h.Snag != "", Garden: h.Garden,
	}
	if w := h.Works; w != nil {
		s.Works = &SeenWorks{w.Level, w.Cheap, w.Stopped}
	}
	return s
}

// begun is whether anything has been done for somebody while they were away.
func (m *Missed) begun() bool {
	return m != nil && (m.Turns > 0 || len(m.Offers) > 0 || len(m.Settled) > 0 || m.Tax > 0 || m.VAT)
}

// sealed is whether a card stays between its player and whoever it came from: a letter with the seal of the Ministry, whoever it is really from,
// a question about VAT, a month that somebody cannot pay for, and a man with an honour for sale. The others get such a card as kindSealed, and that is all the page goes by.
func (c *Card) sealed() bool {
	return c != nil && (c.From != "" || c.VAT != "" || c.home != nil || c.Kind == kindCaller)
}

// seen is the card as the others get it, which is a list of what is allowed, kind by kind: whose it is they know, and here is what it is, the one
// figure it is about, and what came of it. What it says, what could be answered and at what price, and how its player stands stay with its player.
func (c *Card) seen() *Card {
	if c == nil {
		return nil
	}
	if c.sealed() {
		return &Card{ID: c.ID, Kind: kindSealed, From: c.From}
	}
	s := &Card{ID: c.ID, Kind: c.Kind, Title: c.Title, Taken: c.Taken}
	switch c.Kind {
	case kindProperty, kindBusiness:
		s.Class, s.Price, s.Cost = c.Class, c.Price, c.Cost
		if h := c.Haggle; h != nil {
			s.Haggle = &Haggle{Asked: h.Asked, Offered: h.Offered, Answer: h.Answer}
		}
	case kindShares: // whoever holds some may sell
		s.Body, s.Class, s.Price, s.Low, s.High, s.Cashflow = c.Body, c.Class, c.Price, c.Low, c.High, c.Cashflow
	case kindMarket:
		s.Class = c.Class
		if c.HoldingID == "" { // or the buyer came to one player alone
			s.Body, s.Mult = c.Body, c.Mult
		}
	case kindSplurge, kindVisit, kindVenture, kindResidency:
		s.Place, s.Cost, s.OwnerID = c.Place, c.Cost, c.OwnerID
	case kindCompany:
		s.Class, s.Effect, s.Cost = c.Class, c.Effect, c.Cost
	case kindBill, kindBaby, kindRedundancy:
		s.Cost, s.Saved = c.Cost, c.Saved
	case kindPayday:
		s.Cashflow = c.Cashflow
	case kindGiving:
		s.Cost = c.Cost
	case kindApproach:
		s.Cost, s.Approach = c.Cost, &Approach{Clues: []Clue{}}
		if c.Approach != nil && c.Approach.Reveal != nil { // that it is settled, and not what it was
			s.Approach.Reveal = &Reveal{Signs: []Sign{}}
		}
	case kindMeeting:
		s.Title = "" // which has their name
	case kindPublicity, kindLetter, kindProblem:
		s.Publicity = c.Publicity.seen()
	case kindCraze:
		s.Craze = c.Craze.seen()
	case kindRow:
		s.Row = c.Row.seen()
	case kindCasino:
		if t := c.Casino; t != nil {
			s.Casino, s.Taken = &CasinoCard{Bets: []CasinoBet{}, Stakes: []int{}, Last: t.Last}, t.Lesson != ""
		}
	case kindHobby:
		if h := c.Hobby; h != nil {
			s.Hobby = &HobbyCard{ID: h.ID, Mending: *h.Mending.seen()}
		}
	case kindRepair:
		s.Repair = c.Repair.seen()
	case kindCar:
		s.Car = c.Car.seen()
	case kindFavour:
		s.Favour = c.Favour.seen()
	case kindTax:
		s.Tax = c.Tax.seen()
	case kindBacking: // which everybody is asked
		s.Body = c.Body
	case kindDream, kindLast:
	default:
		return &Card{ID: c.ID, Kind: kindSealed}
	}
	return s
}

// chosen is the answers to a card with nothing in them but the one that was given.
func chosen(answers []string, option int) []string {
	said := make([]string, len(answers))
	if option >= 0 {
		said[option] = answers[option]
	}
	return said
}

func (m *Mending) seen() *Mending {
	if m == nil { // news of it, with nothing to answer
		return nil
	}
	s := &Mending{Answers: []string{}, Costs: []int{}}
	if o := m.Outcome; o != nil {
		s.Answers, s.Outcome = chosen(m.Answers, o.Chosen), &MendingOutcome{Chosen: o.Chosen, Paid: o.Paid}
	}
	return s
}

func (b *Publicity) seen() *Publicity {
	if b == nil {
		return nil
	}
	s := &Publicity{Answers: []string{}}
	if p := b.Problem; p != nil {
		s.Problem = &Problem{Group: p.Group, Why: p.Why}
	}
	if o := b.Outcome; o != nil {
		s.Answers, s.Outcome = chosen(b.Answers, o.Chosen), &Outcome{Chosen: o.Chosen, Change: o.Change, Notes: []string{}}
	}
	return s
}

func (c *CrazeCard) seen() *CrazeCard {
	if c == nil {
		return nil
	}
	s := &CrazeCard{Ladder: []CrazeRung{}, Answers: []CrazeAnswer{}}
	if o := c.Outcome; o != nil {
		s.Outcome = &CrazeOutcome{Chosen: o.Chosen, Minutes: o.Minutes, Doubled: o.Doubled, Spoiled: o.Spoiled}
	}
	return s
}

func (r *RowCard) seen() *RowCard {
	if r == nil {
		return nil
	}
	s := &RowCard{RowID: r.RowID, Step: r.Step, Answers: []RowAnswer{}}
	if o := r.Outcome; o != nil {
		s.Outcome, s.Answers = &RowOutcome{Chosen: o.Chosen}, make([]RowAnswer, len(r.Answers))
		if o.Chosen >= 0 {
			s.Answers[o.Chosen].Label = r.Answers[o.Chosen].Label
		}
	}
	return s
}

// seen leaves out what a cost along the way had its player borrow and, of a fresh start, everything but what was sold, what they begin again with
// and as what. Their cash and their job are there for all to see.
func (r *Roll) seen() *Roll {
	if r == nil {
		return nil
	}
	s := &Roll{Seq: r.Seq, PlayerID: r.PlayerID, Dice: r.Dice, Ring: r.Ring, From: r.From, To: r.To}
	if f := r.FreshStart; f != nil {
		s.FreshStart = &FreshStart{Sold: f.Sold, Cash: f.Cash, Job: f.Job}
	}
	return s
}

// seen leaves out why it cost somebody half. Everybody sees what it cost.
func (w *World) seen() *World {
	if w == nil {
		return nil
	}
	s := &World{ID: w.ID, Title: w.Title, Body: w.Body, Phase: w.Phase, Left: w.Left, DreamOff: w.DreamOff, Lines: make([]WorldLine, 0, len(w.Lines))}
	for _, l := range w.Lines {
		s.Lines = append(s.Lines, WorldLine{PlayerID: l.PlayerID, Cost: l.Cost, Why: l.Why})
	}
	return s
}

func (s Suit) covered() bool { return s.bare != s.Lose || s.Outcome != nil && s.Outcome.cover != "" }

// seen has what losing would cost before any cover, and says nothing of the cover.
func (s Suit) seen() Suit {
	s.Lose = s.bare
	if s.Outcome != nil && s.Outcome.cover != "" {
		out := *s.Outcome
		out.Line = strings.Replace(out.Line, out.cover, "", 1)
		s.Outcome = &out
	}
	return s
}

func (h Happening) seen() Happening {
	return Happening{
		Seq: h.Seq, Kind: h.Kind, PlayerID: h.PlayerID, OtherID: h.OtherID, HoldingID: h.HoldingID, Plot: h.Plot, Class: h.Class, Space: h.Space,
		PlaceID: h.PlaceID, Amount: h.Amount, Level: h.Level, Result: h.Result, Ref: h.Ref, Shot: h.Shot,
	}
}

// seen is a line as the others read it, if they do.
func (e LogEntry) seen() (LogEntry, bool) {
	if e.private {
		e.Text = e.others
	}
	return LogEntry{Seq: e.Seq, PlayerID: e.PlayerID, Text: e.Text}, e.Part == 0
}

// logPrivately has a line read otherwise for the others or, if that is empty, not at all. Such a line takes no number, since a gap would tell them
// of it, and so would one in the lines of another player.
func (g *Game) logPrivately(p *Player, text, others string) {
	if others != "" {
		g.record(LogEntry{Seq: g.nextID(), PlayerID: p.ID, Text: text, private: true, others: others})
		return
	}
	own := LogEntry{PlayerID: p.ID, Text: text, Part: 1, private: true}
	for _, e := range slices.Backward(g.state.Log) {
		own.Seq = e.Seq
		if e.Part == 0 {
			break
		}
		if e.PlayerID == p.ID {
			own.Part++
		}
	}
	g.record(own)
}

// logSale records what somebody has sold, in a sentence without its full stop. The tax on it is their own affair.
func (g *Game) logSale(p *Player, sold string, tax int) {
	if tax == 0 {
		g.log(p.ID, sold+".")
		return
	}
	g.logPrivately(p, sold+", and paid "+pounds(tax)+" of it in tax.", sold+".")
}

// tellOfLetter has everybody hear that the Ministry has written to somebody, in the same words whatever it wrote, and false or not. It is for a
// letter as it comes: nothing that is done about one is told, or that would tell one from another. Two in one move are one to the others. What it
// did to their name is said as well, since that is there for all to see.
func (g *Game) tellOfLetter(p *Player, change int) {
	line, told := g.told.letters[p.ID]
	if told && change == 0 {
		return
	}
	line.change += change
	words := "A letter from the Ministry of Brown Envelopes came for " + p.Name + "." + inReputation(line.change)
	if i := slices.IndexFunc(g.state.Log, func(e LogEntry) bool { return e.Seq == line.seq && e.Part == 0 }); told && i >= 0 {
		g.state.Log[i].Text = words
	} else {
		g.log(p.ID, words)
		line.seq = g.lastID
		g.tell(Happening{Kind: saysTaxLetter, PlayerID: p.ID})
	}
	if g.told.letters == nil {
		g.told.letters = map[string]sealedLine{}
	}
	g.told.letters[p.ID] = line
}

func inReputation(change int) string {
	if change == 0 {
		return ""
	}
	return fmt.Sprintf(" Reputation %+d.", change)
}
