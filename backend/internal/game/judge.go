package game

import (
	"cmp"
	"fmt"
	"log/slog"
	"math"
	"math/rand/v2"
	"runtime/debug"
	"slices"
	"strconv"
	"strings"
)

// The judge works out how well everybody chooses, apart from how lucky they are. It only ever looks: it draws nothing from the dice of the
// game, changes nothing that anybody can see and says nothing until the result is fixed.
//
// A choice is judged by what its card says and by odds that anybody could know, never by what the engine keeps back. Whatever cannot be
// known, such as how long a deal will be kept, is taken at both ends of a range, and the kinder answer counts.

// judging turns the whole of it on. Without it nobody is sent a report, and no page mentions one.
const judging = true

const (
	leastStake   = 0.05 // of a payday. Below that a choice is too close to judge
	mostStake    = 1.0
	mostHaggling = 1.0 / 3 // for haggling, which comes with every deal, would drown the rest

	goodShare = 0.10 // of the stake given up, at most
	slipShare = 0.50

	enoughChoices = 10
	inEachList    = 3 // of the best and of the worst

	nameLeast, nameMost = 0.2, 0.6 // of a payday, for a point of name
)

const (
	choiceDeal     = "deal"
	choiceHaggle   = "haggle"
	choiceStranger = "stranger"
	choiceRepair   = "repair"
	choiceLetter   = "letter"
	choiceReturn   = "return"

	markGood = "good"
	markSlip = "slip"
	markPoor = "poor"
)

var choiceKinds = []string{choiceDeal, choiceHaggle, choiceStranger, choiceRepair, choiceLetter, choiceReturn}

type judgeContent struct {
	Words map[string]string `json:"words"`
	Chose map[string]string `json:"chose"`
	Luck  map[string]string `json:"luck"`
}

// choices is what the judge keeps about one player.
type choices struct {
	judged      []judged
	things      []thing // bought, and followed to see how they turn out
	loan        cardLoan
	drawer      *drawer
	spotted, of int
	report      *Choosing
	fault       string // what went wrong with the judging, if anything did
}

// judged is one choice. Stake and luck are in paydays, and lost is the share of the stake that the choice gave up.
type judged struct {
	card               string
	kind, title, chose string
	round              int
	stake, lost, luck  float64
	paid               bool // it went well
	inWords            bool // the words of the card gave it away
	refused            bool // they turned something down
	byLoan             bool // it would have gone well without what they borrowed for it
	unlisted           bool
}

func (j judged) mark() string {
	switch {
	case j.lost <= goodShare:
		return markGood
	case j.lost <= slipShare:
		return markSlip
	}
	return markPoor
}

// chose is what somebody did, as the lists say it. The pairs fill the gaps.
func chose(what string, pairs ...string) string {
	return strings.NewReplacer(pairs...).Replace(content().judge.Chose[what])
}

// mayJudge tells whether what this player does now is a choice of theirs that money still matters to.
func (g *Game) mayJudge(p *Player) bool {
	return judging && !g.unjudged && p != nil && !g.standingIn && g.inPlay() && !g.closing()
}

// try does some judging, and keeps any fault in it away from the game, which has to go on whatever becomes of the judge.
func (c *choices) try(do func()) {
	defer func() {
		if cause := recover(); cause != nil {
			c.fault = fmt.Sprintf("%v\n%s", cause, debug.Stack())
		}
	}()
	do()
}

// seeFaults stops the judging of a whole game once any of it has gone wrong. A report with something missing would be unfair, and so would
// one for some of the table.
func (g *Game) seeFaults() {
	for _, p := range g.state.Players {
		if p.chose.fault == "" || g.unjudged || g.state.Result != nil {
			continue
		}
		g.unjudged = true
		slog.Error("the judge has stopped for one game", "cause", p.chose.fault)
		g.log("", "Something went wrong with working out how well everybody chose, so nobody will be told in this game. Nothing else has changed.")
	}
}

// weigh looks at a move before it is made, and returns what to do once it has been, or nil. All the sums are done on what the player had in
// front of them.
func (g *Game) weigh(playerID string, a Action) func() {
	p := g.player(playerID)
	if !judging || p == nil || g.unjudged {
		return nil
	}
	var after func()
	p.chose.try(func() {
		after = g.weighCard(p, a)
		if p.chose.drawer != nil {
			after = all(g.watchDrawer(p, a), after)
		}
	})
	if after == nil {
		return nil
	}
	return func() { p.chose.try(after) }
}

// all does several things after a move, in order, where there is anything to do.
func all(after ...func()) func() {
	return func() {
		for _, do := range after {
			if do != nil {
				do()
			}
		}
	}
}

func (g *Game) weighCard(p *Player, a Action) func() {
	card := g.state.Card
	if !g.mayJudge(p) || g.state.Phase != phaseCard || card == nil || p.ID != g.state.TurnID {
		return nil
	}
	switch a.Type {
	case "borrow", "remortgage":
		return p.noteLoan(card, a.Type == "remortgage")
	case "haggle":
		return g.weighOffer(p, card, a.Amount)
	}
	yes := a.Type == "buy"
	if !yes && a.Type != "done" && a.Type != "answer" || card.Taken {
		return nil
	}
	switch {
	case card.Kind == kindApproach && card.undecided() && a.Type != "answer":
		return g.weighStranger(p, card, yes)
	case card.Kind == kindResidency && a.Type != "answer":
		return p.readHotel(card, yes)
	case card.Kind == kindProperty || card.Kind == kindBusiness:
		if a.Type == "answer" || card.gone() {
			return nil
		}
		return all(g.readSnag(p, card, yes), g.weighPrice(p, card, yes), p.forgetHaggling(card, yes), g.weighDeal(p, card, yes))
	case yes:
	case card.Kind == kindRepair && card.unanswered():
		return g.weighRepair(p, card, answerTo(a, mendLeave))
	case card.Kind == kindLetter && card.unanswered():
		return g.weighLetter(p, card, answerTo(a, answerLeave))
	case card.Return != nil && card.Tax.waits():
		return g.weighReturn(p, card)
	case card.doubtful() && g.truth.false:
		return func() { p.chose.read(!card.Taken) }
	}
	return nil
}

// answerTo is what a move says to a question. Finishing with it says this instead.
func answerTo(a Action, instead int) int {
	if a.Type == "answer" {
		return a.Option
	}
	return instead
}

// payday is what a player is paid, to measure a stake by.
func (p *Player) payday() float64 {
	if p.Ring == ringOuter {
		return float64(max(p.Scale, leastScale))
	}
	return float64(max(p.Salary, 1))
}

// measure compares what somebody chose with everything they could have, at each end of whatever cannot be known. Every end lists what each
// answer comes to, in pounds and in the same order. It reports false where the choice is too close to judge: too little hangs on it, or it
// would be right at one end and a mistake at the other.
func measure(payday, most float64, chosen int, ends ...[]float64) (stake, lost float64, ok bool) {
	harshest := 0.0
	for i, end := range ends {
		best, worst := slices.Max(end), slices.Min(end)
		at := (best - worst) / payday
		if at < leastStake {
			return 0, 0, false
		}
		share := (best - end[chosen]) / (best - worst)
		harshest = max(harshest, share)
		if i == 0 || share < lost || share == lost && at < stake {
			stake, lost = at, share
		}
	}
	if lost <= goodShare && harshest > slipShare {
		return 0, 0, false
	}
	return min(stake, most), lost, true
}

func (c *choices) add(g *Game, j judged) {
	if j.round == 0 {
		j.round = g.state.Race.Round
	}
	c.judged = append(c.judged, j)
}

// writeChoosing makes up everybody's report. It comes last of all, so that no report can hint at anything still to be decided.
func (g *Game) writeChoosing() {
	if !judging {
		return
	}
	for _, p := range g.state.Players {
		p.chose.try(func() {
			if d := p.chose.drawer; d != nil {
				p.closeDrawer(g, d.owes)
			}
			p.chose.settleAll(p)
			p.chose.report = p.chose.sumUp()
		})
	}
	g.seeFaults()
	if g.unjudged {
		for _, p := range g.state.Players {
			p.chose.report = nil
		}
	}
}

// choosingOf is a player's report, once there is a result.
func (g *Game) choosingOf(p *Player) *Choosing {
	if g.state.Result == nil {
		return nil
	}
	return p.chose.report
}

func hundredths(paydays float64) int { return int(math.Round(paydays * 100)) }

func (c *choices) sumUp() *Choosing {
	r := &Choosing{ID: fmt.Sprintf("%016x", rand.Uint64()), Judged: len(c.judged), Enough: enoughChoices, Kinds: []ChoiceKind{}, Best: c.best(), Worst: c.worst()}
	stake, lost, luck := 0, 0, 0.0
	for _, kind := range choiceKinds {
		k := ChoiceKind{Kind: kind}
		for _, j := range c.judged {
			if j.kind == kind {
				k.Judged++
				k.Stake += hundredths(j.stake)
				k.Lost += hundredths(j.stake * j.lost)
				luck += j.luck
			}
		}
		if k.Judged > 0 {
			r.Kinds = append(r.Kinds, k)
		}
		stake, lost = stake+k.Stake, lost+k.Lost
	}
	if c.of > 0 {
		r.Clues = &CluesRead{Spotted: c.spotted, Of: c.of}
	}
	if len(c.judged) >= enoughChoices {
		score := 100 - (100*lost+stake/2)/stake
		r.Score, r.Luck = &score, inPaydays(luck)
	}
	return r
}

var fewPaydays = []string{"", "a payday", "two paydays", "three paydays", "four paydays", "five paydays", "six paydays", "seven paydays", "eight paydays", "nine paydays", "ten paydays"}

// inPaydays says how lucky somebody was on what was judged.
func inPaydays(luck float64) string {
	words, n := content().judge.Luck, int(math.Round(math.Abs(luck)))
	about := strconv.Itoa(n) + " paydays"
	if n < len(fewPaydays) {
		about = fewPaydays[n]
	}
	which := "for"
	switch {
	case n == 0:
		which = "even"
	case luck < 0:
		which = "against"
	}
	return strings.ReplaceAll(words[which], "{paydays}", about)
}

// best are the good choices that most hung on, one of each kind. One that had bad luck always has a place, if there is any.
func (c *choices) best() []Choice {
	good := c.marked(markGood)
	slices.SortStableFunc(good, func(a, b judged) int { return cmp.Compare(b.stake*(1-b.lost), a.stake*(1-a.lost)) })
	first := oneOfEach(good)
	if i := slices.IndexFunc(good, func(j judged) bool { return !j.paid }); i >= 0 && !slices.ContainsFunc(first, func(j judged) bool { return !j.paid }) {
		unlucky := good[i]
		others := slices.DeleteFunc(first, func(j judged) bool { return j.kind == unlucky.kind })
		first = append(others[:min(len(others), inEachList-1)], unlucky)
	}
	return inLists(first)
}

// worst are the poor choices that gave up the most, one of each kind. Turning down something that did turn out badly is not among them:
// the card did not say so, but nobody wants to hear that it was a mistake.
func (c *choices) worst() []Choice {
	poor := slices.DeleteFunc(c.marked(markPoor), func(j judged) bool { return j.refused && j.paid })
	slices.SortStableFunc(poor, func(a, b judged) int { return cmp.Compare(b.stake*b.lost, a.stake*a.lost) })
	return inLists(oneOfEach(poor))
}

func (c *choices) marked(mark string) []judged {
	return slices.DeleteFunc(slices.Clone(c.judged), func(j judged) bool { return j.unlisted || j.mark() != mark })
}

func oneOfEach(all []judged) []judged {
	var some []judged
	for _, j := range all {
		if len(some) < inEachList && !slices.ContainsFunc(some, func(o judged) bool { return o.kind == j.kind }) {
			some = append(some, j)
		}
	}
	return some
}

func inLists(some []judged) []Choice {
	out := []Choice{}
	for _, j := range some {
		out = append(out, Choice{Kind: j.kind, Round: j.round, Title: j.title, Chose: j.chose, Mark: j.mark(), Paid: j.paid, Words: j.words()})
	}
	return out
}

func (j judged) words() string {
	which := "poorSums"
	switch good := j.mark() == markGood; {
	case good && j.paid:
		which = "goodPaid"
	case good && j.byLoan: // which was no bad luck
		which = "goodLoan"
	case good:
		which = "goodUnlucky"
	case j.refused:
		which = "poorRefused"
	case j.paid:
		which = "poorPaid"
	case j.inWords:
		which = "poorClue"
	}
	return content().judge.Words[which]
}

// showChoosing puts a player's own score on the table, once there is one to show.
func (g *Game) showChoosing(p *Player) error {
	r := g.state.Result
	switch {
	case g.state.Phase != phaseOver || r == nil:
		return refuse("the game has not ended yet")
	case p.chose.report == nil || p.chose.report.Score == nil:
		return refuse("you have no score to show")
	case slices.ContainsFunc(r.Shown, func(s Shown) bool { return s.PlayerID == p.ID }):
		return refuse("everybody has seen your score")
	}
	r.Shown = append(r.Shown, Shown{PlayerID: p.ID, Score: *p.chose.report.Score})
	return nil
}
