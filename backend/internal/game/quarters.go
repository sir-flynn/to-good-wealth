package game

// The four quarters of The Good Life, one after each payday. Whoever's things in one pay the most runs it.

const (
	quarterCount  = 4
	quarterSpaces = outerSize / quarterCount

	// Where a big deal is to stand, by the option of "buy".
	standsHere = 0
	standsNext = 1
)

// quarterOf is the quarter that a space of the outer ring lies in, from 1.
func quarterOf(space int) int { return space/quarterSpaces + 1 }

// layQuarters puts the four on the table as the game starts, with nobody running any of them.
func (g *Game) layQuarters() {}

// settleIn gives something new in The Good Life the quarter it stands in for good: a hotel's own, and otherwise the one its owner stands in or
// the next. It does nothing in The Grind, nor for shares.
func (g *Game) settleIn(p *Player, h *Holding, option int) {}

// settleCarried does the same for everything that somebody brings out of The Grind.
func (g *Game) settleCarried(p *Player) {}

// quartersFrom is where a big deal could stand: the quarter the player is in, and the next.
func (g *Game) quartersFrom(p *Player) []int { return nil }

// countQuarters works out who runs what, after every move and every departure until the final count. Whoever ran one keeps it if they are level.
func (g *Game) countQuarters() {}

// strengthIn is what a player's things in a quarter pay each payday, with work that has been paid for and has not stopped. It is never below nought.
func (g *Game) strengthIn(p *Player, quarter int) int { return 0 }

// runnerOf is who runs a quarter, by id, or nobody.
func (g *Game) runnerOf(quarter int) string { return "" }

// wouldWin reports whether a player who does not run a quarter would, if their things there paid this much more.
func (g *Game) wouldWin(p *Player, quarter, adds int) bool { return false }

// inHand is what the quarters somebody runs would bring them today. It is nothing once they have been counted.
func (g *Game) inHand(p *Player) int { return 0 }
