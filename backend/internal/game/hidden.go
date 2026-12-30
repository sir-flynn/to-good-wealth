package game

import (
	"fmt"
	"slices"
	"strings"
)

// What somebody has not told the Ministry. The money is really there, and the thing follows them until they own up, or are found out, or
// the game ends and it comes out with everything else. What is hidden, and whether anybody has asked, is only ever in Mine.

const (
	adviceHide = "hide"
	hideSaves  = 45 // percent of a best payday
	mostHidden = 2  // in a game

	askedPercent      = 15 // at each payday
	askedPercentKnown = 25 // the same, in public life

	toldLatePoints = -4 // for a player's name, for owning up once they had been asked
	foundPoints    = -6
	namedPoints    = -12
)

// secret is something that a player has not declared.
type secret struct {
	title     string
	tax       int
	since     int  // paydays
	concealed bool // and covered up, which costs more
}

// sins are the real percentages of the tax for each kind of conduct.
type sins struct{ told, asked, found int }

func (s secret) sins() sins {
	f := content().taxFacts
	if s.concealed {
		return sins{f.ConcealedTold.Value, f.ConcealedAsked.Value, f.Concealed.Value}
	}
	return sins{f.DeliberateTold.Value, f.DeliberateAsked.Value, f.Deliberate.Value}
}

// reckon adds up everything a player hides: what it comes to today, and what it would once it had been found.
func (g *Game) reckon(p *Player) (h Hidden) {
	t := p.Taxes
	h.Things, h.Asking = []string{}, t.asking
	for _, s := range t.secrets {
		rate, interest := s.sins().told, g.interestOn(s.tax, t.paydays-s.since)
		if t.asking {
			rate = s.sins().asked
		}
		h.Things = append(h.Things, s.title)
		h.Tax += s.tax
		h.Interest += interest
		h.Penalty += s.tax * rate / 100
		h.Later += s.tax + interest + s.tax*s.sins().found/100
	}
	h.Total = h.Tax + h.Interest + h.Penalty
	h.Named = h.Tax > content().taxFacts.NamedOver.Value
	return h
}

func (p *Player) hides() bool { return p.Taxes != nil && len(p.Taxes.secrets) > 0 }

// monthHidden is another payday with something hidden. Once the Ministry has asked, it waits for one payday and no longer.
func (g *Game) monthHidden(p *Player) {
	percent := askedPercent
	if p.hasDream() {
		percent = askedPercentKnown
	}
	switch t := p.taxes(); {
	case !p.hides():
	case t.asking:
		c, h := content().advice, g.foundOut(p)
		body, change := c.Found.Body, foundPoints
		if h.Named {
			body, change = c.Named, namedPoints
		}
		t.news(moment{Title: c.Found.Title, Body: body}, h.pairs()...)
		change = g.changeName(p, change)
		if h.Named {
			g.tell(Happening{Kind: saysTaxNamed, PlayerID: p.ID, Amount: h.Tax})
		}
		g.log(p.ID, fmt.Sprintf("The Ministry of Brown Envelopes found what %s had not told it. Reputation %+d.", p.Name, change))
	case g.chance(percent):
		t.asking = true
	}
}

// foundOut takes the whole of it, and leaves a player's name to whoever asked.
func (g *Game) foundOut(p *Player) Hidden {
	h := g.reckon(p)
	h.Penalty, h.Total = h.Later-h.Tax-h.Interest, h.Later
	p.Taxes.secrets, p.Taxes.asking = nil, false
	g.payMinistry(p, h.Total)
	return h
}

func (h Hidden) pairs() []string {
	quoted := make([]string, len(h.Things))
	for i, thing := range h.Things {
		quoted[i] = inQuotes(thing)
	}
	return []string{"{things}", inAList(quoted), "{tax}", pounds(h.Tax), "{interest}", pounds(h.Interest), "{penalty}", pounds(h.Penalty), "{total}", pounds(h.Total)}
}

// tellMinistry is owning up. It is always possible, and costs far less if nobody has asked yet.
func (g *Game) tellMinistry(p *Player) error {
	switch {
	case p.ID != g.state.TurnID || g.state.Phase == phaseChoose:
		return refuse("you can only do this on your own turn, before rolling or with a card in front of you")
	case !p.hides():
		return refuse("there is nothing that the Ministry does not know")
	}
	h, c := g.reckon(p), content().advice
	p.Taxes.secrets, p.Taxes.asking = nil, false
	g.log(p.ID, fmt.Sprintf("%s wrote to the Ministry of Brown Envelopes, before it had to come and see.", p.Name))
	g.payMinistry(p, h.Total)
	body := c.Told.Body
	if h.Asking {
		body = c.ToldLate
		g.changeName(p, toldLatePoints)
	}
	p.Taxes.news(moment{Title: c.Told.Title, Body: body}, h.pairs()...)
	return nil
}

// openSecrets brings what is still hidden out as the game ends.
func (g *Game) openSecrets(p *Player) {
	if !p.hides() {
		return
	}
	h, points := g.foundOut(p), foundPoints
	if h.Named {
		points = namedPoints
	}
	p.Fame.due = append(p.Fame.due, owed{points, strings.Join(h.Things, ", "), strings.NewReplacer(h.pairs()...).Replace(content().advice.HiddenOpen)})
}

// hiddenOf is for the player's own eyes.
func (g *Game) hiddenOf(p *Player) *Hidden {
	if !p.hides() {
		return nil
	}
	h := g.reckon(p)
	h.Things = slices.Clone(h.Things)
	return &h
}
