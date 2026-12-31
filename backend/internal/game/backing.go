package game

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

// askBacking settles everything that could still change, fixes what everybody has left and puts the question. It reports false if there is
// nobody to ask, or if it has asked already.
func (g *Game) askBacking() bool { return false }

// backQuarter is a player's answer. It cannot be changed.
func (g *Game) backQuarter(p *Player, quarter int) error {
	return refuse("that is a question for after the last turn")
}

// keepSilent is no answer: their money goes where the rules put it for them.
func (g *Game) keepSilent(p *Player) error {
	g.stopWaitingFor(p.ID)
	return nil
}

// backingOf is what a player may see of their own last money, or nil.
func (g *Game) backingOf(p *Player) *Backing { return nil }

// backs is which quarter somebody's last money stands behind and what it adds to their things there, or nothing.
func (g *Game) backs(p *Player) (quarter, strength int) { return 0, 0 }
