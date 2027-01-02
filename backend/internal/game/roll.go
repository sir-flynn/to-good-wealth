package game

import "fmt"

// diceAllowed is the range of dice a player may roll this turn.
func diceAllowed(p *Player) (low, high int) {
	switch {
	case p.Ring == ringOuter && p.BoostTurns > 0:
		return 1, 3
	case p.Ring == ringOuter:
		return 2, 2
	case p.BoostTurns > 0:
		return 1, 2
	}
	return 1, 1
}

func (g *Game) roll(p *Player, count int) error {
	if g.state.Phase != phaseRoll {
		return refuse("you have already rolled")
	}
	if low, high := diceAllowed(p); count < low || count > high {
		if low == high {
			return refuse("roll %d dice this turn", low)
		}
		return refuse("roll between %d and %d dice this turn", low, high)
	}
	if g.caseToAnswer(p) != nil {
		return refuse("answer the case first, and then you can roll")
	}
	if p.BoostTurns > 0 {
		p.BoostTurns--
	}
	g.setOff(p)
	dice, total := make([]int, count), 0
	for i := range dice {
		dice[i] = g.rng.IntN(6) + 1
		total += dice[i]
	}
	throw := &Roll{Seq: g.nextID(), PlayerID: p.ID, Dice: dice, Ring: p.Ring, From: p.Pos}
	g.state.LastRoll, p.Rolled = throw, g.state.TurnNo
	g.log(p.ID, fmt.Sprintf("%s rolled %d.", p.Name, total))
	if p.Ring == ringInner {
		p.sinceTreat++
		g.moveInner(p, total)
	} else {
		g.moveOuter(p, total)
	}
	throw.To = p.Pos
	return nil
}

// setOff puts away whatever a player could have settled or read before this move.
func (g *Game) setOff(p *Player) {
	g.passGrounds(p)
	p.readPost()
	g.passOnQuote(p)
	g.returnUnopened(p)
	g.missDinner(p)
}
