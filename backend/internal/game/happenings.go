package game

import "slices"

// What the board is told about, by the kind of a Happening. Those with nothing to tell them yet belong to rules still to be written.
const (
	saysArrived       = "arrived"        // Amount is the first payday
	saysCarried       = "carried"        // one for each thing that comes too
	saysDealShown     = "deal-shown"     // Result is the class, Amount the price
	saysDealBought    = "deal-bought"    // Amount is the price; Result is "fame" for something famous that was kept
	saysDealSnag      = "deal-snag"      //
	saysDealLost      = "deal-lost"      // Result is the class: the seller has gone
	saysWorksStarted  = "works-started"  // Level to come; Result is proper or cheap
	saysWorksDone     = "works-done"     // Level
	saysWorksOverran  = "works-overran"  // Amount
	saysWorksStopped  = "works-stopped"  // Amount still needed
	saysRunDown       = "run-down"       //
	saysMended        = "mended"         //
	saysGrown         = "grown"          // Amount is what it cost
	saysFloated       = "floated"        // Amount is what it raised
	saysClosed        = "closed"         //
	saysStakeBought   = "stake-bought"   // PlaceID, Space, Amount
	saysStayed        = "stayed"         // OtherID is the owner, or nobody in a hotel of one's own; Space, Amount
	saysSold          = "sold"           // Amount; Result is buyer, quick or freshStart
	saysHarmed        = "harmed"         // OtherID lost Amount; Result is the kind of grounds. The holding and its plot are theirs
	saysSuitServed    = "suit-served"    // OtherID, Ref
	saysSuitAnswered  = "suit-answered"  // by PlayerID, whom OtherID sued; Ref; Result is settled, sorry or fight
	saysSuitHeard     = "suit-heard"     // OtherID, Ref, Amount; Result is won or lost
	saysGiftSent      = "gift-sent"      // OtherID, Ref; Result is which gift
	saysGiftOpened    = "gift-opened"    // the same, with whose garden in HoldingID
	saysGiftReturned  = "gift-returned"  //
	saysNameChanged   = "name-changed"   // Result is doubted, known or trusted
	saysFreshStart    = "fresh-start"    // followed by whatever had a building, each as sold
	saysDreamReserved = "dream-reserved" // Space, Amount
	saysDreamBought   = "dream-bought"   // Space, Amount
	saysSharesEnded   = "shares-ended"   // Result is boom, buyout or bust; Amount is what they paid out
	saysCasinoArrived = "casino-arrived" //
	saysCasinoSpin    = "casino-spin"    // Result is won or lost; Amount
	saysCasinoLeft    = "casino-left"    // Amount, below zero if they lost
	saysCarTicking    = "car-ticking"    //
	saysCarDied       = "car-died"       //
	saysCarReplaced   = "car-replaced"   // Amount
	saysCameBack      = "came-back"      // from a real loss. Result is which kind, Amount the points
	saysFlagWalks     = "flag-walks"     // it has come closer, to Amount
	saysLastLap       = "last-lap"       // Result is why it was called, Amount the rounds left; by nobody unless somebody reached the flag
	saysLastRound     = "last-round"     //
	saysLastDay       = "last-day"       // the game is over
	saysTaxLetter     = "tax-letter"     // Result is real, refund, asks for one that nobody has vouched for or, once it has been found out, false; Amount for the first two
	saysTaxLate       = "tax-late"       //
	saysTaxPaid       = "tax-paid"       // Amount
	saysVATRegistered = "vat-registered" // Amount is what it cost to have left it late, if they did
	saysTaxNamed      = "tax-named"      // a large sum was hidden, and everybody may read whose; Amount is the tax
	saysMovedAbroad   = "moved-abroad"   //
	saysRowOpened     = "row-opened"     // Ref is the row, for all of these
	saysRowSigned     = "row-signed"     //
	saysRowPapers     = "row-papers"     // the headline
	saysRowCame       = "row-came"       // it happened
	saysRowPassed     = "row-passed"     // or it did not
	saysQuarterTaken  = "quarter-taken"  // Ref is the quarter, OtherID whoever ran it until now
	saysPartBought    = "part-bought"    // Ref is the landmark, Amount the price
	saysLandmarkDone  = "landmark-done"  // Ref; by whoever paid for the last part
	saysWentOut       = "went-out"       // PlaceID, for this and the next two, and never why
	saysMovedIn       = "moved-in"       //
	saysMovedOut      = "moved-out"      //
	saysHonoured      = "honoured"       // Result is sir, dame or nothing for somebody who uses no title. The same for the next
	saysHonourLost    = "honour-lost"    //
	saysCameHome      = "came-home"      // or is counted as living here after all; Amount is the tax they owe for it
)

const (
	maxHappenings = 30

	shotAll  = 1 // everybody goes to look
	shotFree = 2 // only if the camera is free
	shotNone = 3
)

// shots is how far each deserves the camera. Anything not here is worth a look if the camera is free.
var shots = map[string]int{
	saysArrived: shotAll, saysDealBought: shotAll, saysDealSnag: shotAll, saysWorksDone: shotAll, saysGrown: shotAll, saysFloated: shotAll,
	saysClosed: shotAll, saysFreshStart: shotAll, saysStakeBought: shotAll, saysHarmed: shotAll, saysSuitServed: shotAll, saysSuitHeard: shotAll,
	saysDreamReserved: shotAll, saysDreamBought: shotAll, saysCasinoArrived: shotAll, saysLastDay: shotAll,
	saysFlagWalks: shotNone, saysCarried: shotNone, saysStayed: shotNone, saysNameChanged: shotNone, saysSharesEnded: shotNone,
	saysQuarterTaken: shotNone, saysPartBought: shotNone, saysLandmarkDone: shotNone,
	saysWentOut: shotNone, saysMovedIn: shotNone, saysMovedOut: shotNone, saysHonoured: shotNone, saysHonourLost: shotNone,
	saysRowOpened: shotNone, saysRowSigned: shotNone, saysRowPassed: shotNone,
}

// telling numbers what the board is told, and rations the camera.
type telling struct {
	last   int // it survives a rematch, so that no page takes something new for something it has shown
	all    bool
	freely bool
}

func (t *telling) newMove() { t.all, t.freely = false, false }

// shot lets one move have the camera for everybody once, and once more if it is free. Whatever else happens in it does without.
func (t *telling) shot(want int) int {
	if want == shotAll && !t.all {
		t.all = true
		return shotAll
	}
	if want != shotNone && !t.freely {
		t.freely = true
		return shotFree
	}
	return shotNone
}

// tell adds to what the board is to show. It changes nothing in the game.
func (g *Game) tell(h Happening) {
	g.noteMoment(h)
	want, ok := shots[h.Kind]
	if !ok {
		want = shotFree
	}
	g.told.last++
	h.Seq, h.Shot = g.told.last, g.told.shot(want)
	list := append(g.state.Happenings, h)
	if extra := len(list) - maxHappenings; extra > 0 {
		list = slices.Delete(list, 0, extra)
	}
	g.state.Happenings = list
}

// tellOf tells the board about something a player owns, or owned until just now.
func (g *Game) tellOf(p *Player, thing Holding, h Happening) {
	h.PlayerID, h.HoldingID, h.Plot, h.Class = p.ID, thing.ID, thing.Plot, thing.Class
	g.tell(h)
}

// tellPlace tells the board that a player has gone to a place, moved in or moved out. It says where, and never why.
func (g *Game) tellPlace(kind string, p *Player, place Place) {
	g.tell(Happening{Kind: kind, PlayerID: p.ID, PlaceID: place.ID})
}

// stands reports whether something a player owns has a building of its own.
func (h Holding) stands() bool { return h.Kind == kindProperty || h.Kind == kindBusiness }

// freePlot is the lowest place that is free on a player's street.
func (p *Player) freePlot() *int {
	plot := 0
	for slices.ContainsFunc(p.Holdings, func(h Holding) bool { return h.Plot != nil && *h.Plot == plot }) {
		plot++
	}
	return &plot
}

// dealStreets gives everybody their side of the board, in the order they play.
func (g *Game) dealStreets() {
	g.state.Streets = len(g.state.Players)
	for i, p := range g.state.Players {
		p.Street = &i
	}
}
