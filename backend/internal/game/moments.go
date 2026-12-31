package game

import (
	"cmp"
	"slices"
)

// The kinds of moment. All of them happened in front of everybody, so telling them gives nothing away.
const (
	momentOut     = "out"     // left The Grind
	momentDream   = "dream"   // bought their dream
	momentBack    = "back"    // came back from a real loss
	momentFlag    = "flag"    // reached the flag first
	momentClimbed = "climbed" // finished well ahead of where they once were
	momentCourt   = "court"   // won a case against somebody at the table
	momentDeal    = "deal"    // the most they paid for anything
	momentFloated = "floated" // took a business to the stock market
	momentPayday  = "payday"  // their best payday in The Good Life
	momentHonour  = "honour"  // was honoured by the Palace
)

const (
	momentsTold  = 4  // of each player's, at most
	fewestBehind = 15 // points behind the leader, before catching up is a story
	placesUp     = 2  // or this many places
)

// tellFirst is which of them are left out last.
var tellFirst = []string{momentClimbed, momentBack, momentDream, momentHonour, momentOut, momentFlag, momentFloated, momentCourt, momentPayday, momentDeal}

// past is what the engine keeps of somebody's game, to be told once it is over.
type past struct {
	moments []Moment
	low     low
	scale   int // their best payday so far, in The Good Life
}

// low is the furthest that somebody has been behind.
type low struct{ round, place, behind int }

// remember keeps a moment. Of the kinds that can happen many times only the biggest stays.
func (p *Player) remember(m Moment) {
	if m.Kind != momentBack {
		same := func(o Moment) bool { return o.Kind == m.Kind }
		if i := slices.IndexFunc(p.past.moments, same); i >= 0 {
			if p.past.moments[i].Amount >= m.Amount {
				return
			}
			p.past.moments = slices.Delete(p.past.moments, i, i+1)
		}
	}
	p.past.moments = append(p.past.moments, m)
}

// noteMoment picks what is worth remembering out of what the board is told. After the end there is nothing more to remember.
func (g *Game) noteMoment(h Happening) {
	p := g.player(h.PlayerID)
	if p == nil || g.state.Encore != nil || g.state.Result != nil {
		return
	}
	m := Moment{Round: g.state.Race.Round, Amount: h.Amount}
	switch {
	case h.Kind == saysArrived:
		m.Kind = momentOut
	case h.Kind == saysDreamBought:
		m.Kind, m.What = momentDream, g.dream(p.DreamID).Name
	case h.Kind == saysLastLap && h.Result == closingFlag:
		m.Kind, m.Amount = momentFlag, 0
	case h.Kind == saysHonoured:
		m.Kind, m.Amount, m.What = momentHonour, 0, h.Result
	case h.Kind == saysDealBought || h.Kind == saysFloated:
		m.Kind = momentDeal
		if h.Kind == saysFloated {
			m.Kind = momentFloated
		}
		if owned := p.holding(h.HoldingID); owned != nil {
			m.What = owned.Name
		}
	case h.Kind == saysSuitHeard:
		other := g.player(h.OtherID)
		if h.Result != endWon || other == nil {
			return
		}
		m.Kind, m.What = momentCourt, other.Name
	default:
		return
	}
	p.remember(m)
}

// noteStandings looks at the table as each round begins, for how far behind anybody has been and for their best payday.
func (g *Game) noteStandings() {
	if g.state.Encore != nil {
		return
	}
	order := g.standings()
	places := placesOf(order)
	for i, at := range order {
		p, behind := at.p, order[0].Total-at.Total
		if behind > p.past.low.behind {
			p.past.low = low{g.state.Race.Round, places[i], behind}
		}
		g.notePayday(p)
	}
}

func (g *Game) notePayday(p *Player) {
	if p.Ring == ringOuter && p.OuterIncome > p.past.scale {
		p.past.scale = p.OuterIncome
		p.remember(Moment{Kind: momentPayday, Round: g.state.Race.Round, Amount: p.OuterIncome})
	}
}

// bestMoments are the few to tell of a player who finished in this place, in the order they came.
func (p *Player) bestMoments(place int) []Moment {
	all := slices.Clone(p.past.moments)
	if l := p.past.low; l.behind >= fewestBehind && (place == 1 && l.place > 1 || l.place-place >= placesUp) {
		all = append(all, Moment{Kind: momentClimbed, Round: l.round, Amount: l.behind, From: l.place})
	}
	slices.SortStableFunc(all, func(a, b Moment) int {
		return cmp.Compare(slices.Index(tellFirst, a.Kind), slices.Index(tellFirst, b.Kind))
	})
	all = all[:min(len(all), momentsTold)]
	slices.SortStableFunc(all, func(a, b Moment) int { return cmp.Compare(a.Round, b.Round) })
	return all
}
