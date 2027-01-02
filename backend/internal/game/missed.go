package game

import (
	"cmp"
	"slices"
)

// offersNamed is how many of the offers somebody missed they are told by name. A table may play on without them for ever, so the rest are
// only counted.
const offersNamed = 3

// reasonsNamed is how many of the reasons their cash changed they are told.
const reasonsNamed = 3

// SetConnected marks a player as present or away, and keeps what they miss in between. It never affects the rules.
func (g *Game) SetConnected(id string, on bool) {
	p := g.player(id)
	if p == nil {
		return
	}
	p.Connected = on
	p.Asleep = p.Asleep && !on
	switch {
	case g.state.Phase == phaseOver:
		if on && p.Missed != nil {
			p.Missed.back(p.Cash, g.state.TurnNo)
		}
		g.lookedAway(id)
	case !g.inPlay():
	case !on && p.Missed == nil:
		p.startMissing()
	case on && p.Missed != nil && !p.Missed.any():
		p.Missed = nil
	case on && p.Missed != nil:
		p.Missed.back(p.Cash, g.state.TurnNo)
	}
}

// GoToBed is somebody going for the night. They are played for from now on, and have their place back whenever they return.
func (g *Game) GoToBed(id string) error {
	p := g.player(id)
	if p == nil || !g.inPlay() {
		return refuse("there is no game going on")
	}
	g.SetConnected(id, false)
	p.Asleep = true
	if p.bedtime != g.state.TurnNo { // once a turn, or getting up and going back would push everything else out of the log
		p.bedtime = g.state.TurnNo
		g.log(id, p.Name+" has gone to bed. The game plays for them, and keeps their place.")
	}
	g.countCall()
	return nil
}

// away tells whether the table has had to play for somebody who is not there. Somebody who has only just dropped is not away yet, or a
// moment's silence at the right time would keep anybody out of court.
func (p *Player) away() bool { return !p.Connected && p.Missed != nil && p.Missed.Turns > 0 }

// SetStill marks somebody who is connected but has stopped moving, and keeps what they miss until they press something.
func (g *Game) SetStill(id string, on bool) {
	p := g.player(id)
	if p == nil || p.Still == on {
		return
	}
	p.Still = on
	switch {
	case on && p.Missed == nil:
		p.startMissing()
	case on, !p.Connected, p.Missed == nil: // whoever has lost their connection since is told once that is back
	case p.Missed.any():
		p.Missed.back(p.Cash, g.state.TurnNo)
	default:
		p.Missed = nil
	}
}

// SayStill tells the table of it.
func (g *Game) SayStill(id string) {
	if p := g.player(id); p != nil {
		g.log(id, p.Name+" has not moved for two turns. The game plays for them until they do.")
	}
}

// absent tells whether what happens to a player has to be kept for them to read later.
func (p *Player) absent() bool { return !p.Connected || p.Still }

// playedFor tells whether the table makes this player's moves, whether or not they are still at it.
func (p *Player) playedFor() bool { return p.away() || p.Still }

func (p *Player) startMissing() {
	p.Missed = &Missed{Offers: []string{}, Before: p.Cash, After: p.Cash}
}

// note keeps a change in the cash of somebody who may be away, together with the others for the same reason.
func (m *Missed) note(change int, why string) {
	if m == nil {
		return
	}
	if m.changes == nil {
		m.changes = map[string]int{}
	}
	m.changes[why] += change
}

// much grows with everything there is to tell.
func (m *Missed) much() int {
	n := m.Turns + len(m.Offers) + m.More + len(m.Settled) + m.Tax
	if m.VAT {
		n++
	}
	return n
}

// back settles what somebody is told once they return: the cash they have now, and what moved it most.
func (m *Missed) back(cash, turn int) {
	if m.much() == m.told {
		return // they only dropped for a moment, and what they have done since is their own
	}
	m.told, m.backOn = m.much(), turn
	m.After, m.reasons = cash, nil
	for why, change := range m.changes {
		if change != 0 {
			m.reasons = append(m.reasons, CashMove{Change: change, Why: why})
		}
	}
	size := func(c CashMove) int { return max(c.Change, -c.Change) }
	slices.SortFunc(m.reasons, func(a, b CashMove) int {
		return cmp.Or(cmp.Compare(size(b), size(a)), cmp.Compare(a.Why, b.Why))
	})
	m.reasons = m.reasons[:min(len(m.reasons), reasonsNamed)]
}

// haveRead takes the news away once somebody rolls, by when they have had the time to read it. Whoever only came back in this turn has not:
// that very roll may be the press that brought them back.
func (p *Player) haveRead(turn int) {
	if p.Missed != nil && p.Missed.backOn != turn {
		p.Missed = nil
	}
}

func (m *Missed) any() bool { return m.much() > 0 }

// PlayFor makes the neutral move for a person who is not making their own. If they are away or sitting still, it is noted for when they are back.
func (g *Game) PlayFor(id string) error {
	p, action := g.player(id), g.IdleAction(id)
	if p == nil {
		return g.Apply(id, action)
	}
	missed, rolled, resting, offer, suer := p.Missed, p.Rolled, p.Resting, "", ""
	if s := g.caseToAnswer(p); s != nil && action.Type == "plead" {
		suer = g.player(s.FromID).Name
	}
	tax, vat := 0, action.Type == "registerVat"
	if action.Type == "done" {
		offer = g.offered(p)
		tax = g.returnOf(p)
		vat = p.ID == g.state.TurnID && g.state.Card.VAT == askDue && g.state.Card.asks()
	}
	if action.Type == "sendReturn" {
		tax = p.Ministry.Late.owed()
	}
	if action.Type == "tellMinistry" {
		tax = g.reckon(p).Total
	}
	g.standingIn = true // so that nobody is judged by it
	defer func() { g.standingIn = false }()
	if err := g.Apply(id, action); err != nil {
		return err
	}
	p.Missed, p.Rolled, p.Resting = missed, rolled, resting // which a roll of their own would have changed
	if missed != nil && action.Type == "roll" {
		missed.backOn = 0 // the turn they came back in has been taken for them, so their next roll is another
	}
	if missed == nil || !p.absent() || !g.inPlay() {
		return nil
	}
	if action.Type == "roll" {
		missed.Turns++
	}
	missed.Tax += tax
	missed.VAT = missed.VAT || vat
	switch {
	case offer == "":
	case len(missed.Offers) < offersNamed:
		missed.Offers = append(missed.Offers, offer)
	default:
		missed.More++
	}
	if suer != "" && !slices.Contains(missed.Settled, suer) {
		missed.Settled = append(missed.Settled, suer)
	}
	return nil
}

// offered is the title of the card on the table if this player could still say yes to it or sell into it.
func (g *Game) offered(p *Player) string {
	card := g.state.Card
	if p.ID == g.state.TurnID && card.asks() {
		if card.Return != nil || card.VAT == askDue || card.home != nil || card.Row != nil && card.Row.Step == rowNotice {
			return "" // it is sent or answered for them, not turned down, or nobody else's business
		}
		return card.Title
	}
	toBuy := p.ID == g.state.TurnID && !card.Taken && !card.gone() && (card.Kind != kindApproach || card.undecided()) &&
		(card.Kind == kindShares || slices.Contains(acceptable, card.Kind) && g.mayAccept(p, card, 1) == nil)
	if toBuy || slices.ContainsFunc(p.Holdings, card.wants) {
		return card.Title
	}
	return ""
}
