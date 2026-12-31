package game

import (
	"fmt"
	"slices"
	"strings"
)

// Other people's governments. A country offers everybody in The Good Life the same contract, which pays well because it leans on that one
// country. Then the papers bring trouble, and whoever signed is asked what they will do about it. It moves money and never points.
const (
	rowOpen   = "open"
	rowPapers = "papers"
	rowOver   = "over"

	rowContract = "contract"
	rowNotice   = "notice"

	rowSign   = 0
	rowRefuse = 1
	rowSilent = -1

	rowPaydaysOut = 2  // paydays in The Good Life before anybody is asked
	rowSigning    = 10 // percent of a best payday, on signing
	rowEach       = 13 // and at each payday until the papers speak
	rowHeld       = 3  // paydays that somebody has held a contract before the papers speak
	rowHeldLong   = 6  // or this many, while somebody has yet to be asked
	rowSpeaks     = 50 // percent chance of it, each round from then on
	rowAfter      = 2  // paydays that this takes, as measured
	rowNearFlag   = 15 // points from the flag, within which nothing new begins
	rowRounds     = 4  // from the headline until the news. The first notices come in the first of them
	rowIdle       = 4  // rounds before a contract that nobody wants goes away
	rowLikely     = 90 // percent of strong signs that come true
	rowUnlikely   = 10 // and of weak ones
	rowDues       = 4  // paydays that a cost is spread over
)

// mostRows is how many times the papers may speak in a game of each length.
var mostRows = map[string]int{raceShort: 1, raceNormal: 2, raceLong: 3}

// rowSecret is what the engine keeps to itself. Nothing in it may reach a field, a log line or a happening before the news.
type rowSecret struct {
	used    []string // stories
	begun   int      // rows so far
	story   rowStory // with the countries filled in
	strong  bool
	wording int
	settled bool            // by the last lap, so that it stays up to be read until the end
	idle    int             // rounds in which nobody has held it, once everybody has been asked
	asked   map[string]bool // offered this contract
	paid    int             // by the payday under whoever has a card about it, for the landing that comes after
	told    map[string]int  // answered the notice: the option, or rowSilent
}

// turnRows moves this on at the start of a round.
func (g *Game) turnRows() {
	r := g.state.Row
	if r != nil && r.Phase == rowOver && !g.rows.settled {
		g.state.Row, r = nil, nil // everybody has had a round to read it
	}
	switch {
	case g.closing(): // nothing begins in the last lap or after it, and startClosing has settled the rest
	case r == nil:
		g.openRow()
	case r.Phase == rowOpen:
		g.hearPapers()
	default:
		if r.Left--; r.Left == 0 {
			g.newsOfRow()
		}
	}
}

// outLongEnough is having had the paydays in The Good Life that it takes to be asked.
func (p *Player) outLongEnough() bool {
	return p.Ring == ringOuter && p.Taxes != nil && p.Taxes.paydays >= rowPaydaysOut
}

func (g *Game) openRow() {
	c := content().rows
	fresh := slices.DeleteFunc(slices.Clone(c.Stories), func(s rowStory) bool { return slices.Contains(g.rows.used, s.ID) })
	if g.rows.begun >= mostRows[g.state.Race.Length] || len(fresh) == 0 || !slices.ContainsFunc(g.state.Players, (*Player).outLongEnough) {
		return
	}
	s, first := pick(g, fresh), g.rng.IntN(2)
	g.offerRow(s, c.Countries[first], c.Countries[1-first])
}

// offerRow puts one story's contract before everybody in The Good Life, with the countries in these parts.
func (g *Game) offerRow(s rowStory, here, other string) {
	s = s.cast(here, other)
	g.rows = rowSecret{used: append(g.rows.used, s.ID), begun: g.rows.begun, story: s, asked: map[string]bool{}, told: map[string]int{}}
	g.state.Row = &Row{ID: fmt.Sprintf("row-%d", g.nextID()), Story: s.ID, Here: here, Other: other, Phase: rowOpen, Title: s.Pays, Body: s.Contract.Body, Lines: []RowLine{}}
	g.log("", fmt.Sprintf("There is a contract going for everybody in The Good Life. %s.", s.Pays))
	g.tell(Happening{Kind: saysRowOpened, Ref: g.state.Row.ID})
}

// holders are the players with a contract.
func (g *Game) holders() []*Player {
	return slices.DeleteFunc(slices.Clone(g.state.Players), func(p *Player) bool { return p.Contract == nil })
}

// longestHeld is how many paydays somebody has held the contract for, which is what the papers wait for.
func (g *Game) longestHeld() (longest int) {
	for _, p := range g.holders() {
		longest = max(longest, p.Contract.paydays)
	}
	return longest
}

// nearFlag tells whether somebody is so close to the flag that the papers will not speak, and a contract would be money for nothing.
func (g *Game) nearFlag() bool { return g.standings()[0].Total >= g.state.Race.Flag-rowNearFlag }

// hearPapers has the papers speak, some time after somebody has held the contract for a while and everybody has had the chance to.
func (g *Game) hearPapers() {
	holders, longest := g.holders(), g.longestHeld()
	unasked := slices.ContainsFunc(g.state.Players, func(p *Player) bool { return p.outLongEnough() && !g.rows.asked[p.ID] })
	if len(holders) == 0 {
		if g.rows.idle++; unasked {
			g.rows.idle = 0
		}
		if g.rows.idle >= rowIdle {
			g.endRow(strings.ReplaceAll(content().rows.Unsigned, "{here}", g.state.Row.Here))
			g.log("", g.state.Row.Body)
		}
		return
	}
	g.rows.idle = 0
	w := g.state.World
	crowded := w != nil && (w.round == 1 || w.round == worldArrives) // one headline a round is plenty
	if longest < rowHeld || unasked && longest < rowHeldLong || crowded || g.nearFlag() || !g.chance(rowSpeaks) {
		return
	}
	g.speak()
}

// speak brings the headline. From then on the contract pays nothing more, so nobody gains by waiting.
func (g *Game) speak() {
	r := g.state.Row
	g.rows.begun++
	g.rows.strong, g.rows.wording = g.chance(50), g.rng.IntN(len(g.rows.story.Strong))
	r.Phase, r.Body, r.Left = rowPapers, g.rows.story.Papers, rowRounds
	g.log("", r.Body)
	g.tell(Happening{Kind: saysRowPapers, Ref: r.ID})
}

func (r *Row) line(playerID string) *RowLine {
	return &r.Lines[slices.IndexFunc(r.Lines, func(l RowLine) bool { return l.PlayerID == playerID })]
}

// newsOfRow draws what came of it, once for the whole table.
func (g *Game) newsOfRow() {
	s, r, odds, says := g.rows.story, g.state.Row, rowUnlikely, saysRowPassed
	if g.rows.strong {
		odds = rowLikely
	}
	came, news := g.chance(odds), s.Passed
	if came {
		news, says = s.Came, saysRowCame
	}
	for i := range r.Lines {
		l := &r.Lines[i]
		option, told := g.rows.told[l.PlayerID]
		p := g.player(l.PlayerID)
		if !told {
			l.Text = content().rows.Lost
			continue
		}
		choice := s.choice(option)
		if l.Text = choice.Not; came {
			more := ofBase(p.Contract.Base, choice.If)
			l.Text, l.Cost = choice.Comes, l.Cost+more
			p.oweForRow(s.Row, more)
		}
	}
	g.endRow(news)
	r.Came = &came
	g.log("", news)
	g.tell(Happening{Kind: says, Ref: r.ID})
}

// endRow ends the contract for everybody. The extra was for the risk, so when the risk goes, so does the extra.
func (g *Game) endRow(news string) {
	r := g.state.Row
	r.Phase, r.Body, r.Left = rowOver, news, 0
	for _, p := range g.state.Players {
		p.Contract = nil
	}
}

// settleRows finishes all of it as the last lap is called. Whoever has answered hears at once, at the true odds, and pays today.
func (g *Game) settleRows() {
	c, r := content().rows, g.state.Row
	if card := g.state.Card; card != nil && card.Row.waits() {
		card.Taken, card.Row.Outcome = true, &RowOutcome{Chosen: rowSilent, Text: c.Lapsed}
	}
	g.rows.settled = r != nil && r.Phase != rowOver
	switch {
	case !g.rows.settled:
	case r.Phase == rowPapers && len(g.rows.told) > 0:
		g.newsOfRow()
		for i := range r.Lines {
			if _, told := g.rows.told[r.Lines[i].PlayerID]; !told {
				r.Lines[i].Text = c.Unanswered
			}
		}
	default:
		news := c.Untested
		if r.Phase == rowPapers {
			news = c.Undecided
		}
		g.endRow(strings.ReplaceAll(news, "{here}", r.Here))
		if len(r.Lines) > 0 {
			g.log("", r.Body)
		}
	}
	g.payRowsToday()
}

// clearRows leaves nothing of it behind, as a game ends.
func (g *Game) clearRows() {
	g.state.Row, g.rows = nil, rowSecret{}
	for _, p := range g.state.Players {
		p.Contract, p.RowBill = nil, nil
	}
}

// leaveContract takes somebody who has left out of the row. Their contract and what they owed go with them.
func (g *Game) leaveContract(id string) {
	if r := g.state.Row; r != nil {
		r.Lines = slices.DeleteFunc(r.Lines, func(l RowLine) bool { return l.PlayerID == id })
	}
	delete(g.rows.told, id)
}
