package game

import (
	"slices"
	"strconv"
	"strings"
)

const epilogueLines = 3 // for each player

// What a line of an epilogue may be about, as its words are filed.
const (
	tellsWon     = "won"     // a lawsuit against somebody at the table
	tellsLost    = "lost"    //
	tellsSettled = "settled" // one that never got as far as a judge
	tellsWeekend = "weekend" // a gift that was kept
	tellsBuilder = "builder"
	tellsGarden  = "garden"
	tellsSeat    = "seat"
	tellsHome    = "home"     // the oldest thing they brought from The Grind and had at the end
	tellsWork    = "business" // the same, for a business
	tellsDream   = "dream"
	tellsWishing = "wishing"  // the dream they never bought
	tellsMarried = "married"  //
	tellsParents = "children" //
	tellsPension = "pension"
	tellsTravels = "stamps"
	tellsHobby   = "hobby"
	tellsHonour  = "honour" // from the Palace
	tellsTable   = "table"  // for somebody of whom nothing else can be said
)

// tale is one line still to be put into words.
type tale struct {
	about string
	fill  []string // what stands in the words, and what to put there
}

// epilogues say what became of everybody, ten years on: three lines each, all of them true.
func (g *Game) epilogues() []Epilogue {
	used := map[string]int{}
	if g.palace.rng != nil {
		used[tellsHonour] = 1 + g.palace.rng.IntN(len(content().ending.Epilogues[tellsHonour])) // which leaves the game's own dice alone
	}
	out := []Epilogue{}
	for _, p := range g.state.Players {
		e := Epilogue{PlayerID: p.ID, Name: p.Name, Lines: []string{}}
		if best := p.bestThing(); best != nil {
			e.HoldingID = best.ID
		}
		for _, tale := range g.tales(p) {
			e.Lines = append(e.Lines, g.inWords(p.Name, tale, g.wordsFor(p, tale), used))
		}
		out = append(out, e)
	}
	for _, l := range g.after.leavers {
		line := g.inWords(l.name, tale{about: "leaver"}, content().ending.Leavers, used)
		out = append(out, Epilogue{PlayerID: l.id, Name: l.name, Lines: []string{line}, Left: true})
	}
	return out
}

// inWords takes the next way of telling something, so that no two people at a table hear the same words while there are others.
func (g *Game) inWords(name string, t tale, words []string, used map[string]int) string {
	if used[t.about] == 0 {
		used[t.about] = 1 + g.rng.IntN(len(words))
	}
	line := words[used[t.about]%len(words)]
	used[t.about]++
	return strings.NewReplacer(append([]string{"{name}", name}, t.fill...)...).Replace(line)
}

// tales are the first three things there are to say about somebody: what passed between them and another player, their knighthood, or else a hobby or the oldest
// thing they kept, and what they did with it all. A dream that came true is always among them. A wish, their family and their pension fill any gaps.
func (g *Game) tales(p *Player) []tale {
	var told []tale
	add := func(t tale, is bool) {
		if is && len(told) < epilogueLines {
			told = append(told, t)
		}
	}
	add(g.betweenPlayers(p))
	hobby, has := p.keptUp()
	if !has {
		hobby, has = p.keptLongest()
	}
	if p.Honour != nil {
		hobby, has = tale{about: tellsHonour}, true
	}
	add(hobby, has)
	add(tale{about: p.LastChoice}, p.LastChoice != "")

	about := tellsWishing
	if p.hasDream() {
		about = tellsDream
		if len(told) == epilogueLines {
			gives := 1 // so the hobby or the old flat gives way to it
			if p.Honour != nil {
				gives = 0
			}
			told = slices.Delete(told, gives, gives+1)
		}
	}
	add(tale{about, []string{"{dream}", g.dream(p.DreamID).Name}}, true)
	if x := p.spouse(); x != nil {
		add(tale{tellsMarried, []string{"{partner}", x.Name}}, true)
	}
	add(tale{about: tellsParents}, p.Children > 0)
	add(tale{about: tellsPension}, p.Pension.Pot > 0)
	add(tale{tellsTravels, []string{"{stamps}", strconv.Itoa(len(p.Stamps))}}, len(p.Stamps) > 1)
	add(tale{about: tellsTable}, true)
	return told
}

// wordsFor is every way of telling something. A hobby has one of its own.
func (g *Game) wordsFor(p *Player, t tale) []string {
	if t.about == tellsHobby {
		return []string{content().hobby(p.Hobby.ID).Later}
	}
	return content().ending.Epilogues[t.about]
}

// keptUp is a hobby that somebody finished and never gave up.
func (p *Player) keptUp() (tale, bool) {
	return tale{about: tellsHobby}, p.Hobby != nil && p.Hobby.Done
}

// betweenPlayers is the latest lawsuit somebody was in, or a gift they kept.
func (g *Game) betweenPlayers(p *Player) (tale, bool) {
	for _, s := range slices.Backward(g.state.Suits) {
		if s.Outcome == nil || s.FromID != p.ID && s.ToID != p.ID {
			continue
		}
		other := g.player(s.FromID)
		if other == p {
			other = g.player(s.ToID)
		}
		if other == nil {
			continue // they have left, and are not to be talked about
		}
		about := tellsSettled
		if s.Outcome.Result == endWon || s.Outcome.Result == endLost {
			about = tellsLost
			if (s.Outcome.Result == endWon) == (s.FromID == p.ID) {
				about = tellsWon
			}
		}
		return tale{about, []string{"{other}", other.Name}}, true
	}
	about := map[string]string{giftWeekend: tellsWeekend, giftBuilder: tellsBuilder, giftGarden: tellsGarden, giftSeat: tellsSeat}
	for _, gift := range slices.Backward(p.Gifts) {
		if from := g.player(gift.FromID); from != nil && gift.Answered == giftKept {
			return tale{about[gift.Kind], []string{"{other}", from.Name}}, true
		}
	}
	return tale{}, false
}

// keptLongest is the oldest property or business that came all the way from The Grind and was theirs at the end. What they chose to do with it
// all may be the next line, so these words must not say that they still own or run it.
func (p *Player) keptLongest() (tale, bool) {
	for _, h := range p.Holdings {
		if h.brought && h.stands() {
			about := tellsHome
			if h.Kind == kindBusiness {
				about = tellsWork
			}
			return tale{about, []string{"{thing}", h.Name}}, true
		}
	}
	return tale{}, false
}
