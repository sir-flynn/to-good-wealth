package game

import "fmt"

// The last money: once everybody has had their last turn they say at once, in secret, which quarter the money they have left stands behind.
// Where it stands is only in Mine until the quarters open. Nothing in the state, the log or a refusal may give it away.

// moneyPer is how much of it counts as one pound of what things there pay each payday.
const moneyPer = 10

// backing is what the engine keeps about one player's last money.
type backing struct {
	asked   bool
	amount  int // fixed as the question is put
	quarter int // 1 to 4, or 0 until they have answered
}

func (b backing) strength() int { return b.amount / moneyPer }

// askBacking settles everything that could still change, fixes what everybody has left and puts the question. It reports false if there is
// nobody to ask, or if it has asked already.
func (g *Game) askBacking() bool {
	if g.after.backed {
		return false
	}
	g.after.backed = true
	g.settleTheRest()
	waiting := []string{}
	for _, p := range g.state.Players {
		b := backing{asked: true, amount: p.savings()}
		if p.Ring == ringOuter && b.strength() > 0 {
			p.backing, waiting = b, append(waiting, p.ID)
		}
	}
	if len(waiting) == 0 {
		return false
	}
	s, words := &g.state, content().backing
	s.Card = &Card{ID: fmt.Sprintf("card-%d", g.nextID()), Kind: kindBacking, Title: words.Title, Body: words.Body}
	s.Phase, s.Waiting = phaseCard, waiting
	g.log("", "The last turn is over. Everybody says in secret where their last money stands.")
	return true
}

// settleTheRest is everything that could still change once nobody has another turn. Doing it twice changes nothing.
func (g *Game) settleTheRest() {
	g.lastPost()
	g.clearRows()
	g.letOutTheFree()
	g.finishPaidWorks()
	g.countQuarters()
}

// backQuarter is a player's answer. It cannot be changed.
func (g *Game) backQuarter(p *Player, quarter int) error {
	switch {
	case !g.lastQuestion():
		return refuse("that is a question for after the last turn")
	case quarter < 1 || quarter > len(g.state.Quarters):
		return refuse("there is no such quarter")
	}
	p.backing.quarter = quarter
	g.stopWaitingFor(p.ID)
	return nil
}

// keepSilent is no answer: their money goes where the rules put it for them, once the quarters open.
func (g *Game) keepSilent(p *Player) error {
	g.stopWaitingFor(p.ID)
	return nil
}

// backingOf is what a player may see of their own last money, or nil.
func (g *Game) backingOf(p *Player) *Backing {
	if !p.backing.asked || !g.inPlay() || g.state.Encore != nil {
		return nil
	}
	return &Backing{Amount: p.backing.amount, Strength: p.backing.strength(), Quarter: p.backing.quarter}
}

// backs is which quarter somebody's last money stands behind and what it adds to their things there, or nothing.
func (g *Game) backs(p *Player) (quarter, strength int) {
	switch {
	case !p.backing.asked:
		return 0, 0
	case p.backing.quarter == 0:
		return g.unsaid(p), p.backing.strength()
	}
	return p.backing.quarter, p.backing.strength()
}

// unsaid is where the money of somebody who said nothing goes, by what everybody can see and as if nobody else had any: to a quarter it would
// win them, the one they would win by most. If there is none it goes where their things pay most, or to the quarter of their dream if they own
// nothing that pays. Of two that are level, the lower number.
func (g *Game) unsaid(p *Player) int {
	best, most := 0, 0
	for q := 1; q <= quarterCount; q++ {
		if lead := p.paysIn(q) + p.backing.strength() - g.strongestBut(p, q); g.wouldWin(p, q, p.backing.strength()) && lead > most {
			best, most = q, lead
		}
	}
	if best > 0 {
		return best
	}
	best = quarterOf(g.plotOf(p.DreamID))
	for q := 1; q <= quarterCount; q++ {
		if pays := g.strengthIn(p, q); pays > most {
			best, most = q, pays
		}
	}
	return best
}
