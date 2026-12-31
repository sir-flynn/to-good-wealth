//go:build balance

package game

import (
	"slices"
	"sync"
)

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
	{kind{name: "never buys its dream", move: skipsDream}, 1.3},
	{kind{name: "loses on purpose", move: losesOnPurpose}, 1.0},
	{kind{name: "goes broke on purpose", move: goesBroke}, 1.0},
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

// skipsDream spends nothing on a dream or on the stamps for one, and puts it all into what it owns.
func skipsDream(g *Game, p *Player, a Action) Action {
	c := g.state.Card
	if a.Type == "buyDream" || a.Type == "quickSale" && len(g.saleForDream(p)) > 0 {
		return Action{Type: "roll", Dice: g.botDice(p)}
	}
	if a.Type == "buy" && p.Ring == ringOuter && c != nil && (c.Kind == kindDream || c.Kind == kindVisit) {
		return Action{Type: "done"}
	}
	return a
}

// losesOnPurpose looks for what a comeback pays for. It takes everybody it can to court and fights every case, whatever the chances. It never
// mends anything or takes cover, and never floats a business, since one that is on the market no longer closes.
func losesOnPurpose(g *Game, p *Player, a Action) Action {
	c, mine := g.state.Card, p.ID == g.state.TurnID
	if g.state.Phase == phaseRoll && mine {
		if s := g.caseToAnswer(p); s != nil {
			if p.Cash >= s.Costs {
				return Action{Type: "plead", Ref: s.ID, Option: pleadFight}
			}
			return a
		}
		for i := range p.Grounds {
			if gr := &p.Grounds[i]; !gr.Waits && gr.Fee <= p.Cash && g.cannotSue(p, gr) == "" {
				return Action{Type: "sue", Ref: gr.ID}
			}
		}
	}
	switch {
	case a.Type == "insure":
		return Action{Type: "roll", Dice: g.botDice(p)}
	case a.Type == "answer" && c != nil && c.Kind == kindRepair:
		return Action{Type: "answer", Option: mendLeave}
	case a.Type == "buy" && mine && c != nil && c.Effect == effectFloat:
		return Action{Type: "done"}
	}
	return a
}

// beenBroke holds everybody who has done so once, which is as often as it could pay.
var beenBroke sync.Map

// goesBroke does all of that too. Once its things pay enough for going broke to count, it borrows all that anybody will lend and puts every
// pound into shares, until it cannot meet a payday.
func goesBroke(g *Game, p *Player, a Action) Action {
	if p.habits.freshStart {
		beenBroke.Store(p, true)
	}
	_, been := beenBroke.Load(p)
	half := p.Finances.Passive*100 >= p.Finances.Expenses*brokeCovered
	if p.Ring != ringInner || been || !half && p.dearOwed() == 0 { // what it owes there says that it has begun
		return losesOnPurpose(g, p, a)
	}
	if g.state.Phase != phaseRoll || p.ID != g.state.TurnID {
		return a
	}
	if room := p.bankLimit() + p.Dear.Room; g.lending() && room >= loanStep {
		return p.borrowing(min(room, maxLoan) / loanStep * loanStep)
	}
	if shares := g.state.Companies[0]; p.Cash >= shares.Price {
		return Action{Type: "invest", CompanyID: shares.ID, Qty: min(p.Cash/shares.Price, maxQty)}
	}
	return Action{Type: "roll", Dice: g.botDice(p)}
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
