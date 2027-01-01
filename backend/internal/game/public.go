package game

import (
	"strings"
)

// What goes to everybody, and what goes to one player besides. The engine keeps everything in State, and nothing else in this package
// reads what is made here.

// Public is the state as the whole table gets it. What is named here takes the place of the same in State.
type Public struct {
	*State
	Players    []Seen      `json:"players"`
	Card       *Card       `json:"card"`
	Log        []LogEntry  `json:"log"`
	Happenings []Happening `json:"happenings"`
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

// SeenFinances is how near somebody is to leaving The Grind, and what a payday does to their cash, which everybody sees.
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
	RunDown  bool       `json:"runDown,omitempty"` // or something is wrong with it, and what that is stays with its owner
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
	Card   *Card      `json:"card,omitempty"` // the one on the table, if it is theirs and the others get less of it
	Log    []LogEntry `json:"log,omitempty"`  // their own lines that the others read otherwise, or not at all
}

// Public is for encoding at once: it shares what it holds with the live state, so the caller must hold its lock until that is done.
func (g *Game) Public() Public {
	s := Public{State: &g.state, Card: g.state.Card.seen(), Players: make([]Seen, 0, len(g.state.Players)), Log: []LogEntry{}, Happenings: []Happening{}}
	for _, p := range g.state.Players {
		s.Players = append(s.Players, p.seen())
	}
	for _, e := range g.state.Log {
		if e.private {
			if e.Text = e.others; e.Text == "" {
				continue
			}
			if last := len(s.Log) - 1; last >= 0 && s.Log[last].PlayerID == e.PlayerID && strings.HasPrefix(e.Text, s.Log[last].Text) {
				s.Log = s.Log[:last] // the same letter, which may have more than one line of its own
			}
		}
		s.Log = append(s.Log, e)
	}
	for _, h := range g.state.Happenings {
		if seen, ok := h.seen(); ok {
			s.Happenings = append(s.Happenings, seen)
		}
	}
	return s
}

// Private is for one player, or nil if they are not in the game. Like Public, it is for encoding at once.
func (g *Game) Private(playerID string) *Private {
	p := g.player(playerID)
	if p == nil {
		return nil
	}
	own := &Private{Mine: g.Mine(playerID), Player: p}
	if c := g.state.Card; p.ID == g.state.TurnID && c.keepsBack() {
		own.Card = c
	}
	for _, e := range g.state.Log {
		if e.private && e.PlayerID == p.ID {
			own.Log = append(own.Log, e)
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
		Cash: p.Cash, OuterIncome: p.OuterIncome, Finances: SeenFinances{p.Finances.Passive, p.Finances.Expenses, p.Finances.Cashflow},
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

// keepsBack is whether the card says something about its player that the others do not get.
func (c *Card) keepsBack() bool {
	return c != nil && (c.From != "" || c.Trade != nil || c.Sale != nil || c.Days != 0)
}

// seen is the card as the others get it. Of a letter with the Ministry's seal they learn only that one came, whoever it is really from. Of any
// other, they do not learn how its player stands with the Ministry.
func (c *Card) seen() *Card {
	if !c.keepsBack() {
		return c
	}
	if c.From != "" {
		return &Card{ID: c.ID, Kind: kindTax, From: c.From}
	}
	out := *c
	out.Sale, out.Days = nil, 0
	if c.Trade != nil {
		out.Trade = &Trade{HoldingID: c.Trade.HoldingID, Turnover: c.Trade.Turnover, Customers: c.Trade.Customers}
	}
	return &out
}

// seen is a happening as the page gets it, if it does. What somebody and the Ministry have between them stays there, but for the letter itself.
func (h Happening) seen() (Happening, bool) {
	switch h.Kind {
	case saysTaxLate, saysTaxPaid, saysVATRegistered:
		return h, false
	case saysTaxLetter:
		if h.Result == letterFalse {
			return h, false // the letter itself has been told
		}
		h.Result, h.Amount = "", 0
	case saysTaxNamed, saysCameHome:
		h.Amount = 0
	}
	return h, true
}

// logLetter records something between a player and the Ministry. They read the text, and everybody else that a letter came. Whatever it did to
// their name is said to all, since the name is there for all to see.
func (g *Game) logLetter(p *Player, text, name string) {
	g.logPrivately(p, text+name, "A letter from the Ministry of Brown Envelopes came for "+p.Name+"."+name)
}

// logPrivately has a line read otherwise for the others or, if that is empty, not at all.
func (g *Game) logPrivately(p *Player, text, others string) {
	g.log(p.ID, text)
	last := &g.state.Log[len(g.state.Log)-1]
	last.private, last.others = true, others
}
