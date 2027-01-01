package game

import (
	"fmt"
	"slices"
)

// tradesEach is how many times anybody may trade in one turn of the table, whoever's it is. It is far more than anybody needs.
const tradesEach = 6

// marketShut says why a player may not trade in the open companies now, or nothing while they may. It is open at every moment but these:
// between their own roll and the end of their turn, or anybody could sell up to dodge a card or to pay for one; while the table waits for
// their answer; and once they have had their last turn of the game.
func (g *Game) marketShut(p *Player) string {
	s := &g.state
	switch {
	case p.ID == s.TurnID && s.Phase != phaseRoll:
		return "you have rolled, so the market is shut until your turn is over"
	case p.ID != s.TurnID && s.Phase == phaseCard && slices.Contains(s.Waiting, p.ID):
		return "the card on the table needs your answer first"
	case p.ID != s.TurnID && g.leavesTheRest(p), s.Closing != nil && s.Closing.Left == 1 && g.indexOf(p.ID) < g.indexOf(s.TurnID):
		return "you have had your last turn, so the market has shut for you"
	}
	return ""
}

// trade buys or sells shares in one of the open companies, on anybody's turn. The move names the price and the shares already held, so that
// a report arriving at the same moment never sells anybody something they had not seen, and pressing twice never buys twice.
func (g *Game) trade(p *Player, a Action) error {
	if why := g.marketShut(p); why != "" {
		return refuse("%s", why)
	}
	i := slices.IndexFunc(g.state.Companies, func(l Listing) bool { return l.ID == a.CompanyID })
	if i < 0 {
		return refuse("that company is no longer listed")
	}
	if a.Price != g.state.Companies[i].Price || a.Held != p.sharesIn(a.CompanyID) {
		return refuse("things have just changed. Have another look before you decide")
	}
	if p.trades.turn != g.state.TurnNo {
		p.trades = trades{turn: g.state.TurnNo}
	}
	if p.trades.made >= tradesEach {
		return refuse("that is enough trading for one turn. The market will still be there on the next")
	}
	move, name := g.invest, g.state.Companies[i].Name
	if a.Type == "divest" {
		move = g.divest
	}
	if err := move(p, i, a.Qty); err != nil {
		return err
	}
	p.trades.made++
	g.inOneLine(p, a, name)
	return nil
}

// trades counts what a player has done on the market in the latest turn in which they did anything there.
type trades struct {
	turn, made int
	lines      []tradeLine
}

// tradeLine is what the log says about a player's trades in one company in one turn.
type tradeLine struct {
	company      string
	seq          int
	bought, sold int
}

// inOneLine keeps a player's trades in one company to one line of the log each turn, or somebody buying and selling for the fun of it would push
// out everything else.
func (g *Game) inOneLine(p *Player, a Action, name string) {
	t, last := &p.trades, &g.state.Log[len(g.state.Log)-1]
	i := slices.IndexFunc(t.lines, func(l tradeLine) bool { return l.company == a.CompanyID })
	if i < 0 {
		i, t.lines = len(t.lines), append(t.lines, tradeLine{company: a.CompanyID})
	}
	l := &t.lines[i]
	if a.Type == "divest" {
		l.sold += a.Qty
	} else {
		l.bought += a.Qty
	}
	before := l.seq
	l.seq = last.Seq
	if before == 0 {
		return
	}
	last.private, last.others = false, "" // without the tax
	last.Text = fmt.Sprintf("%s has traded in %s this turn: %d shares bought and %d sold.", p.Name, name, l.bought, l.sold)
	g.state.Log = slices.DeleteFunc(g.state.Log, func(e LogEntry) bool { return e.Seq == before && e.Part == 0 })
}

func (p *Player) sharesIn(companyID string) int {
	if h := p.stakeIn(companyID); h != nil {
		return h.Qty
	}
	return 0
}

// trading is the move to buy or sell shares as things stand.
func (g *Game) trading(p *Player, move, companyID string, qty int) Action {
	a := Action{Type: move, CompanyID: companyID, Qty: qty, Held: p.sharesIn(companyID)}
	for _, l := range g.state.Companies {
		if l.ID == companyID {
			a.Price = l.Price
		}
	}
	return a
}
