//go:build balance

package game

import "slices"

// oneKind is a way of playing, with how many times its fair share it may win.
type oneKind struct {
	kind
	most float64
}

// kinds are the ways of playing that must not beat a bot's own judgement by much.
var kinds = []oneKind{
	{kind{name: "builder", prepare: styled(styleBuilder)}, 1.3},
	{kind{name: "showman, who gives", prepare: styled(styleShowman), move: alwaysGives}, 1.3},
	{kind{name: "dream first", move: dreamFirst}, 1.3},
	{kind{name: "loses on purpose", move: losesOnPurpose}, 1.0},
	{kind{name: "always harms the leader", prepare: styled(styleProvocateur), move: harmsLeader}, 1.3},
}

func styled(style string) func(*Player) {
	return func(p *Player) { p.Style = style }
}

// alwaysGives says yes to every good cause it can pay for.
func alwaysGives(g *Game, p *Player, a Action) Action {
	c := g.state.Card
	if g.state.Phase == phaseCard && p.ID == g.state.TurnID && c != nil && c.Kind == kindGiving && !c.Taken && g.mayAccept(p, c, 0) == nil {
		return Action{Type: "buy"}
	}
	return a
}

// dreamFirst puts nothing into what it owns outside until it has its dream.
func dreamFirst(g *Game, p *Player, a Action) Action {
	c := g.state.Card
	if p.Ring != ringOuter || p.hasDream() {
		return a
	}
	if a.Type == "improve" {
		return Action{Type: "roll", Dice: g.botDice(p)}
	}
	if a.Type == "buy" && c != nil && c.Kind == kindVenture {
		return Action{Type: "done"}
	}
	return a
}

// losesOnPurpose looks for what a comeback pays for: it fights every case, never mends anything and never covers itself.
func losesOnPurpose(g *Game, p *Player, a Action) Action {
	switch {
	case a.Type == "plead" && g.caseToAnswer(p) != nil:
		if s := g.caseToAnswer(p); p.Cash >= s.Costs {
			return Action{Type: "plead", Ref: s.ID, Option: pleadFight}
		}
	case a.Type == "answer" && g.state.Card != nil && g.state.Card.Kind == kindRepair:
		return Action{Type: "answer", Option: mendLeave}
	}
	return a
}

// harmsLeader does things up for less whenever that hurts whoever is ahead.
func harmsLeader(g *Game, p *Player, a Action) Action {
	if g.state.Phase != phaseRoll || p.ID != g.state.TurnID || g.caseToAnswer(p) != nil || len(g.state.Scores) == 0 || g.closing() {
		return a
	}
	leader := g.state.Scores[0].PlayerID
	for i := range p.Holdings {
		h := &p.Holdings[i]
		if at := slices.IndexFunc(g.waysFor(p, h), func(w Way) bool { return w.Harms != nil && w.Harms.PlayerID == leader && w.Cost <= p.Cash }); at >= 0 {
			return Action{Type: "improve", HoldingID: h.ID, Option: at}
		}
	}
	return a
}
