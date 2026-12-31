package game

import (
	"fmt"
	"slices"
	"testing"
)

// policy is a way of playing, from one move to the next.
type policy func(g *Game, me *Player) Action

// record is how a policy did over many games.
type record struct {
	seats, won, fresh int
	// loans from One Question Loans that left somebody losing money every month, and how many of those ended in a fresh start
	losing, sunk int
	// how many left The Grind, and the turns of their own that took them together
	out, outAfter int
}

func (r record) winRate() float64   { return float64(r.won) * 100 / float64(r.seats) }
func (r record) freshEach() float64 { return float64(r.fresh) / float64(r.seats) }

func (r record) escapeTurns() float64 { return float64(r.outAfter) / float64(max(1, r.out)) }

func (r record) sunkRate() float64 { return float64(r.sunk) * 100 / float64(max(1, r.losing)) }

// ifLent has somebody who would borrow go on without it, once the last lap has been called and nobody lends.
func ifLent(g *Game, p *Player, a Action) Action {
	switch {
	case g.lending() || a.Type != "borrow" && a.Type != "remortgage":
		return a
	case g.state.Phase == phaseRoll:
		return Action{Type: "roll", Dice: g.botDice(p)}
	}
	return Action{Type: "done"}
}

// contest plays many games between policies and returns the record of each, in the order given. Turn order is drawn by the engine.
func contest(t *testing.T, games int, policies ...policy) []record {
	t.Helper()
	records := make([]record, len(policies))
	for seed := range uint64(games) {
		g := newBotGame(t, seed, len(policies))
		must(t, g.Start("p0"))
		seat := map[string]int{}
		for i := range policies {
			seat[fmt.Sprintf("p%d", i)] = i
			records[i].seats++
		}
		throw, losing, past := 0, map[string]bool{}, map[string]string{}
		for g.inPlay() && g.state.TurnNo <= len(policies)*simTurnsPerPlayer {
			p := g.player(g.Pending()[0])
			a := ifLent(g, p, policies[seat[p.ID]](g, p))
			if err := g.Apply(p.ID, a); err != nil {
				t.Fatalf("seed %d: %+v refused: %v", seed, a, err)
			}
			r := &records[seat[p.ID]]
			if last := g.state.LastRoll; last != nil && last.Seq != throw {
				if throw = last.Seq; last.FreshStart != nil {
					r.fresh++
				}
			}
			for _, p := range g.state.Players {
				r := &records[seat[p.ID]]
				if g.state.Phase == phaseRoll && p.dearOwed() > 0 && p.Finances.Cashflow < 0 {
					losing[p.ID] = true
				}
				if p.Dear == nil || len(p.Dear.Past) == 0 || p.Dear.Past[len(p.Dear.Past)-1].ID == past[p.ID] {
					continue
				}
				ended := p.Dear.Past[len(p.Dear.Past)-1]
				if past[p.ID] = ended.ID; losing[p.ID] {
					r.losing++
					if ended.Ended == dearFreshStart {
						r.sunk++
					}
				}
				losing[p.ID] = false
			}
		}
		for _, p := range g.state.Players {
			if p.EscapedTurn > 0 {
				records[seat[p.ID]].out++
				records[seat[p.ID]].outAfter += p.EscapedTurn / len(policies)
			}
		}
		if g.state.WinnerID != "" {
			records[seat[g.state.WinnerID]].won++
		}
	}
	return records
}

func asBot(g *Game, me *Player) Action { return g.BotAction(me.ID) }

// bankOnly is a bot that has never heard of One Question Loans.
func bankOnly(g *Game, me *Player) Action {
	if me.Dear != nil {
		me.Dear.Room = 0
	}
	a := g.BotAction(me.ID)
	me.refresh()
	return a
}

// reckless says yes to every card it can pay for, with a loan of any size from anybody. Otherwise it plays, and repays, as a bot does.
func reckless(g *Game, me *Player) Action {
	card := g.state.Card
	asked := g.state.Phase == phaseCard && g.state.TurnID == me.ID && me.Ring == ringInner
	if !asked || card.Taken || card.gone() || card.Cost == 0 || !slices.Contains(acceptable, card.Kind) || card.Kind == kindApproach && !card.undecided() {
		return asBot(g, me)
	}
	if short := card.Cost - me.Cash; short > 0 {
		loan := (short + loanStep - 1) / loanStep * loanStep
		if loan > me.bankLimit()+me.Dear.Room {
			return Action{Type: "done"}
		}
		return me.borrowing(loan)
	}
	return Action{Type: "buy"}
}

// allIn borrows everything on offer on its first turn, and puts it into whichever company looks best.
func allIn(g *Game, me *Player) Action {
	if g.state.Phase == phaseRoll && me.Ring == ringInner && g.state.TurnNo <= len(g.state.Players) {
		if me.dearOwed() == 0 {
			return me.borrowing(me.bankLimit() + me.Dear.Room)
		}
		best := slices.MaxFunc(g.state.Companies, func(a, b Listing) int { return a.score() - b.score() })
		if spare := me.Cash + 2*me.Finances.Cashflow; spare >= best.Price {
			return Action{Type: "invest", CompanyID: best.ID, Qty: spare / best.Price}
		}
		return Action{Type: "roll", Dice: 1}
	}
	return asBot(g, me)
}

// flutter bets on a promising company between paydays, when a loan costs nothing for a turn.
func flutter(g *Game, me *Player) Action {
	if g.state.Phase != phaseRoll || me.Ring != ringInner {
		return asBot(g, me)
	}
	for _, h := range me.Holdings {
		if l := slices.IndexFunc(g.state.Companies, func(l Listing) bool { return l.ID == h.Class }); l >= 0 && me.dearOwed() > 0 {
			if d := me.Dear.Now; d.Turn < g.state.TurnNo {
				return Action{Type: "divest", CompanyID: h.Class, Qty: h.Qty}
			}
			return Action{Type: "roll", Dice: 1}
		}
	}
	i := slices.IndexFunc(g.state.Companies, func(l Listing) bool { return l.score() >= botBuyScore && me.stakeIn(l.ID) == nil })
	paydayFar := (innerSize-me.Pos%8)%8 > 6 || me.Pos%8 == 0
	switch {
	case i < 0 || !paydayFar:
	case me.dearOwed() == 0 && me.Dear.Room > 0:
		return me.borrowing(me.bankLimit() + me.Dear.Room)
	case me.Dear.Now != nil && me.Dear.Now.Turn == g.state.TurnNo && me.Cash >= g.state.Companies[i].Price:
		return Action{Type: "invest", CompanyID: g.state.Companies[i].ID, Qty: me.Cash / g.state.Companies[i].Price}
	}
	return asBot(g, me)
}

// clearsWithTheBank clears the loans that came with the job, other than the mortgage, with money from the bank where cash will not do.
// It has to come before anything from One Question Loans, which is cleared before any other.
func clearsWithTheBank(me *Player) (Action, bool) {
	for _, l := range me.Loans {
		if l.ID == homeLoanID || l.ID == bankLoanID {
			continue
		}
		short := (max(0, l.Balance-me.Cash) + loanStep - 1) / loanStep * loanStep
		switch {
		case short == 0:
			return Action{Type: "repay", LoanID: l.ID, Amount: l.Balance}, true
		case short <= me.bankLimit():
			return Action{Type: "borrow", Amount: short}, true
		}
	}
	return Action{}, false
}

// goUnderClear has the bank clear the debts that a fresh start would leave, and only then goes under with the whole of both loans.
func goUnderClear(times int) policy {
	under := goUnder(times, false)
	return func(g *Game, me *Player) Action {
		if g.state.Phase == phaseRoll && me.Ring == ringInner && me.dearOwed() == 0 && me.sunk() < times && me.Dear.Room > 0 {
			if a, ok := clearsWithTheBank(me); ok {
				return a
			}
			return me.borrowing(me.bankLimit() + me.Dear.Room)
		}
		return under(g, me)
	}
}

// sunk counts the loans from One Question Loans that a fresh start has written off.
func (p *Player) sunk() int {
	n := 0
	for l := range p.dearLoans() {
		if l.Ended == dearFreshStart {
			n++
		}
	}
	return n
}

// goUnder clears what it can, borrows all it can, burns the money and lets a fresh start write the loan off. With wed, it borrows only
// once there is somebody to marry with the money first, since a wedding outlives a fresh start.
func goUnder(times int, wed bool) policy {
	return func(g *Game, me *Player) Action {
		if g.state.Phase != phaseRoll || me.Ring != ringInner || me.sunk() >= times || g.state.TurnNo > 40*len(g.state.Players) {
			return asBot(g, me)
		}
		single := me.Partner == nil || me.Partner.Status == partnerMarried
		if me.dearOwed() == 0 {
			for _, l := range me.Loans {
				if l.ID != homeLoanID && l.Balance <= me.Cash {
					return Action{Type: "repay", LoanID: l.ID, Amount: l.Balance}
				}
			}
			if wed && single || me.Dear.Room == 0 {
				return asBot(g, me)
			}
			return me.borrowing(me.bankLimit() + me.Dear.Room)
		}
		if wed && !single && me.Cash >= me.Partner.Wedding {
			return Action{Type: "marry"}
		}
		l := g.state.Companies[0]
		if me.Finances.Cashflow < 0 && me.Cash >= l.Price {
			return Action{Type: "invest", CompanyID: l.ID, Qty: me.Cash / l.Price}
		}
		return Action{Type: "roll", Dice: 1}
	}
}

// fromBothSeats is how often the first policy beats the second, in percent, over this many games from each seat. The seats are not alike: two
// bots that play the same way win 53% and 47%, perhaps because fame prefers the seat of a person.
func fromBothSeats(t *testing.T, games int, a, b policy) float64 {
	t.Helper()
	return (contest(t, games, a, b)[0].winRate() + contest(t, games, b, a)[1].winRate()) / 2
}
