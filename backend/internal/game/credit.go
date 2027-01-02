package game

import (
	"fmt"
	"slices"
)

// The bank updates each file once a turn, before its player can act. So the price it quotes holds all turn, borrowing and repaying
// at once gains nothing, and bad news always arrives while there is still a chance to do something about it.
const (
	startScore = 500
	minScore   = 240
	maxScore   = 999
	thinScore  = 599 // as high as it goes until the bank has seen one of its own loans paid
	lowScore   = 420 // below this, every payday met helps, whatever is owed

	paidBankPoints   = 20
	paidOthersPoints = 8
	recoveryPoints   = 25
	clearedPoints    = 20
	askedPoints      = -10
	askedAgainPoints = -50
	stretchedPoints  = -50
	forcedPoints     = -40
	freshStartPoints = -150
	stretchedPercent = 60 // of what the player could afford each month
	coolingTurns     = 4
	paydaysToImpress = 2 // before clearing a bank loan counts for more
	maxMarks         = 6
	markPaidBank     = "paidBank"
	markPaidOthers   = "paidOthers"
	markRecovering   = "recovering"
	markCleared      = "cleared"
	markClearedEarly = "clearedEarly"
	markAsked        = "asked"
	markAskedAgain   = "askedAgain"
	markStretched    = "stretched"
	markForced       = "forced"
	markFreshStart   = "freshStart"
)

// creditBand is a range of scores the bank treats alike. Margin is added to bankMargin.
type creditBand struct {
	name string
	from int
	// what each loanStep costs above or below a middling score; the same number is the monthly rate in tenths of a percent
	margin int
	lends  int // percent of what a home or property is worth that the bank will lend against it
}

// Lowest first. frontend/src/ui/logic/credit.ts mirrors the names, scores and margins; it is sent the lending limit.
var creditBands = []creditBand{
	{"Poor", 0, 40, 70}, {"Shaky", 300, 20, 75}, {"Fair", lowScore, 0, 80}, {"Good", 600, -20, 85}, {"Excellent", 760, -40, 90},
}

func bandOf(score int) creditBand {
	band := creditBands[0]
	for _, b := range creditBands {
		if score >= b.from {
			band = b
		}
	}
	return band
}

// bandBelow is where a player's score could easily slip to, or the lowest band if they are already there.
func bandBelow(score int) creditBand {
	return creditBands[max(0, slices.Index(creditBands, bandOf(score))-1)]
}

// habits is what the bank has noticed since it last updated the player's file.
type habits struct {
	payday     bool // passed one
	owedBank   bool // at that payday
	asked      bool
	forced     bool
	freshStart bool
	otherLoan  bool // cleared one that did not come from the bank
	bankLoan   bool // cleared the bank's
	held       int  // paydays the current bank loan has been paid on
}

// creditMargin is the one value the price of a player's bank loan takes from their score.
func (p *Player) creditMargin() int { return bandOf(p.Credit.Score).margin }

func newCredit() Credit { return Credit{Score: startScore, Marks: []Mark{}} }

// notePayday counts what the score has saved or cost so far, and remembers that the payments were due.
func (p *Player) notePayday() {
	p.habits.payday = true
	if bank := p.loan(bankLoanID); bank != nil {
		p.habits.owedBank = true
		p.habits.held++
		p.Credit.Saved -= bank.Balance / loanStep * p.creditMargin()
	}
}

// noteCleared is not told about One Question Loans. Clearing that earns nothing, or borrowing and repaying on one turn would.
func (p *Player) noteCleared(loanID string) {
	switch loanID {
	case bankLoanID:
		p.habits.bankLoan = true
	case taxLoanID: // or tax paid late would do more for a score than tax paid on time
	default:
		p.habits.otherLoan = true
	}
}

// reviewCredit updates the file from the player's habits since last time. Turns missed do not count, for or against.
func (g *Game) reviewCredit(p *Player) {
	if p.Ring != ringInner {
		return
	}
	h, c := p.habits, &p.Credit
	before := bandOf(c.Score)
	paid := h.payday && !h.forced && !h.freshStart
	if paid && h.owedBank {
		c.Proven = true
	}
	switch {
	case h.freshStart:
		g.mark(p, markFreshStart, freshStartPoints)
	case h.forced:
		g.mark(p, markForced, forcedPoints)
	}
	if h.asked && !h.freshStart {
		if c.Cooling > 0 {
			g.mark(p, markAskedAgain, askedAgainPoints)
		} else {
			g.mark(p, markAsked, askedPoints)
		}
		if p.stretched() {
			g.mark(p, markStretched, stretchedPoints)
		}
	}
	switch {
	case !paid:
	case c.Score < lowScore:
		g.mark(p, markRecovering, recoveryPoints)
	case h.owedBank:
		g.mark(p, markPaidBank, paidBankPoints)
	case len(p.Loans) > 0:
		g.mark(p, markPaidOthers, paidOthersPoints)
	}
	free := p.loan(bankLoanID) == nil // clearing the bank only to borrow again counts for nothing
	switch bank := h.bankLoan && free; {
	case h.otherLoan, bank && h.held >= paydaysToImpress:
		g.mark(p, markCleared, clearedPoints)
	case bank:
		g.mark(p, markClearedEarly, 0)
	}
	if free {
		h.held = 0
	}
	if h.asked {
		c.Cooling = coolingTurns
	} else if c.Cooling > 0 {
		c.Cooling--
	}
	p.habits = habits{held: h.held}
	p.refresh()
	if after := bandOf(c.Score); after != before {
		g.logPrivately(p, fmt.Sprintf("%s now has a credit score of %d, which is %s. The bank charges them %s a month for each %s.",
			p.Name, c.Score, after.name, pounds(bankPayment(p, loanStep, p.Rate)), pounds(loanStep)), "")
	}
}

// stretched reports whether what they have borrowed takes most of what the player could spare each month.
func (p *Player) stretched() bool {
	pays := 0
	for _, l := range p.Loans {
		if l.ID == bankLoanID || l.ID == dearLoanID {
			pays += l.Payment
		}
	}
	return pays > 0 && pays*100 >= (p.Finances.Cashflow+pays)*stretchedPercent
}

// mark moves the score and says why. A change with no room left to happen is not worth reporting.
func (g *Game) mark(p *Player, why string, points int) {
	c := &p.Credit
	top := maxScore
	if !c.Proven {
		top = max(thinScore, c.Score)
	}
	change := min(top, max(minScore, c.Score+points)) - c.Score
	if change == 0 && points != 0 || change > 0 && p.tight.inCar {
		return
	}
	c.Score += change
	c.Marks = append(c.Marks, Mark{Turn: g.state.TurnNo, Change: change, Why: content().credit[why]})
	if extra := len(c.Marks) - maxMarks; extra > 0 {
		c.Marks = slices.Delete(c.Marks, 0, extra)
	}
}
