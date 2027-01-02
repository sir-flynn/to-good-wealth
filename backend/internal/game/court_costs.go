package game

import (
	"fmt"
	"slices"
)

// The most that the court takes from anybody in a game: paydays, and points of their name. So nobody can be sued out of it.
const (
	mostTaken  = 2
	mostShamed = 9
)

// debt is what somebody's cash did not cover. It comes out of their next payday, and nothing they sell or spend first changes that.
type debt struct {
	from, to string // to nobody, it is for the court
	ref      string // the case
	amount   int
}

// courtRoom is how much the court may still take from a player.
func (g *Game) courtRoom(p *Player) int { return max(0, mostTaken*p.Scale-g.court.taken[p.ID]) }

// courtDone reports whether the court has taken so much from a player that it could not even have them pay for this harm.
func (g *Game) courtDone(p *Player, harm int) bool {
	return g.courtRoom(p) < harm || g.court.shamed[p.ID] >= mostShamed
}

// priceGround says what suing costs and what it could bring.
func (g *Game) priceGround(p *Player, gr *Ground) {
	by := g.player(gr.ByID)
	gr.Fee = min(gr.Harm/feeShare, g.courtRoom(p)) // whoever has already paid the court its most may still sue
	gr.Win = award(by, gr.Harm, gr.Fee, g.courtRoom(by)-gr.Harm/feeShare)
	gr.Lose = min(gr.Harm/feeShare, max(0, g.courtRoom(p)-gr.Fee))
}

// priceSuit says what each answer costs, until one has been given.
func (g *Game) priceSuit(s *Suit) {
	to := g.player(s.ToID)
	room := g.courtRoom(to)
	if s.Phase == suitServed {
		s.Settle = min(s.Harm*settleTenths/10, room)
		s.Sorry = min(s.Harm, room)
		s.Costs = min(s.Harm/feeShare, room)
		room -= s.Costs
	}
	s.Lose, s.bare = award(to, s.Harm, s.Fee, room), awarded(s.Harm, s.Fee, room)
}

// award is what whoever was sued pays if they lose in court, the other side's fee included. Cover that is paid up halves it.
func award(to *Player, harm, fee, room int) int {
	if to.covered() {
		return min((awardTimes*harm+fee)/2, max(0, room))
	}
	return awarded(harm, fee, room)
}

func awarded(harm, fee, room int) int { return min(awardTimes*harm+fee, max(0, room)) }

// priceCourt keeps every price in court true, since paydays grow and cover is used up.
func (g *Game) priceCourt() {
	for _, p := range g.state.Players {
		for i := range p.Grounds {
			g.priceGround(p, &p.Grounds[i])
		}
	}
	for i := range g.state.Suits {
		if s := &g.state.Suits[i]; s.Phase != suitOver {
			g.priceSuit(s)
		}
	}
}

// makePay has one player pay another, or the court if there is nobody else. What they cannot pay today is owed.
func (g *Game) makePay(from, to *Player, amount int, ref, why, whyTo string) {
	now := min(amount, from.Cash)
	from.pay(-now, why)
	owed := debt{from: from.ID, ref: ref, amount: amount - now}
	if to != nil {
		to.pay(now, whyTo)
		owed.to = to.ID
	}
	if owed.amount > 0 {
		g.court.debts = append(g.court.debts, owed)
		g.countOwing()
	}
}

// makeUp has the court itself give back what whoever won had paid it, if the other side cannot be made to, and says so.
func makeUp(p *Player, amount int, why string) string {
	if amount <= 0 {
		return ""
	}
	p.pay(amount, why)
	return fmt.Sprintf(" The court itself gives %s back %s of what the case cost them.", p.Name, pounds(amount))
}

// collect takes what a player owes out of a payday, oldest first, and passes it on.
func (g *Game) collect(p *Player) {
	if p.Owing == 0 {
		return
	}
	for i := range g.court.debts {
		d := &g.court.debts[i]
		if d.from != p.ID || p.Cash == 0 {
			continue
		}
		now := min(d.amount, p.Cash)
		d.amount -= now
		if to := g.player(d.to); to != nil {
			p.pay(-now, "Owed to "+to.Name)
			to.pay(now, "Owed by "+p.Name)
		} else {
			p.pay(-now, map[bool]string{true: "Owed to the Ministry", false: "Owed to the court"}[d.ref == refMinistry])
		}
	}
	g.court.debts = slices.DeleteFunc(g.court.debts, func(d debt) bool { return d.amount == 0 })
	g.countOwing()
}

func (g *Game) countOwing() {
	for _, p := range g.state.Players {
		p.Owing = 0
		for _, d := range g.court.debts {
			if d.from == p.ID {
				p.Owing += d.amount
			}
		}
	}
}

// lateOn is what is still owed to the other side of a case.
func (g *Game) lateOn(ref string) debt {
	i := slices.IndexFunc(g.court.debts, func(d debt) bool { return d.ref == ref && d.to != "" })
	if i < 0 {
		return debt{}
	}
	return g.court.debts[i]
}

// dropDebt forgets what was still owed over a case, and says how much it was.
func (g *Game) dropDebt(ref string) int {
	sum := 0
	g.court.debts = slices.DeleteFunc(g.court.debts, func(d debt) bool {
		if d.ref == ref {
			sum += d.amount
		}
		return d.ref == ref
	})
	return sum
}

// changeNames does what a case does to the names of two players, and tells only of what really changed.
func (g *Game) changeNames(a *Player, first int, b *Player, second int) []NameChange {
	changes := []NameChange{}
	for _, x := range []NameChange{{a.ID, first}, {b.ID, second}} {
		if x.Change < 0 { // the court may only take so much
			x.Change = max(x.Change, g.court.shamed[x.PlayerID]-mostShamed)
			g.court.shamed[x.PlayerID] -= x.Change
		}
		if x.Change = g.changeName(g.player(x.PlayerID), x.Change); x.Change != 0 {
			changes = append(changes, x)
		}
	}
	return changes
}

// changeName moves what people make of a player, and says by how much. Nobody is known in The Grind, so there it is kept until they arrive.
func (g *Game) changeName(p *Player, change int) int {
	if p.Fame == nil {
		g.court.unknown[p.ID] += change
		return change
	}
	if change > 0 && p.Fame.Reputation >= hardToImprove {
		change = (change + 1) / 2
	}
	before := p.Fame.Reputation
	g.adjust(p, change)
	return p.Fame.Reputation - before
}

// alreadySaid is what a player had done for their name before anybody knew them.
func (g *Game) alreadySaid(p *Player) int {
	change := g.court.unknown[p.ID]
	delete(g.court.unknown, p.ID)
	return change
}
