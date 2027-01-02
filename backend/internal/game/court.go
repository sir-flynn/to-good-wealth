package game

import (
	"fmt"
	"slices"
	"strings"
)

// The kinds of grounds there are for a lawsuit.
const (
	groundWorks  = "works"  // cheap works beside something of theirs
	groundStaff  = "staff"  // their people were hired away
	groundStay   = "stay"   // they stayed in a hotel that had been let run down
	groundUnpaid = "unpaid" // they were a supplier, and were not paid in full
)

// How far a case has got, how it may be answered, and how it may end.
const (
	suitServed   = "served"
	suitFighting = "fighting"
	suitOver     = "over"

	pleadSilent = -1 // nobody answered
	pleadSettle = 0
	pleadSorry  = 1
	pleadFight  = 2

	endSettled = "settled"
	endSorry   = "sorry"
	endWon     = "won" // by whoever sued
	endLost    = "lost"
	saysFight  = "fight"
)

const (
	restRounds = 2 // after a case, before anybody may sue the same player again
	lastCases  = 3 // rounds from the end in which no case may start, so that every one can be heard
	casesKept  = 4 // of those that are over

	// What each result does to the names of the two.
	namePaidUp   = 1 // for whoever hears a sorry, or lets something go
	nameSorry    = -1
	nameWonSuit  = 2
	nameLostCase = -3 // for either side
	nameCleared  = 3
)

type courtContent struct {
	Grounds  map[string][]string `json:"grounds"`  // what was done, by kind. {name} is who did it
	Evidence map[string]evidence `json:"evidence"` // by kind
	Won      []string            `json:"won"`      // the judge, for whoever sued. {from} sued {to}
	Lost     []string            `json:"lost"`
	Settled  []string            `json:"settled"`
	Sorry    []string            `json:"sorry"`
	Silent   []string            `json:"silent"`
}

// courtroom is what the court knows and does not tell.
type courtroom struct {
	last    int // case numbers survive a rematch, so that no page takes a new case for one it has told
	facts   map[string]caseFacts
	harmed  map[pair]int   // the turn on which one last harmed the other
	truce   map[pair]int   // the turn from which one may sue the other again
	rested  map[string]int // the turn from which anybody may sue a player again
	ended   map[string]int // the turn on which a case ended
	taken   map[string]int // from each player so far, in money and in points of their name
	shamed  map[string]int
	unknown map[string]int // what somebody has done for their name before anybody knows them
	debts   []debt
}

type pair struct{ by, to string }

func newCourtroom(last int) courtroom {
	return courtroom{
		last: last, facts: map[string]caseFacts{}, harmed: map[pair]int{}, truce: map[pair]int{}, rested: map[string]int{}, ended: map[string]int{},
		taken: map[string]int{}, shamed: map[string]int{}, unknown: map[string]int{},
	}
}

// inRounds is the turn that comes this many rounds of the table from now.
func (g *Game) inRounds(n int) int { return g.turnsTaken() + n*len(g.state.Players) }

// openSuit finds the case that is not over yet and fits.
func (g *Game) openSuit(fits func(Suit) bool) *Suit {
	i := slices.IndexFunc(g.state.Suits, func(s Suit) bool { return s.Phase != suitOver && fits(s) })
	if i < 0 {
		return nil
	}
	return &g.state.Suits[i]
}

// caseToAnswer is the case that a player has to answer before they roll.
func (g *Game) caseToAnswer(p *Player) *Suit {
	return g.openSuit(func(s Suit) bool { return s.ToID == p.ID && s.Phase == suitServed })
}

// plead answers a case: 0 settles, 1 says sorry and 2 fights. Below that nobody has answered, which settles it too.
func (g *Game) plead(p *Player, ref string, option int) error {
	s := g.caseToAnswer(p)
	switch {
	case p.ID != g.state.TurnID || g.state.Phase != phaseRoll:
		return refuse("you answer a case at the start of your own turn")
	case s == nil || s.ID != ref:
		return refuse("there is no such case to answer")
	case option < pleadSilent || option > pleadFight:
		return refuse("you can settle, say sorry or fight")
	}
	g.priceSuit(s)
	from := g.player(s.FromID)
	answered := Happening{Kind: saysSuitAnswered, PlayerID: p.ID, OtherID: from.ID, Ref: s.ID}
	words := content().court
	switch option {
	case pleadFight:
		s.Phase = suitFighting
		g.court.taken[p.ID] += s.Costs
		g.makePay(p, nil, s.Costs, s.ID, "Court costs", "")
		g.priceSuit(s)
		g.log(p.ID, fmt.Sprintf("%s will fight %s in court.", p.Name, from.Name))
		answered.Result = saysFight
		g.tell(answered)
		return nil
	case pleadSorry:
		g.payUp(s, s.Sorry, "Paid for the harm to "+from.Name, "Sorry, from "+p.Name)
		g.endSuit(s, SuitOutcome{Result: endSorry, Paid: s.Sorry, Changes: g.changeNames(p, nameSorry, from, namePaidUp), Line: pick(g, words.Sorry)})
		g.log(p.ID, fmt.Sprintf("%s said sorry to %s and paid %s.", p.Name, from.Name, pounds(s.Sorry)))
		answered.Result = endSorry
	default:
		lines := words.Settled
		if option == pleadSilent {
			lines = words.Silent
		}
		g.payUp(s, s.Settle, "Settled with "+from.Name, "Settlement from "+p.Name)
		g.endSuit(s, SuitOutcome{Result: endSettled, Paid: s.Settle, Changes: []NameChange{}, Line: pick(g, lines)})
		g.log(p.ID, fmt.Sprintf("%s settled with %s for %s.", p.Name, from.Name, pounds(s.Settle)))
		answered.Result = endSettled
	}
	g.tell(answered)
	return nil
}

// payUp ends a case out of court: whoever was sued pays, and whoever sued gets their fee back as well.
func (g *Game) payUp(s *Suit, amount int, why, whyTo string) {
	from, to := g.player(s.FromID), g.player(s.ToID)
	g.court.taken[to.ID] += amount
	g.court.taken[from.ID] -= s.Fee
	from.pay(s.Fee, "Court fee returned")
	g.makePay(to, from, amount, s.ID, why, whyTo)
}

// hear decides a case on its three facts. Nobody has to do anything.
func (g *Game) hear(s *Suit) {
	g.priceSuit(s)
	from, to, facts := g.player(s.FromID), g.player(s.ToID), g.court.facts[s.ID]
	fromWas, toWas := from.repute(), to.repute()
	out := SuitOutcome{Result: endLost, Chance: facts.chance(witness(from, to)), Facts: facts.told()}
	words, notes := content().court, ""
	if g.chance(out.Chance) {
		out.Result, out.Paid, out.Line = endWon, s.Lose, pick(g, words.Won)
		if g.coverHelps(s) {
			notes = fmt.Sprintf(" The name of %s's house brought it down, which it does once.", to.Name)
			if to.Cover {
				notes = fmt.Sprintf(" The cover that %s had paid up brought it down, and has now been used.", to.Name)
				out.cover = notes
			}
			g.takeCover(to)
		}
		g.court.taken[to.ID] += out.Paid
		g.court.taken[from.ID] -= s.Fee
		g.makePay(to, from, out.Paid, s.ID, "Lost in court to "+from.Name, "Won in court against "+to.Name)
		notes += makeUp(from, s.Fee-out.Paid, "Court fee returned")
		out.Changes = g.changeNames(to, nameLostCase, from, nameWonSuit)
		g.lostCase(to, s.ID, 100-out.Chance, s.Costs+out.Paid, toWas)
		g.log(from.ID, fmt.Sprintf("%s won in court against %s, who pays %s.", from.Name, to.Name, pounds(out.Paid)))
	} else {
		costs := 0 // there are none for somebody who never had the time to answer
		if s.Phase == suitFighting {
			costs = min(s.Costs, g.courtRoom(from))
			g.court.taken[to.ID] -= s.Costs
			notes = makeUp(to, s.Costs-costs, "Court costs returned")
		}
		out.Paid, out.Line = -costs, pick(g, words.Lost)
		g.court.taken[from.ID] += costs
		g.makePay(from, to, costs, s.ID, "Lost in court to "+to.Name, "Costs back from "+from.Name)
		out.Changes = g.changeNames(from, nameLostCase, to, nameCleared)
		g.lostCase(from, s.ID, out.Chance, s.Fee+costs, fromWas)
		g.log(from.ID, fmt.Sprintf("%s lost in court to %s.", from.Name, to.Name))
	}
	g.endSuit(s, out, notes)
	g.tell(Happening{Kind: saysSuitHeard, PlayerID: from.ID, OtherID: to.ID, Ref: s.ID, Amount: max(out.Paid, -out.Paid), Result: out.Result})
}

// endSuit closes a case, tells both sides how, with any notes after the judge's line, and lets whoever was sued alone for a while. It goes to the end of the list, which is in
// the order that cases ended.
func (g *Game) endSuit(s *Suit, out SuitOutcome, notes ...string) {
	from, to := g.player(s.FromID), g.player(s.ToID)
	if out.Facts == nil {
		out.Facts = []SuitFact{}
	}
	out.Line = strings.NewReplacer("{from}", from.Name, "{to}", to.Name).Replace(out.Line) + strings.Join(notes, "")
	if late := g.lateOn(s.ID); late.amount > 0 && late.to != "" {
		out.Line += fmt.Sprintf(" The last %s comes out of %s's next payday.", pounds(late.amount), g.player(late.from).Name)
	}
	s.Phase, s.Outcome = suitOver, &out
	g.court.rested[to.ID] = g.inRounds(restRounds)
	g.court.ended[s.ID] = g.turnsTaken()
	g.shutFile(s.ID, from.ID, to.ID)
	done := *s
	g.state.Suits = append(slices.DeleteFunc(slices.Clone(g.state.Suits), func(o Suit) bool { return o.ID == done.ID }), done)
	g.tidySuits()
}

// tidySuits drops cases that have been over for longest. None goes before both sides have had a turn on which to be told.
func (g *Game) tidySuits() {
	over := 0
	for _, s := range g.state.Suits {
		if s.Phase == suitOver {
			over++
		}
	}
	g.state.Suits = slices.DeleteFunc(g.state.Suits, func(s Suit) bool {
		if s.Phase != suitOver || over <= casesKept || g.turnsTaken() <= g.court.ended[s.ID]+len(g.state.Players) {
			return false
		}
		over--
		delete(g.court.ended, s.ID)
		return true
	})
}

// shutFile takes back what was kept to either side, once there is no more use for it.
func (g *Game) shutFile(id string, players ...string) {
	delete(g.court.facts, id)
	for _, p := range players {
		g.Confide(p, id, "")
	}
}

// hearTheRest decides whatever is still open when the game ends, so that everybody's name is settled before the points are counted. It
// returns those cases, in the order they were heard.
func (g *Game) hearTheRest() []Suit {
	var heard []Suit
	for {
		s := g.openSuit(func(Suit) bool { return true })
		if s == nil {
			return heard
		}
		g.hear(s)
		heard = append(heard, g.state.Suits[len(g.state.Suits)-1])
	}
}

// coverHelps reports whether paid-up cover makes what somebody has to pay any less. Where the court could take no more than that from them
// anyway, it is kept for another day.
func (g *Game) coverHelps(s *Suit) bool {
	to := g.player(s.ToID)
	if !to.covered() {
		return false
	}
	bare := *s
	uncover := to.hideCover()
	g.priceSuit(&bare)
	uncover()
	return bare.Lose > s.Lose
}

// leaveCourt drops everything that somebody who has left had to do with. Whoever they were up against gets their fee or their costs back.
func (g *Game) leaveCourt(id string) {
	for _, p := range g.state.Players {
		p.Grounds = slices.DeleteFunc(p.Grounds, func(gr Ground) bool {
			if gr.ByID == id {
				g.shutFile(gr.ID, p.ID)
			}
			return gr.ByID == id
		})
	}
	g.state.Suits = slices.DeleteFunc(g.state.Suits, func(s Suit) bool {
		if s.Phase == suitOver || s.FromID != id && s.ToID != id {
			return false
		}
		if from := g.player(s.FromID); from != nil {
			g.court.taken[from.ID] -= s.Fee
			from.pay(s.Fee, "Court fee returned")
		}
		if to := g.player(s.ToID); to != nil && s.Phase == suitFighting {
			g.court.taken[to.ID] -= s.Costs
			to.pay(s.Costs-g.dropDebt(s.ID), "Court costs returned")
		}
		g.shutFile(s.ID, s.FromID, s.ToID)
		return true
	})
	g.court.debts = slices.DeleteFunc(g.court.debts, func(d debt) bool { return d.from == id || d.to == id })
	g.countOwing()
}
