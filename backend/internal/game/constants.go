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

	sizeSmall = "small"
	sizeBig   = "big"

	bankLoanID = "bank"
	homeLoanID = "home"
)

const (
	minPlayers = 2
	maxPlayers = 6

	maxChildren = 3
	turnsMissed = 2

	// loanStep is the unit the bank deals in. What each one costs a month depends on the interest rate and the player's credit score.
	loanStep = 1_000
	maxLoan  = 1_000_000
	maxQty   = 1_000_000

	outerIncomeMultiple = 100

	maxLogEntries = 60

	missesRedundancy = "redundancy"
	missesFreshStart = "freshStart"

	stampGaveBack = "Gave back"
	stampFounded  = "Founded a good cause"
)
