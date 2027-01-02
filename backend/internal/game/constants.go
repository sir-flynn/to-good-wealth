package game

const (
	phaseLobby  = "lobby"
	phaseRoll   = "roll"
	phaseChoose = "choose"
	phaseCard   = "card"
	phaseOver   = "over"

	ringInner = "inner"
	ringOuter = "outer"

	kindPayday      = "payday"
	kindOpportunity = "opportunity"
	kindMarket      = "market"
	kindSplurge     = "splurge"
	kindBill        = "bill"
	kindGiving      = "giving"
	kindBaby        = "baby"
	kindRedundancy  = "redundancy"
	kindCompany     = "company"
	kindVenture     = "venture"
	kindVisit       = "visit"
	kindDream       = "dream"
	kindSetback     = "setback"
	kindProperty    = "property"
	kindBusiness    = "business"
	kindShares      = "shares"
	kindApproach    = "approach"
	kindResidency   = "residency"
	kindMeeting     = "meeting"
	kindPublicity   = "publicity"
	kindLetter      = "letter"
	kindProblem     = "problem"
	kindCraze       = "craze"
	kindDeal        = "deal"   // a space for a big deal; its card is a property or a business
	kindRepair      = "repair" // something a player owns needs mending
	kindHotel       = "hotel"  // a holding
	kindCasino      = "casino"
	kindCar         = "car"
	kindHobby       = "hobby"
	kindFavour      = "favour"  // something a dream asks of its owner
	kindRow         = "row"     // a contract with another country, or the trouble that came of it
	kindTax         = "tax"     // a letter from the Ministry of Brown Envelopes
	kindLast        = "last"    // what becomes of what a player built
	kindBacking     = "backing" // which quarter everybody's last money stands behind
	kindCaller      = "caller"  // somebody who says that an honour can be bought
	kindSealed      = "sealed"  // what the others get of a card that is between its player and whoever it came from

	sizeSmall = "small"
	sizeBig   = "big"

	bankLoanID = "bank"
	homeLoanID = "home"
	taxLoanID  = "tax"
)

const (
	MinPlayers = 2
	maxPlayers = 6

	maxChildren = 3
	turnsMissed = 2

	// Losing a job again within two laps, which are six paydays, costs half as much and a turn less. The day itself counts as one more.
	shakenPaydays    = 7
	turnsMissedAgain = 1

	// loanStep is the unit the bank deals in. What each one costs a month depends on the interest rate and the player's credit score.
	loanStep = 1_000
	maxLoan  = 1_000_000
	maxQty   = 1_000_000

	maxLogEntries = 60

	missesRedundancy = "redundancy"
	missesFreshStart = "freshStart"

	stampGaveBack = "Gave back"
	stampFounded  = "Founded a good cause"
)
