package game

import (
	"slices"
	"strings"
)

// Living in a car happens to people with jobs. It buys a little time here and very little else, and asking for help is nearly always the
// better answer. Only the player it happens to is ever told: the table sees their cash change, and no word or part of it that says why.
const (
	sleepPaydays   = 3 // the longest anybody does it
	sleepCosts     = 180
	goHomeCost     = 250
	helpPaydays    = 2  // at half what their home costs
	rentPercent    = 45 // of living costs, for somebody without a mortgage
	tightPercent   = 10 // of salary left each month, or less
	lateRedundancy = 5  // turns
	lateScore      = "late"
	oddsAndEnds    = "Odds and ends" // to the table, whatever it was

	homeHelp = 0
	homeCar  = 1
	homeStay = 2
)

// mishapPercent is how likely something is to go wrong by each payday.
var mishapPercent = [sleepPaydays]int{30, 50, 70}

type mishap struct {
	ID     string `json:"id"`
	Text   string `json:"text"`
	Salary int    `json:"salary"` // percent of a month's
	Cost   int    `json:"cost"`
	Score  int    `json:"score"`
}

type sleepingContent struct {
	Title      string   `json:"title"`
	Body       string   `json:"body"`
	Answers    []string `json:"answers"`
	Notes      []string `json:"notes"`
	Results    []string `json:"results"`
	TableTitle string   `json:"tableTitle"` // what everybody else sees
	TableBody  string   `json:"tableBody"`
	Help       string   `json:"help"`
	Mishaps    []mishap `json:"mishaps"`
	Home       string   `json:"home"`
	Autumn     string   `json:"autumn"`
	Room       string   `json:"room"` // the same, for somebody without a mortgage
	Died       string   `json:"died"`
	Asked      string   `json:"asked"`
	Afterwards string   `json:"afterwards"`
}

// tight is a hard month, and what somebody did about it. Nothing in it may go into the state.
type tight struct {
	asked     bool // it comes once a game at most
	redundant int  // the turn they last were
	home      int  // what it costs each month
	rents     bool
	question  *HomeQuestion

	inCar       bool
	paydays     int
	saved, cost int
	had         []string // what has gone wrong

	help int  // paydays still to come at half
	told bool // that help has come
	news string
}

func (p *Player) homeCost() (cost int, rents bool) {
	if home := p.loan(homeLoanID); home != nil {
		return home.Payment, false
	}
	return tens(p.Living * rentPercent / 100), true
}

func (g *Game) hardMonth(p *Player) bool {
	t, f := &p.tight, p.Finances
	home, _ := p.homeCost()
	if t.asked || p.Ring != ringInner || !p.drives() || p.Children > 0 || p.spouse() != nil || p.Residency != nil || home <= sleepCosts || g.inReach(p)*2 >= f.Expenses {
		return false
	}
	return f.Cashflow*100 < p.Salary*tightPercent || p.dearOwed() > 0 || t.redundant > 0 && g.turnsSince(t.redundant) < lateRedundancy
}

// inReach is what somebody could lay their hands on today: cash, and what their shares in the open companies would sell for. Money put
// there on purpose does not make a month hard.
func (g *Game) inReach(p *Player) int {
	money := p.Cash
	for _, l := range g.state.Companies {
		money += p.sharesIn(l.ID) * l.Price
	}
	return money
}

// hardTimes asks somebody whose sums do not work what they will do about it, in place of a bill.
func (g *Game) hardTimes(p *Player) bool {
	if !g.hardMonth(p) {
		return false
	}
	c, t := content().sleeping, &p.tight
	t.asked = true
	t.home, t.rents = p.homeCost()
	fill := func(s string) string { return strings.ReplaceAll(s, "{home}", pounds(t.home)) }
	q := &HomeQuestion{Title: c.Title, Body: fill(c.Body), Mending: Mending{Answers: c.Answers, Costs: []int{0, 0, 0}}}
	for _, note := range c.Notes {
		q.Notes = append(q.Notes, fill(note))
	}
	t.question = q
	g.show(p, Card{Kind: kindBill, Title: c.TableTitle, Body: c.TableBody, home: &q.Mending})
	return true
}

// settleHome never marks the card as taken, which would tell the table that this was no ordinary bill.
func (g *Game) settleHome(p *Player, chosen, does int) {
	t := &p.tight
	g.state.Card.home.Outcome = &MendingOutcome{Chosen: chosen, Text: content().sleeping.Results[does]}
	switch does {
	case homeHelp:
		t.help = helpPaydays
	case homeCar:
		t.inCar = true
	}
}

// saveOnHome is what comes in with a payday, so that it helps to pay for the month. It is in no figure that decides whether somebody may
// leave The Grind.
func (p *Player) saveOnHome() (brings int) {
	t := &p.tight
	if t.help > 0 {
		t.help--
		if !t.told {
			t.told, t.news = true, content().sleeping.Help
		}
		brings += t.home / 2
	}
	if t.inCar {
		t.paydays++
		t.saved += t.home - sleepCosts
		brings += t.home - sleepCosts
	}
	return brings
}

// nightsInCar is what goes wrong by a payday, never the same thing twice. The third is the end of it.
func (g *Game) nightsInCar(p *Player) {
	t, c := &p.tight, content().sleeping
	if !t.inCar {
		return
	}
	defer p.inOneFigure()
	if g.chance(mishapPercent[t.paydays-1]) {
		m := pick(g, slices.DeleteFunc(slices.Clone(c.Mishaps), func(m mishap) bool { return slices.Contains(t.had, m.ID) }))
		t.had = append(t.had, m.ID)
		t.lose(p, m.Cost+p.Salary*m.Salary/100)
		if m.Score != 0 {
			g.mark(p, lateScore, m.Score)
		}
		t.news = andThen(t.news, m.Text)
	}
	if t.paydays == sleepPaydays {
		words := c.Autumn
		if t.rents {
			words = c.Room
		}
		p.leaveSleeping(words, goHomeCost)
	}
}

// lose never takes more than they have.
func (t *tight) lose(p *Player, amount int) {
	amount = min(amount, max(0, p.Cash))
	t.cost += amount
	p.pay(-amount, oddsAndEnds)
}

// inOneFigure puts what went wrong by a payday in with that payday, or the table could tell from the amount what it was.
func (p *Player) inOneFigure() {
	day := -1
	for i, m := range p.CashMoves {
		if m.Why == fullPayday || m.Why == shortPayday {
			day = i
		}
	}
	if day < 0 {
		return
	}
	kept := slices.Clone(p.CashMoves[:day+1])
	for _, m := range p.CashMoves[day+1:] {
		if m.Why == oddsAndEnds {
			kept[day].Change += m.Change
		} else {
			kept = append(kept, m)
		}
	}
	p.CashMoves = kept
}

// indoors ends it because of something else that has happened.
func (p *Player) indoors() { p.leaveSleeping(content().sleeping.Home, goHomeCost) }

func (p *Player) leaveSleeping(words string, cost int) {
	t := &p.tight
	if !t.inCar {
		return
	}
	t.inCar = false
	t.lose(p, cost)
	if t.paydays > 0 {
		paydays := "one payday"
		if t.paydays > 1 {
			paydays = []string{"two", "three"}[t.paydays-2] + " paydays"
		}
		words += " " + strings.NewReplacer("{saved}", pounds(t.saved), "{cost}", pounds(t.cost), "{paydays}", paydays).Replace(content().sleeping.Afterwards)
	}
	t.news = andThen(t.news, words)
}

// goHome ends it before a roll, either by going home or by asking for help, which costs nothing.
func (g *Game) goHome(p *Player, option int) error {
	switch {
	case p.ID != g.state.TurnID || g.state.Phase != phaseRoll:
		return refuse("decide that on your own turn, before rolling")
	case !p.tight.inCar:
		return refuse("you are at home already")
	case option != 0 && option != 1:
		return refuse("choose one of the answers")
	}
	p.tight.news = ""
	if option == 0 {
		p.indoors()
		return nil
	}
	p.leaveSleeping(content().sleeping.Asked, 0)
	p.tight.help = helpPaydays
	return nil
}

// sleepingOf is a copy of all this for the player themselves, or nil if there is nothing to say.
func (g *Game) sleepingOf(p *Player) *Sleeping {
	t := &p.tight
	s := &Sleeping{InCar: t.inCar, Home: t.home, Costs: sleepCosts, GoHome: min(goHomeCost, max(0, p.Cash)), Paydays: t.paydays, Left: sleepPaydays - t.paydays, Saved: t.saved, Cost: t.cost, Help: t.help, News: t.news}
	if c := g.state.Card; c != nil && c.home != nil && p.ID == g.state.TurnID {
		q := *t.question
		s.Question = &q
	}
	if s.Question == nil && !s.InCar && s.Help == 0 && s.News == "" {
		return nil
	}
	return s
}
