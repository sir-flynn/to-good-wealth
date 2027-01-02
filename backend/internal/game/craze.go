package game

import (
	"fmt"
	"slices"
	"strings"
)

const (
	// One player, once a game at most, becomes famous at the start of one of these rounds.
	crazeFrom  = 8
	crazeUntil = 20
	crazeOdds  = 45 // one chance in this many each round, which comes to about a quarter of games

	crazeCash        = 1_500 // enough to do something with it, for somebody with no business of their own
	crazeFreePercent = 60    // somebody this close to leaving The Grind would lose too much by it
	crazeTurns       = 3

	stampFamous = "Fifteen minutes"
	stampAmends = "Put it right"

	crazeHome   = "home"
	crazeFaded  = "faded"
	crazeKept   = "kept"
	crazeSold   = "sold"
	crazeGiven  = "given"
	crazeRight  = "righted"
	crazeSilent = "silent"
)

type crazeContent struct {
	Ladder  []rung       `json:"ladder"`
	Grant   int          `json:"grant"`  // for handing it over properly
	Amends  int          `json:"amends"` // what putting it right costs
	Stories []crazeStory `json:"stories"`
}

// rung is how long the fame has lasted so far, and what it would be worth to stop there.
type rung struct {
	Minutes int    `json:"minutes"`
	Name    string `json:"name"`
	Worth   string `json:"worth"`
	Sold    int    `json:"sold"`
	Kept    int    `json:"kept"` // a month
}

// crazeStory is one thing to be famous for, from the first morning to the end.
type crazeStory struct {
	Name      string      `json:"name"`
	Called    string      `json:"called"` // the same in the middle of a sentence
	Line      string      `json:"line"`
	FamousFor string      `json:"famousFor"`
	Captions  []string    `json:"captions"` // one for each rung
	Turns     []crazeStep `json:"turns"`
	Faded     string      `json:"faded"`
	Whose     struct {
		Title  string    `json:"title"`
		Bodies []string  `json:"bodies"` // one for each rung but the first
		Keep   crazeLast `json:"keep"`
		Sell   crazeLast `json:"sell"`
		Give   crazeLast `json:"give"`
	} `json:"whose"`
	Quiet struct {
		Title  string    `json:"title"`
		Right  crazeLast `json:"right"`
		Silent crazeLast `json:"silent"`
	} `json:"quiet"`
	Stopped struct {
		Early string `json:"early"`
		Sold  string `json:"sold"`
	} `json:"stopped"`
}

// crazeStep is one turn of fame. Its versions look alike and pay the same: only the words say which answer doubles the time.
type crazeStep struct {
	Title    string         `json:"title"`
	How      string         `json:"how"`
	Answers  []crazeReply   `json:"answers"`
	Versions []crazeVersion `json:"versions"`
}

type crazeReply struct {
	Label  string `json:"label"`
	Chose  string `json:"chose"` // the same, looking back
	Detail string `json:"detail"`
	Free   string `json:"free"` // the detail for somebody who already runs a business, and pays nothing
	Cash   int    `json:"cash"`
	Why    string `json:"why"` // for the cash
	Ends   bool   `json:"ends"`
}

type crazeVersion struct {
	Body    string `json:"body"`
	Doubles int    `json:"doubles"`
	Quiet   string `json:"quiet"` // where the offer is a bad one: what is said after signing it
	Why     string `json:"why"`
	Results []struct {
		Text string `json:"text"`
		Why  string `json:"why"` // where each answer has its own
	} `json:"results"`
}

// crazeLast is one way for it to end.
type crazeLast struct {
	Label    string `json:"label"`
	Detail   string `json:"detail"`
	GoodLife string `json:"goodLife"` // the detail for somebody who has left The Grind, where it differs
	Text     string `json:"text"`
	Why      string `json:"why"`
}

// crazeSecret is what the engine keeps back: who is about to be famous, and which version of the card is on the table.
type crazeSecret struct {
	used    bool // it has come to somebody in this game
	struck  string
	version crazeVersion
}

// filled puts a sum into a line of content.
func filled(text string, cash int) string {
	return strings.ReplaceAll(text, "{cash}", pounds(max(cash, -cash)))
}

// stirCraze sometimes picks somebody to be famous, once the round's news is out. Nobody is told until that player next rolls.
func (g *Game) stirCraze() {
	round := g.round + 1
	if g.craze.used || g.closing() || g.dreamt || round < crazeFrom || round > crazeUntil || g.rng.IntN(crazeOdds) != 0 {
		return
	}
	ready := slices.DeleteFunc(slices.Clone(g.state.Players), func(p *Player) bool { return !p.mayBeFamous() })
	if people := slices.DeleteFunc(slices.Clone(ready), func(p *Player) bool { return p.Bot }); len(people) > 0 {
		ready = people
	}
	if len(ready) > 0 {
		g.craze.used, g.craze.struck = true, pick(g, ready).ID
	}
}

func (p *Player) mayBeFamous() bool {
	return p.Ring == ringInner && p.SkipTurns == 0 && (p.Cash >= crazeCash || len(p.businesses()) > 0) &&
		p.Finances.Passive*100 < p.Finances.Expenses*crazeFreePercent
}

// crazeTurn puts the next card in front of somebody famous, in place of whatever they landed on. A fresh start on the way there pauses it.
func (g *Game) crazeTurn(p *Player) bool {
	if p.SkipTurns > 0 {
		return false
	}
	if g.craze.struck == p.ID {
		g.craze.struck = ""
		if !g.closing() && !g.dreamt {
			g.becomeFamous(p)
		}
	}
	if x := p.Craze; x == nil || x.Ended != "" {
		return false
	}
	g.show(p, g.crazeCard(p))
	return true
}

func (g *Game) becomeFamous(p *Player) {
	s := pick(g, content().craze.Stories)
	p.Craze = &Craze{Name: s.Name, Left: crazeTurns, Past: []CrazeTurn{}, story: s}
	p.Craze.reach(0)
	p.stamp(Stamp{Name: stampFamous})
	g.log(p.ID, fmt.Sprintf("%s is famous. %s", p.Name, s.FamousFor))
}

// reach moves the clock to a rung. It never goes down.
func (x *Craze) reach(n int) {
	x.rung, x.Minutes, x.Caption = n, content().craze.Ladder[n].Minutes, x.story.Captions[n]
}

func (x *Craze) end(how string) { x.Ended, x.Left = how, 0 }

// crazeCard is the next card for somebody famous. Everything that tells its versions apart, besides the words, stays with the engine.
func (g *Game) crazeCard(p *Player) Card {
	x := p.Craze
	face := &CrazeCard{Step: crazeTurns - x.Left + 1, Ladder: crazeLadder()}
	card := Card{Kind: kindCraze, Craze: face}
	switch s := x.story; {
	case x.Left > 0:
		turn := s.Turns[crazeTurns-x.Left]
		g.craze.version = pick(g, turn.Versions)
		card.Title, card.Body, face.How = turn.Title, g.craze.version.Body, worthIn(turn.How, content().craze.Ladder[len(content().craze.Ladder)-1])
		for _, a := range turn.Answers {
			if a.Free != "" && len(p.businesses()) > 0 {
				a.Cash, a.Detail = 0, a.Free
			}
			face.Answers = append(face.Answers, CrazeAnswer{Label: a.Label, Detail: filled(a.Detail, a.Cash), Cash: a.Cash})
		}
	case x.Spoiled:
		card.Title, card.Body = s.Quiet.Title, x.quiet
		face.Answers = lastAnswers(p, x.lastChoices())
	default:
		card.Title, card.Body = s.Whose.Title, s.Whose.Bodies[x.rung-1]
		face.Answers = lastAnswers(p, x.lastChoices())
	}
	return card
}

func crazeLadder() []CrazeRung {
	var out []CrazeRung
	for _, r := range content().craze.Ladder {
		out = append(out, CrazeRung{Minutes: r.Minutes, Name: r.Name, Worth: worthIn(r.Worth, r)})
	}
	return out
}

// worthIn fills in what a rung is worth.
func worthIn(text string, r rung) string {
	return strings.NewReplacer("{sold}", pounds(r.Sold), "{kept}", pounds(r.Kept)).Replace(text)
}
