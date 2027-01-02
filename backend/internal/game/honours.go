package game

import (
	"fmt"
	"math/rand/v2"
	"slices"
	"strings"
)

// A good enough name may bring a knighthood. Nothing else counts towards it, and no money can buy it, though somebody may call who says
// that it can. The Cabinet Office writes in confidence to ask whether they would be content for their name to go forward, and only once they
// are does the table hear of it, and the Palace hold its ceremony. It brings no points, as five of them changed who won far too often, and
// declining brings nothing at all.
const (
	honourAfter   = 2  // turns begun with that, one after the other
	honourPercent = 20 // the chance on each turn from then on, for a name that is only just good enough
	honourMost    = 35 // and for the best there is
	honourNear    = 10 // below what it takes, people begin to say good things, and somebody may call

	callerPercent = 3  // the chance at the end of each turn
	callerAsks    = 40 // percent of a best payday
	callerTells   = 75 // percent chance that it comes out
	callerCosts   = -10

	acceptSir   = 0
	acceptDame  = 1
	acceptPlain = 2 // without using a title
	declineIt   = 3

	titleSir  = "Sir"
	titleDame = "Dame"

	callerYes = 0
	callerNo  = 1
)

// honourFrom is the reputation it takes. A longer game leaves more time to earn one, and with a single figure for all of them nobody would
// be honoured in a normal game, or half the table in a long one.
var honourFrom = map[string]int{raceShort: trustedFrom, raceNormal: trustedFrom, raceLong: 80}

type honoursContent struct {
	Answers  []string `json:"answers"`
	Near     string   `json:"near"`
	Letters  []moment `json:"letters"`
	Accepted struct {
		Titled string `json:"titled"`
		Plain  string `json:"plain"`
	} `json:"accepted"`
	Declined string `json:"declined"`
	Lost     string `json:"lost"`
	Caller   struct {
		Yes     string `json:"yes"`
		No      string `json:"no"`
		Silence string `json:"silence"`
		Lesson  string `json:"lesson"`
		Barred  string `json:"barred"`
		Later   string `json:"later"`
		Callers []struct {
			moment
			Bought string `json:"bought"`
			Turned string `json:"turned"`
		} `json:"callers"`
	} `json:"caller"`
}

// office is what decides about honours. It has dice of its own, so that every other card and roll is what it would have been. It outlives
// a rematch, so that the next letter is not in the same words.
type office struct {
	rng             *rand.Rand // without one nobody is ever offered anything
	letters, visits int        // how many have come. Each is told in the next words
	caller          int        // which of them is on the table
}

// honours is what the engine keeps back about a player and their honours.
type honours struct {
	turns   int // begun with a good enough name, one after the other
	offered bool
	letter  *OfferLetter // until it is answered
	reply   string       // what came of their answer, until their next turn
	news    string       // to be read at the start of their next turn, for what may happen on anybody's
	visited bool         // by somebody selling one
	barred  bool         // they paid him
	given   string       // the name they sat down with, while they have a title
}

// GiveHonours has the Cabinet Office write to people. The generator must not be the one the game was made with.
func (g *Game) GiveHonours(rng *rand.Rand) {
	g.office = office{rng: rng, letters: rng.IntN(len(content().honours.Letters)), visits: rng.IntN(len(content().honours.Caller.Callers))}
}

// GivenName is what a player sat down as, without any title.
func (p *Player) GivenName() string {
	if p.honours.given != "" {
		return p.honours.given
	}
	return p.Name
}

// mayHear tells whether a letter, or somebody who says that he can have one sent, may come to a player now. They have to be there themselves.
func (g *Game) mayHear(p *Player) bool {
	return g.office.rng != nil && !g.closing() && p.Fame != nil && !p.honours.offered && !p.honours.barred &&
		p.Connected && !p.Asleep && !p.Still && !p.Resting
}

// honourChance is in percent, for a name that is good enough.
func honourChance(reputation, from int) int {
	return honourPercent + (reputation-from)*(honourMost-honourPercent)/(topReputation-from)
}

// hearOfHonours begins a turn: a letter comes to somebody whose name has been good enough for long enough, once, and by chance.
func (g *Game) hearOfHonours(p *Player) {
	h, from := &p.honours, g.state.Race.Worth.HonourFrom
	h.reply, h.news = h.news, ""
	if p.repute() < from {
		h.turns = 0
		return
	}
	h.turns++
	if h.turns < honourAfter || !g.mayHear(p) || g.office.rng.IntN(100) >= honourChance(p.repute(), from) {
		return
	}
	words := content().honours.Letters
	h.offered = true
	h.letter = &OfferLetter{Title: words[g.office.letters%len(words)].Title, Body: words[g.office.letters%len(words)].Body, Answers: content().honours.Answers}
	g.office.letters++
}

// answerHonour needs no turn, since nobody else knows that there is anything to answer.
func (g *Game) answerHonour(p *Player, option int) error {
	h := &p.honours
	switch {
	case !g.inPlay() || g.state.Encore != nil || g.lastQuestion():
		return refuse("it is too late to answer that")
	case h.letter == nil:
		return refuse("you have no letter from the Cabinet Office")
	case option < 0 || option > declineIt:
		return refuse("choose one of the answers")
	}
	h.letter = nil
	if option == declineIt {
		h.reply = content().honours.Declined
		return nil
	}
	g.honour(p, []string{titleSir, titleDame, ""}[option])
	return nil
}

func (g *Game) honour(p *Player, title string) {
	words := content().honours.Accepted
	p.Honour = &Honour{Title: title, Turn: g.state.TurnNo}
	if title == "" {
		p.honours.reply = words.Plain
		g.log(p.ID, fmt.Sprintf("The honours list is out, and %s is on it. They have been to the Palace, and will go on being called %s.", p.Name, p.Name))
	} else {
		was := p.Name
		p.honours.given = was
		g.rename(p, title+" "+strings.TrimPrefix(strings.TrimPrefix(was, titleSir+" "), titleDame+" ")) // for somebody who had given themselves one
		p.honours.reply = strings.ReplaceAll(words.Titled, "{name}", p.Name)
		g.log(p.ID, fmt.Sprintf("The honours list is out, and %s is on it. They have been to the Palace, and are now %s.", was, p.Name))
	}
	g.tell(Happening{Kind: saysHonoured, PlayerID: p.ID, Result: strings.ToLower(title)})
}

// rename changes what everybody calls a player, wherever their name has been written down for the table to read.
func (g *Game) rename(p *Player, name string) {
	p.Name = name
	if l := g.state.Legacy; l != nil && l.ByID == p.ID {
		l.By = name
	}
	for _, l := range g.state.Landmarks {
		for i := range l.Parts {
			if l.Parts[i].PlayerID == p.ID {
				l.Parts[i].Name = name
			}
		}
	}
}

// forfeit takes an honour back from somebody whose name has fallen too low, and any letter they have yet to answer. Neither comes again.
func (g *Game) forfeit(p *Player) {
	p.honours.letter = nil
	if p.Honour == nil {
		return
	}
	p.honours.reply, p.honours.news = content().honours.Lost, content().honours.Lost
	was, title := p.Name, p.Honour.Title
	p.Honour = nil
	g.rename(p, p.GivenName())
	p.honours.given = ""
	p.past.moments = slices.DeleteFunc(p.past.moments, func(m Moment) bool { return m.Kind == momentHonour })
	said := "An honour has been taken back, for the sake of its good name. It was given to " + was + "."
	if title != "" {
		said = fmt.Sprintf("A title has been taken back, for the sake of its good name. %s is %s again.", was, p.Name)
	}
	g.log(p.ID, said)
	g.tell(Happening{Kind: saysHonourLost, PlayerID: p.ID, Result: strings.ToLower(title)})
}

// closeHonours takes back every letter that nobody has answered, once there are no more turns.
func (g *Game) closeHonours() {
	for _, p := range g.state.Players {
		p.honours.letter = nil
	}
}

// honoursOf is for the player's own eyes.
func (g *Game) honoursOf(p *Player) *HonourNews {
	h := &p.honours
	mine := HonourNews{Reply: h.reply}
	if h.letter != nil {
		l := *h.letter
		mine.Letter = &l
	}
	if g.inPlay() && g.mayHear(p) && p.repute() >= g.state.Race.Worth.HonourFrom-honourNear {
		mine.Near = content().honours.Near
	}
	if mine == (HonourNews{}) {
		return nil
	}
	return &mine
}

// nearlyHonoured is a good name that is not yet good enough.
func (g *Game) nearlyHonoured(p *Player) bool {
	from := g.state.Race.Worth.HonourFrom
	return p.repute() < from && p.repute() >= from-honourNear
}

// callOn ends the turn of somebody well thought of with a visit from a man who sells what cannot be bought. It reports whether he came.
func (g *Game) callOn(p *Player) bool {
	s := &g.state
	if p == nil || !g.mayHear(p) || p.honours.visited || !g.nearlyHonoured(p) {
		return false
	}
	cost := roundTo(p.Scale*callerAsks/100, costStep)
	if cost == 0 || cost > p.Cash || g.office.rng.IntN(100) >= callerPercent {
		return false
	}
	c := content().honours.Caller
	p.honours.visited = true
	g.office.caller = g.office.visits % len(c.Callers)
	g.office.visits++
	caller := c.Callers[g.office.caller]
	s.Card = &Card{ID: fmt.Sprintf("card-%d", g.nextID()), // like any other, since the others see it
		Kind: kindCaller, Title: caller.Title, Body: caller.Body, Publicity: &Publicity{
			Answers: []string{c.Yes, c.No}, Costs: []int{cost, 0},
		}}
	s.Phase, s.Waiting = phaseCard, []string{p.ID}
	p.seeBuyer(s.Card)
	return true
}

// hadVisitor is what the others read of anything that is between a player and whoever came, whichever it was.
func (p *Player) hadVisitor() string { return p.Name + " had a visitor." }

// answerCaller settles that visit. That the player can pay has been checked. Saying nothing turns him away.
func (g *Game) answerCaller(p *Player, option int) {
	card, c := g.state.Card, content().honours.Caller
	caller := c.Callers[g.office.caller]
	out := &Outcome{Chosen: option, Reputation: p.repute(), Text: caller.Turned, Notes: []string{}, Lesson: c.Lesson}
	card.Taken, card.Publicity.Outcome = true, out
	visited := p.hadVisitor()
	if option != callerYes {
		if option < 0 {
			out.Text = c.Silence
		}
		g.logPrivately(p, fmt.Sprintf("%s had a visitor, and showed him to the door.", p.Name), visited)
		return
	}
	out.Text, out.Paid, out.Notes = caller.Bought, card.Publicity.Costs[callerYes], []string{c.Barred}
	p.pay(-out.Paid, card.Title)
	p.honours.barred = true
	p.quiet = append(p.quiet, card.Title)
	if g.office.rng.IntN(100) < callerTells {
		p.Fame.due = append(p.Fame.due, owed{callerCosts, card.Title, c.Later})
	}
	g.logPrivately(p, fmt.Sprintf("%s had a visitor, and gave him %s for a small committee.", p.Name, pounds(out.Paid)), visited)
}

// botHonour has a bot accept, nearly always. Nobody guesses from a name which title suits it, so that is drawn.
func (g *Game) botHonour(p *Player) (Action, bool) {
	if p.honours.letter == nil {
		return Action{}, false
	}
	option := acceptSir
	switch n := g.office.rng.IntN(20); {
	case n == 0:
		option = declineIt
	case n == 1:
		option = acceptPlain
	case n%2 == 0:
		option = acceptDame
	}
	return Action{Type: "answerHonour", Option: option}, true
}
