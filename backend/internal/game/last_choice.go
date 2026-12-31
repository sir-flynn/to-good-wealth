package game

import (
	"fmt"
	"strings"
)

// What becomes of what a player built.
const (
	lastRunning = "running"
	lastHanded  = "handed"
	lastGiven   = "given"
)

var lastChoices = []string{lastRunning, lastHanded, lastGiven}

// botLasts is how each kind of public figure would leave it.
var botLasts = map[string]string{
	styleBuilder: lastRunning, styleProvocateur: lastRunning, stylePerfectionist: lastHanded, styleRecluse: lastHanded, styleShowman: lastGiven,
}

// askLast puts the last question of the game to somebody at the end of their last turn. It reports whether it did.
func (g *Game) askLast() bool {
	s := &g.state
	p := g.player(s.TurnID)
	if p == nil || s.Closing == nil || s.Closing.Left != 1 || p.LastChoice != "" || len(p.Holdings) == 0 || !s.Race.Second && g.goesAgain(p) {
		return false
	}
	words := content().ending.Last
	// Its id says whose turn it is instead of taking a number of its own.
	s.Card = &Card{ID: fmt.Sprintf("last-%d-%d", g.lastID, s.TurnNo), Kind: kindLast, Title: words.Title, Body: words.Body}
	s.Phase, s.Waiting = phaseCard, []string{p.ID}
	p.seeBuyer(s.Card)
	return true
}

// lastChoice settles what becomes of what a player built: 0 keeps it running, 1 hands it on and 2 gives it away. It changes no points.
func (g *Game) lastChoice(p *Player, option int) error {
	s := &g.state
	switch {
	case s.Phase != phaseCard || s.Card.Kind != kindLast || p.ID != s.TurnID:
		return refuse("that is a question for the end of your last turn")
	case option < 0 || option >= len(lastChoices):
		return refuse("choose one of the three")
	}
	p.LastChoice = lastChoices[option]
	g.log(p.ID, strings.ReplaceAll(content().ending.Last.Answers[option], "{name}", p.Name))
	g.stopWaitingFor(p.ID)
	return nil
}
