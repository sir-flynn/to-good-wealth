package game

import (
	"fmt"
	"slices"
)

// What became of a letter. A settled group never troubles the player again.
const (
	letterSettled = "settled"
	letterLeft    = "left"

	answerRight = 0
	answerLeave = 1

	letterShare = 5 // putting it right before the dream costs a fifth of what it would afterwards
)

type letterContent struct {
	Right   string   `json:"right"`
	Leave   string   `json:"leave"`
	Letters []letter `json:"letters"`
}

// letter is from somebody a player dealt with on the way up. It is true, or there is nothing in it, and the words say which.
type letter struct {
	Group string        `json:"group"`
	Title string        `json:"title"`
	Real  letterVersion `json:"real"`
	Empty letterVersion `json:"empty"`
}

type letterVersion struct {
	Body  string `json:"body"`
	Right string `json:"right"`
	Leave string `json:"leave"`
}

// letterTruth is what the engine keeps back about the letter on the table.
type letterTruth struct {
	real  bool
	from  Relying
	words letterVersion
	saved int // what the legacy would take off putting it right
}

// post brings a letter from whoever has most to say to a player and has not written yet. They write only until the dream.
func (g *Game) post(p *Player) bool {
	if p.hasDream() {
		return false // whoever has something to say by now brings a problem
	}
	var from Relying
	for _, r := range g.relying(p) {
		if _, written := p.letters[r.Group]; written || r.Size <= from.Size {
			continue
		}
		if len(lettersFrom(r.Group)) > 0 {
			from = r
		}
	}
	if from.Size == 0 {
		return false
	}
	chosen := pickFresh(g, lettersFrom(from.Group), letter.name)
	g.letter = letterTruth{real: g.chance(50), from: from, words: chosen.Empty}
	if g.letter.real {
		g.letter.words = chosen.Real
	}
	c, cost := content().letters, 0
	cost, g.letter.saved = g.halved(p.givenTime(roundTo(inFull(from.Size, p.Scale)/letterShare, costStep)))
	g.show(p, Card{Kind: kindLetter, Title: chosen.Title, Body: g.letter.words.Body, Publicity: &Publicity{
		Answers: []string{c.Right, c.Leave}, Costs: []int{cost, 0},
		Problem: &Problem{Group: from.Group, Name: from.Name, Size: from.Size, Why: from.Why},
	}})
	return true
}

// lettersFrom are those a group could write.
func lettersFrom(group string) []letter {
	return slices.DeleteFunc(slices.Clone(content().letters.Letters), func(l letter) bool { return l.Group != group })
}

func (l letter) name() string { return l.Title }

// reply settles a letter one way or the other. That the player can pay for it has been checked.
func (g *Game) reply(p *Player, option int) {
	card, truth := g.state.Card, g.letter
	out := &Outcome{Chosen: option, Text: truth.words.Leave, Notes: []string{}}
	p.letters[truth.from.Group] = letterSettled
	if option == answerRight {
		out.Text, out.Paid = truth.words.Right, card.Publicity.Costs[answerRight]
		p.pay(-out.Paid, card.Title)
		g.log(p.ID, fmt.Sprintf("%s put a letter right.", p.Name))
		card.Saved = truth.saved
		g.noteSaving(p, card.Saved, "letter")
	} else {
		g.log(p.ID, fmt.Sprintf("%s left a letter.", p.Name))
	}
	switch {
	case truth.real && option == answerRight:
		later := p.givenTime(troubleAnswer{Cost: costFull}.price(truth.from.Size, p.Scale))
		out.Change = nameLetter
		out.Because = fmt.Sprintf("That is settled for good. After your dream it would have cost %s.", pounds(later))
	case truth.real:
		p.letters[truth.from.Group] = letterLeft
		out.Change = nameLeftLetter
		out.Because = "It will be first in line after your dream, and one size bigger."
		if truth.from.Size == biggestSize {
			out.Because = "It will be first in line after your dream."
		}
	case option == answerRight:
		out.Because = fmt.Sprintf("There was nothing in it. A second look would have saved you %s.", pounds(out.Paid))
	default:
		out.Because = "There was nothing in it, and it is closed."
	}
	out.Change = g.changeName(p, out.Change)
	if p.Fame != nil {
		out.Reputation = p.Fame.Reputation
	}
	card.Taken, card.Publicity.Outcome = true, out
}
