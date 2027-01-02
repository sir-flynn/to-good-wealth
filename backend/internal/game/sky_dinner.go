package game

import (
	"fmt"
	"math/rand/v2"
	"slices"
)

// Once in a while somebody who is doing well is asked to dinner on a glass balcony, hung off the side of a skyscraper. It comes at most once in
// a game for the whole table, and in most games not at all. Nobody else hears of it unless they go, and nobody waits while they are there.
// It is worth little, so that it is for the evening and not for the money.
const (
	dinnerTurns = 2       // begun in The Good Life, with the one on which they are asked
	dinnerName  = 50      // the reputation it takes
	dinnerPays  = 250_000 // what the things they run must bring in each payday
	dinnerToss  = 50      // percent chance on each turn of somebody who may be asked, so that it is not always the first to do well

	dinnerPayCost  = 2  // percent of their best payday
	dinnerPayName  = 1  // on their reputation
	dinnerTalkGain = 4  // percent, if it comes to anything
	dinnerTalkWins = 50 // percent chance of that
	dinnerTalkName = -1 // otherwise
	dinnerGain     = 1  // percent, for certain
	dinnerStep     = 1_000

	dinnerYes = 0
	dinnerNo  = 1

	seatPay    = "pay"    // see to the bill
	seatTalk   = "talk"   // about business
	seatListen = "listen" // to somebody who knows something useful

	replyDeclined = "declined"
	replyLapsed   = "lapsed" // the invitation ran out
	replyMissed   = "missed" // they went, and took no seat
	replyDined    = "dined"
)

// dinnerPercent is how many games in a hundred have one, if somebody does well enough. With one person among bots it takes more, as only they can be asked.
var (
	dinnerPercent      = map[string]int{raceShort: 12, raceNormal: 27, raceLong: 20}
	dinnerPercentAlone = map[string]int{raceShort: 12, raceNormal: 37, raceLong: 20}
)

type dinnerContent struct {
	Answers  []string `json:"answers"`
	Declined string   `json:"declined"`
	Lapsed   string   `json:"lapsed"`
	Missed   string   `json:"missed"`
	Tellings []struct {
		moment
		Table moment       `json:"table"`
		Seats []dinnerSeat `json:"seats"`
	} `json:"tellings"`
}

type dinnerSeat struct {
	Kind      string `json:"kind"`
	Label     string `json:"label"`
	Text      string `json:"text"`
	Otherwise string `json:"otherwise"` // when talking comes to nothing
}

// dinners is what decides about the evening. It has dice of its own, so that every other card and roll is what it would have been.
type dinners struct {
	rng      *rand.Rand // without one nobody is ever asked
	tellings int        // how many have come. Each is told in the next words, also after a rematch
	drawn    bool       // whether this game has one is known
	over     bool       // it has none, or it has been
}

// turnOver forgets the last game, but not which words come next.
func (d *dinners) turnOver() { d.drawn, d.over = false, false }

// dinner is what the engine keeps back about a player and their evening.
type dinner struct {
	turns      int // begun in The Good Life
	invitation *DinnerInvitation
	table      *DinnerTable
	reply      *DinnerReply
	asked      int // the turn on which the open question came up
	telling    int // whose words it is in
	scale      int // what its sums are parts of, or the price could change as they reach for the bill
}

// GiveDinners has people asked to a table in the sky. The generator must not be the one the game was made with, or that of the honours.
func (g *Game) GiveDinners(rng *rand.Rand) {
	g.dinners = dinners{rng: rng, tellings: rng.IntN(len(content().dinner.Tellings))}
}

// mayDine tells whether somebody may be asked as this turn of theirs begins. They have to be there to go, and a bot has no eyes for it.
func (g *Game) mayDine(p *Player) bool {
	return !g.closing() && p.Fame != nil && p.dinner.turns >= dinnerTurns && p.repute() >= dinnerName && p.empire() >= dinnerPays &&
		!p.Bot && p.Connected && !p.Asleep && !p.Still && !p.Resting
}

// askToDinner begins a turn. Whether this game has a dinner is drawn the first time that anybody could be asked, and told to nobody.
func (g *Game) askToDinner(p *Player) {
	d, all := &p.dinner, &g.dinners
	d.reply = nil
	if p.Ring != ringOuter {
		d.turns = 0
		return
	}
	d.turns++
	if all.rng == nil || all.over || !g.mayDine(p) {
		return
	}
	if !all.drawn {
		percent := dinnerPercent
		if len(g.people()) == 1 {
			percent = dinnerPercentAlone
		}
		all.drawn, all.over = true, all.rng.IntN(100) >= percent[g.state.Race.Length]
	}
	if all.over || all.rng.IntN(100) >= dinnerToss {
		return
	}
	c := content().dinner
	all.over = true
	d.asked, d.telling = g.state.TurnNo, all.tellings%len(c.Tellings)
	all.tellings++
	words := c.Tellings[d.telling]
	d.invitation = &DinnerInvitation{ID: fmt.Sprintf("dinner-%d", g.state.TurnNo), Title: words.Title, Body: words.Body, Answers: c.Answers}
}

// dinnerTooLate reports whether there are no more evenings left in this game.
func (g *Game) dinnerTooLate() bool {
	return !g.inPlay() || g.state.Encore != nil || g.lastQuestion()
}

// answerInvitation needs no turn, since nobody else knows that there is anything to answer.
func (g *Game) answerInvitation(p *Player, option int) error {
	d := &p.dinner
	switch {
	case g.dinnerTooLate():
		return refuse("it is too late to answer that")
	case d.invitation == nil:
		return refuse("you have no invitation to answer")
	case option != dinnerYes && option != dinnerNo:
		return refuse("choose one of the answers")
	}
	id := d.invitation.ID
	d.invitation = nil
	if option == dinnerNo {
		d.reply = &DinnerReply{ID: id, Kind: replyDeclined, Text: content().dinner.Declined}
		return nil
	}
	words := content().dinner.Tellings[d.telling]
	d.asked, d.scale = g.state.TurnNo, p.Scale
	d.table = &DinnerTable{ID: id, Title: words.Table.Title, Body: words.Table.Body}
	for _, s := range words.Seats {
		seat := DinnerSeat{Label: s.Label}
		if s.Kind == seatPay {
			seat.Cost = d.part(dinnerPayCost)
		}
		d.table.Seats = append(d.table.Seats, seat)
	}
	g.log(p.ID, p.Name+" has gone to dinner on the side of a skyscraper.")
	return nil
}

// part is this many percent of their best payday.
func (d *dinner) part(percent int) int {
	return max(dinnerStep, roundTo(d.scale*percent/100, dinnerStep))
}

// answerDinner takes a seat, and needs no turn either: the others play on while they eat.
func (g *Game) answerDinner(p *Player, option int) error {
	d := &p.dinner
	switch {
	case g.dinnerTooLate():
		return refuse("it is too late to sit down")
	case d.table == nil:
		return refuse("there is no table waiting for you")
	case option < 0 || option >= len(d.table.Seats):
		return refuse("choose one of the seats")
	case d.table.Seats[option].Cost > max(0, p.Cash):
		return refuse("you do not have enough cash to see to the bill")
	}
	seat, title := content().dinner.Tellings[d.telling].Seats[option], d.table.Title
	reply := &DinnerReply{ID: d.table.ID, Kind: replyDined, Text: seat.Text}
	name, said := 0, "%s had a good evening on the side of a skyscraper."
	switch seat.Kind {
	case seatPay:
		reply.Cash, name = -d.table.Seats[option].Cost, dinnerPayName
		said = "%s paid for dinner for ten, and it has got about."
	case seatTalk:
		if g.dinners.rng.IntN(100) < dinnerTalkWins {
			reply.Cash = d.part(dinnerTalkGain)
			break
		}
		reply.Text, name = seat.Otherwise, dinnerTalkName
		said = "%s talked business all through dinner, and it has got about."
	default:
		reply.Cash = d.part(dinnerGain)
	}
	d.table, d.reply = nil, reply
	p.pay(reply.Cash, title)
	reply.Name = g.nameAtDinner(p, name, title)
	if said = fmt.Sprintf(said, p.Name); reply.Name != 0 {
		g.log(p.ID, said+inPoints(reply.Name))
	} else {
		g.logPrivately(p, said, "")
	}
	return nil
}

// nameAtDinner is what the evening does to a name, and returns what really changed. Somebody thought of as well as anybody can be gains nothing.
func (g *Game) nameAtDinner(p *Player, change int, title string) int {
	before := p.repute()
	if change == 0 || p.Fame == nil { // they may be back in The Grind by now
		return 0
	}
	g.adjust(p, change)
	if change = p.repute() - before; change == 0 {
		return 0
	}
	f := p.Fame
	f.Past = append(f.Past, Appearance{Turn: g.state.TurnNo, Title: title, Change: change})
	if extra := len(f.Past) - maxAppearances; extra > 0 {
		f.Past = slices.Delete(f.Past, 0, extra)
	}
	return change
}

// missDinner lapses whatever a player has left open since an earlier turn, as they set off on this one.
func (g *Game) missDinner(p *Player) {
	if g.state.TurnNo > p.dinner.asked {
		p.dinner.lapse()
	}
}

// closeDinner lapses what is open anywhere, once there are no more turns.
func (g *Game) closeDinner() {
	for _, p := range g.state.Players {
		p.dinner.lapse()
	}
}

// lapse costs nothing, and nobody else is told.
func (d *dinner) lapse() {
	switch c := content().dinner; {
	case d.invitation != nil:
		d.reply = &DinnerReply{ID: d.invitation.ID, Kind: replyLapsed, Text: c.Lapsed}
	case d.table != nil:
		d.reply = &DinnerReply{ID: d.table.ID, Kind: replyMissed, Text: c.Missed}
	}
	d.invitation, d.table = nil, nil
}

// dinnerNews is for the player's own eyes, and a copy.
func (p *Player) dinnerNews() *DinnerNews {
	d, news := &p.dinner, DinnerNews{}
	if d.invitation != nil {
		i := *d.invitation
		i.Answers = slices.Clone(i.Answers)
		news.Invitation = &i
	}
	if d.table != nil {
		t := *d.table
		t.Seats = slices.Clone(t.Seats)
		news.Table = &t
	}
	if d.reply != nil {
		r := *d.reply
		news.Reply = &r
	}
	if news == (DinnerNews{}) {
		return nil
	}
	return &news
}

// botDinner plays the evening for a person in a simulation, or for one who is being played for. It goes nearly always, and sits anywhere.
func (g *Game) botDinner(p *Player) (Action, bool) {
	d, rng := &p.dinner, g.dinners.rng
	switch {
	case d.invitation != nil && rng.IntN(10) == 0:
		return Action{Type: "answerInvitation", Option: dinnerNo}, true
	case d.invitation != nil:
		return Action{Type: "answerInvitation", Option: dinnerYes}, true
	case d.table == nil:
		return Action{}, false
	}
	var may []int
	for i, s := range d.table.Seats {
		if s.Cost <= max(0, p.Cash) {
			may = append(may, i)
		}
	}
	return Action{Type: "answerDinner", Option: may[rng.IntN(len(may))]}, true
}
