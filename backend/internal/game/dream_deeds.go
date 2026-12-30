package game

import (
	"fmt"
	"slices"
	"strings"
)

// dreamDeed is something a dream has just done. Line is what is said about it, where that is not simply the next of its lines.
type dreamDeed struct {
	money, points int
	saved         int // money they did not have to pay
	line          string
	fill          []string
	onCard        bool // the card on the table says so, and they need not be told again
}

// dreamActs carries out what a dream does and keeps it to be read, on the page of the dream and before the player's next roll.
func (g *Game) dreamActs(p *Player, i int, d dreamDeed) string {
	l := p.DreamLife
	line := d.line
	if line == "" {
		lines := l.effects[i].Lines
		line = lines[l.told[i]%len(lines)]
	}
	l.told[i]++
	l.acts++
	text := strings.NewReplacer(append(d.fill, "{money}", pounds(d.money+d.saved))...).Replace(line)
	if d.money != 0 {
		p.pay(d.money, g.dream(p.DreamID).Name)
	}
	if d.points != 0 {
		d.points = g.changeName(p, d.points)
	}
	l.Money += d.money + d.saved
	l.Points += d.points
	l.Did = append(l.Did, DreamDeed{Turn: g.state.TurnNo, Text: text, Money: d.money, Points: d.points})
	if extra := len(l.Did) - mostDeeds; extra > 0 {
		l.Did = slices.Delete(l.Did, 0, extra)
	}
	if !d.onCard {
		l.News = andThen(l.News, text)
	}
	if d.money != 0 || d.points != 0 {
		g.log(p.ID, p.Name+" has news of their dream: “"+text+"”"+inPoints(d.points))
	}
	return text
}

func inPoints(points int) string {
	if points == 0 {
		return ""
	}
	return fmt.Sprintf(" Reputation %+d.", points)
}

func andThen(a, b string) string { return strings.TrimSpace(a + " " + b) }
