package game

import (
	"fmt"
	"slices"
	"strings"
)

// CasinoSpins is the most bets in one evening. The room gives time to see each of them.
const CasinoSpins = 4

const (
	casinoEvery  = 4 // of a player's turns, at least, from one evening to the next
	casinoMost   = 5 // paydays that one evening may win: a long shot may help, but it cannot buy a dream
	wheelNumbers = 37

	betEven   = "even"
	betDozen  = "dozen"
	betNumber = "number"
)

// casinoBets are the true odds of a wheel with one zero. A win pays as if there were 36 numbers and not 37, so whichever is chosen
// loses 2.7% on average.
var casinoBets = []CasinoBet{{Kind: betEven, In: 18, Pays: 1}, {Kind: betDozen, In: 12, Pays: 2}, {Kind: betNumber, In: 1, Pays: 35}}

// casinoStakes are what may be bet, as a percentage of a player's best payday.
var casinoStakes = []int{5, 20, 50}

type casinoContent struct {
	Title  string   `json:"title"`
	Bodies []string `json:"bodies"`
	// The last word, by how the evening went. {loss} is what the same bets lose on average.
	Up    []string `json:"up"`
	Down  []string `json:"down"`
	Level []string `json:"level"`
}

// evening is what the engine keeps count of while somebody is at the casino.
type evening struct {
	limit int // what they may win
	lost  int // what bets like theirs lose on average, in 37ths of a pound
}

// stakesFor are the three stakes for a player, smallest first.
func stakesFor(p *Player) []int {
	stakes := make([]int, len(casinoStakes))
	for i, percent := range casinoStakes {
		stakes[i] = roundTo(p.Scale*percent/100, 1_000)
	}
	return stakes
}

// casinoOpen reports whether the casino may turn up. There is no use in it for somebody who could not bet, or who has just been.
func (g *Game) casinoOpen(p *Player) bool { return p.casinoWait == 0 && p.Cash >= stakesFor(p)[0] }

func (g *Game) openCasino(p *Player) {
	p.casinoWait = casinoEvery
	g.evening = evening{limit: casinoMost * p.Scale}
	c := content().casino
	g.show(p, Card{Kind: kindCasino, Title: c.Title, Body: pick(g, c.Bodies), Casino: &CasinoCard{
		Bets: casinoBets, Stakes: stakesFor(p), Spins: CasinoSpins, Most: g.evening.limit,
	}})
	g.tell(Happening{Kind: saysCasinoArrived, PlayerID: p.ID})
}

// places is the range of things a bet may be on.
func (b CasinoBet) places() (low, high int) {
	if b.Kind == betNumber {
		return 0, wheelNumbers - 1
	}
	return 1, (wheelNumbers - 1) / b.In
}

// wins reports whether the ball has stopped on what the bet was on. The zero belongs to no half and no dozen, and is the house's.
func (b CasinoBet) wins(on, ball int) bool {
	if b.Kind == betNumber {
		return ball == on
	}
	return ball > 0 && (ball-1)/b.In+1 == on
}

// bet plays one spin: which of the bets on the card, the number or the dozen it is on, and the stake. The stake is one of the three, out
// of the player's own cash, or everything they have left on the table.
func (g *Game) bet(p *Player, option, on, amount int) error {
	card := g.state.Card
	switch {
	case g.state.Phase != phaseCard || card.Casino == nil || p.ID != g.state.TurnID:
		return refuse("there is no table for you to bet at")
	case card.Casino.Lesson != "" || card.Casino.Spins <= 0:
		return refuse("that was the last spin of the evening")
	case card.Casino.Most <= 0:
		return refuse("one evening cannot win any more than that")
	case option < 0 || option >= len(card.Casino.Bets):
		return refuse("choose one of the bets on the card")
	}
	c := card.Casino
	b := c.Bets[option]
	low, high := b.places()
	left := amount > 0 && amount == c.Table
	switch {
	case on < low || on > high:
		return refuse("choose what to bet on")
	case !left && !slices.Contains(c.Stakes, amount):
		return refuse("choose one of the stakes on the card")
	case !left && amount > p.Cash:
		return refuse("you do not have enough cash, and nobody here lends any")
	}
	if left {
		c.Table = 0
	} else {
		p.pay(-amount, "A bet at the casino")
	}
	g.spin(p, c, b, on, amount)
	return nil
}

// spin sends the ball round and settles the bet. Whatever is won stays on the table until the player bets it or goes home.
func (g *Game) spin(p *Player, c *CasinoCard, b CasinoBet, on, stake int) {
	win := min(stake*b.Pays, c.Most)
	g.evening.lost += wheelNumbers*stake - b.In*(stake+win)
	c.Spins--
	c.Last = &CasinoSpin{Kind: b.Kind, On: on, Stake: stake, Ball: g.rng.IntN(wheelNumbers)}
	change, how := -stake, "lost"
	if b.wins(on, c.Last.Ball) {
		change, how = win, "won"
		c.Last.Won = stake + win
		c.Table += c.Last.Won
	}
	c.Net += change
	c.Most = g.evening.limit - c.Net
	g.state.House -= change
	g.tell(Happening{Kind: saysCasinoSpin, PlayerID: p.ID, Amount: max(change, -change), Result: how})
}

// leaveCasino takes a player home with whatever is on the table. It reports whether the card has something more to say, which is how the
// evening went for somebody who bet.
func (g *Game) leaveCasino(p *Player) bool {
	card, words := g.state.Card, content().casino
	c := card.Casino
	if c == nil || c.Lesson != "" {
		return false
	}
	g.tell(Happening{Kind: saysCasinoLeft, PlayerID: p.ID, Amount: c.Net})
	if c.Last == nil {
		return false
	}
	p.pay(c.Table, "Home from the casino")
	c.Table = 0
	lines, went := words.Level, "level"
	switch {
	case c.Net > 0:
		lines, went = words.Up, pounds(c.Net)+" up"
	case c.Net < 0:
		lines, went = words.Down, pounds(-c.Net)+" down"
	}
	c.Lesson = strings.ReplaceAll(pick(g, lines), "{loss}", pounds(g.evening.lost/wheelNumbers))
	card.Taken = true
	g.log(p.ID, fmt.Sprintf("%s went home from the casino %s.", p.Name, went))
	return true
}
