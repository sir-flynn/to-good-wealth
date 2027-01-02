package game

import (
	"fmt"
	"slices"
)

// Apply carries out a player's move. If it returns an error, nothing has changed.
func (g *Game) Apply(playerID string, a Action) error {
	g.told.newMove()
	playingOn, turn := g.state.Encore != nil, g.state.TurnNo
	judge := g.weigh(playerID, a)
	err := g.apply(playerID, a)
	if err == nil && judge != nil {
		judge()
	}
	if err == nil {
		if a.Type == "roll" || a.Type == "fly" {
			g.player(playerID).haveRead(turn)
		}
		if playingOn {
			g.player(playerID).Resting = false // anything they do has them back at the table
		}
		g.takeStock(playerID)
		g.seeFaults()
	}
	return err
}

// takeStock brings everything that is worked out from the state up to date after a player's move. That can only have changed who counts
// on them, or on whoever has the turn now, except that the final count may let anybody out of The Grind. What is coming to somebody known also depends on the round.
func (g *Game) takeStock(playerID string) {
	for _, p := range g.state.Players {
		moved := p.ID == playerID || p.ID == g.state.TurnID || g.state.Phase == phaseOver || g.lastQuestion() // the final count may have let somebody else out of The Grind
		if moved {
			g.tendDream(p)
			p.Relying = g.relying(p)
		}
		if moved || p.hasDream() {
			p.Next = g.next(p, p.Relying)
		}
		g.offerWays(p)
		p.Giving = g.giftOffers(p)
	}
	g.priceCourt()
	g.markDown()
	g.countCall()
	g.offerTheEnd()
	g.seeComebacks()
	g.countQuarters()
	g.priceParts()
	g.keepScore()
}

func (g *Game) apply(playerID string, a Action) error {
	p := g.player(playerID)
	if p == nil {
		return refuse("you are not in this game")
	}
	switch a.Type { // these do not wait for a turn
	case "vote":
		return g.vote(p, a.Option)
	case "carryOn":
		return g.carryOn(p, a.Option)
	case "stopHere":
		return g.stopHere(p)
	case "watched":
		return g.watched(p)
	case "showChoosing":
		return g.showChoosing(p)
	case "answerHonour":
		return g.answerHonour(p, a.Option)
	case "answerInvitation":
		return g.answerInvitation(p, a.Option)
	case "answerDinner":
		return g.answerDinner(p, a.Option)
	}
	if !g.inPlay() {
		return refuse("the game is not running")
	}
	if g.lastQuestion() && a.Type != "backQuarter" && a.Type != "done" { // or whoever still has the turn could change what the others chose by
		return refuse("the last turn is over. All that is left is where your last money stands")
	}
	if a.Type == "invest" || a.Type == "divest" { // nor do these, but they need a game
		return g.trade(p, a)
	}
	if !slices.Contains(g.Pending(), playerID) {
		return refuse("it is not your turn")
	}
	switch a.Type {
	case "roll":
		return g.roll(p, a.Dice)
	case "choose":
		return g.choose(p, a.Size)
	case "buy":
		return g.buy(p, a.Qty, a.Option)
	case "sell":
		return g.sell(p, a.HoldingID, a.Qty)
	case "borrow":
		return g.borrow(p, a.Amount, a.Owed)
	case "repay":
		return g.repay(p, a.LoanID, a.Amount)
	case "remortgage":
		return g.remortgage(p, a.HoldingID, a.Owed)
	case "insure":
		return g.insure(p)
	case "settle":
		return g.settle(p, a.PolicyID)
	case "haggle":
		return g.haggle(p, a.Amount)
	case "check":
		return g.check(p)
	case "fix":
		return g.fix(p)
	case "pension":
		return g.setPension(p, a.Amount)
	case "checkout":
		return g.checkOut(p)
	case "giveUp":
		return g.giveUp(p)
	case "goHome":
		return g.goHome(p, a.Option)
	case "fly":
		return g.fly(p, a.Option)
	case "marry":
		return g.marry(p)
	case "part":
		return g.part(p)
	case "answer":
		if card := g.state.Card; a.Card != "" && (card == nil || card.ID != a.Card) { // pressed as another took its place
			return refuse("that was the answer to another card")
		}
		return g.answerAsked(p, a.Option, a.Ref)
	case "setAside":
		return g.setAside(p, a.Option)
	case "sendReturn":
		return g.sendLate(p, a.Option)
	case "registerVat":
		return g.registerLate(p, a.Option)
	case "tellMinistry":
		return g.tellMinistry(p)
	case "comeHome":
		return g.comeHome(p)
	case "improve":
		return g.improve(p, a.HoldingID, a.Option)
	case "quickSale":
		return g.quickSale(p, a.HoldingID, a.Qty)
	case "sue":
		return g.sue(p, a.Ref)
	case "forgive":
		return g.forgive(p, a.Ref)
	case "plead":
		return g.plead(p, a.Ref, a.Option)
	case "gift":
		return g.sendGift(p, a.ToID, a.Option, a.Ref)
	case "receive":
		return g.receive(p, a.Ref, a.Option)
	case "buyDream":
		return g.buyDream(p)
	case "bet":
		return g.bet(p, a.Option, a.Qty, a.Amount)
	case "callTime":
		return g.callTime(p)
	case "buildPart":
		return g.buildPart(p, a.Ref)
	case "backQuarter":
		return g.backQuarter(p, a.Option)
	case "lastChoice":
		return g.lastChoice(p, a.Option)
	case "done":
		return g.done(p)
	}
	return refuse("that is not a move in this game")
}

// beginTurn hands the turn to the player at index. Coming back to the first seat begins a new round.
func (g *Game) beginTurn(index int) { g.handOver(index, false, false) }

// endTurn is what follows a turn: another for the same player, if they have two a round, or the next player's.
func (g *Game) endTurn() {
	at := g.indexOf(g.state.TurnID)
	if !g.state.Race.Second && g.goesAgain(g.state.Players[at]) {
		g.handOver(at, true, true)
		return
	}
	g.beginTurn(at + 1)
}

// handOver passes over anyone who is missing turns. When the first seat leaves in their own turn, the next player takes that seat in a
// round which has already begun, and it must not be counted twice. Nor must it be when somebody has their second turn of a round.
func (g *Game) handOver(index int, begun, second bool) {
	g.lookForTarget()
	s := &g.state
	s.Card, s.Waiting, s.Passed = nil, []string{}, nil
	if last := g.player(s.TurnID); last != nil {
		last.seeBuyer(nil)
		last.walkBack()
	}
	for {
		newRound := index%len(s.Players) == 0 && s.TurnNo > 0 && !begun
		begun = false
		if newRound {
			if g.closeRound() {
				return
			}
			s.CallIn = max(0, s.CallIn-1)
			s.Race.Round++
			g.walkFlag()
			g.noteStandings()
			g.untie()
			g.playOn()
			g.turnWorld()
			g.turnRows()
			g.publish()
			g.bankRound()
			g.stirCraze()
		}
		p := s.Players[index%len(s.Players)]
		s.TurnID = p.ID
		s.TurnNo++
		if g.sitsOut(p) { // all that is left for them is the question at the end of a last turn
			s.Race.Second, second = false, false
			if g.askLast() {
				return
			}
			index++
			continue
		}
		if s.Race.Second = second; second {
			g.seconds++
		} else {
			g.dropCall(p.ID) // a second turn comes too soon for anybody to have answered
		}
		if p.SkipTurns == 0 {
			s.Phase = phaseRoll
			g.reviewCredit(p)
			g.escapeIfFree(p)
			if s.Race.Round > 1 { // with the running start it would be the first thing that ever happened to them
				g.firstLetter(p)
			}
			g.announceReturn(p)
			g.overnight(p)
			g.attendCourt(p)
			p.Style, _ = p.image()
			if p.Fame != nil && !p.hasDream() {
				p.beSeen()
			}
			g.hearOfHonours(p)
			g.askToDinner(p)
			return
		}
		g.passOver(p)
		if second = !second && g.goesAgain(p); second {
			begun = true
		} else {
			index++
		}
	}
}

// passOver has a player miss a turn. It goes by in a moment, so everybody is told why.
func (g *Game) passOver(p *Player) {
	p.SkipTurns--
	g.state.Passed = append(g.state.Passed, Passed{PlayerID: p.ID, Why: p.SkipWhy, Left: p.SkipTurns})
	why := map[string]string{missesRedundancy: " after being made redundant", missesFreshStart: " after a fresh start"}[p.SkipWhy]
	g.log(p.ID, fmt.Sprintf("%s misses a turn%s.", p.Name, why))
	if p.SkipTurns == 0 {
		p.SkipWhy = ""
	}
}

func (g *Game) done(p *Player) error {
	if g.state.Phase != phaseCard {
		return refuse("there is nothing to finish yet")
	}
	switch g.state.Card.Kind {
	case kindLast:
		return g.lastChoice(p, 0)
	case kindBacking:
		return g.keepSilent(p)
	}
	g.walkAway(p)
	if p.ID == g.state.TurnID && g.state.Card.asks() {
		g.leaveAsked(p) // the card stays up, so they can see how that went down
		return nil
	}
	if p.ID == g.state.TurnID && g.leaveCasino(p) {
		return nil // the card stays up, so they can see what the evening came to
	}
	if p.ID == g.state.TurnID {
		p.turnedDown(g.state.Card)
	}
	if p.ID == g.state.TurnID && g.state.Card.undecided() {
		g.unmask(p, false) // the card stays up, so they can see what they turned down
		return nil
	}
	g.stopWaitingFor(p.ID)
	return nil
}

func (g *Game) stopWaitingFor(id string) {
	s := &g.state
	last := g.lastQuestion()
	s.Waiting = slices.DeleteFunc(s.Waiting, func(w string) bool { return w == id })
	if last { // there is no turn after it, and nothing else to ask
		if len(s.Waiting) == 0 {
			g.finish()
		}
		return
	}
	if len(s.Waiting) == 0 && !g.landAfterRow(g.player(s.TurnID)) && !g.askForReturn(g.player(s.TurnID)) && !g.askAboutVAT(g.player(s.TurnID)) && !g.callOn(g.player(s.TurnID)) && !g.askLast() {
		g.endTurn()
	}
}

// show puts a card on the table and waits for the current player, plus anyone else who may sell.
func (g *Game) show(p *Player, card Card) {
	s := &g.state
	card.ID = fmt.Sprintf("card-%d", g.nextID())
	g.meetSeller(&card)
	g.sellerHasHeard(p, &card)
	card.Lifts = g.lifts(p, &card)
	card.Trade = p.tradeOn(&card)
	g.quote(&card)
	card.Sale, card.Days = g.saleOn(p, &card), p.daysFor(&card)
	s.Card, s.Phase, s.Waiting = &card, phaseCard, []string{p.ID}
	p.seeBuyer(&card)
	g.fileCard(p, &card)
	if card.Kind == kindProperty || card.Kind == kindBusiness {
		g.tell(Happening{Kind: saysDealShown, PlayerID: p.ID, Result: card.Class, Amount: card.Price})
	}
	for _, other := range s.Players {
		if other.ID != p.ID && card.waitsFor(other) {
			s.Waiting = append(s.Waiting, other.ID)
		}
	}
}
