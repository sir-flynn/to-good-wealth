package game

// The kinds of grounds there are for a lawsuit.
const (
	groundWorks  = "works"  // cheap works beside something of theirs
	groundStaff  = "staff"  // their people were hired away
	groundStay   = "stay"   // they stayed in a hotel that had been let run down
	groundUnpaid = "unpaid" // they were a supplier, and were not paid in full
)

type courtContent struct {
	Grounds  map[string][]string `json:"grounds"`  // what was done, by kind
	Evidence map[string]evidence `json:"evidence"` // by kind
	Won      []string            `json:"won"`      // the judge, for whoever sued
	Lost     []string            `json:"lost"`
	Settled  []string            `json:"settled"`
	Sorry    []string            `json:"sorry"`
	Silent   []string            `json:"silent"`
}

// evidence is what everybody saw, and what each side kept.
type evidence struct {
	Everybody fact `json:"everybody"`
	Victim    fact `json:"victim"`
	Defendant fact `json:"defendant"`
}

// fact is worded for the side it helps.
type fact struct {
	Victim    []string `json:"victim"`
	Defendant []string `json:"defendant"`
}

func (g *Game) sue(_ *Player, _ string) error { return notYet() }

func (g *Game) forgive(_ *Player, _ string) error { return notYet() }

// plead answers a case: 0 settles, 1 says sorry and 2 fights.
func (g *Game) plead(_ *Player, _ string, _ int) error { return notYet() }

// wrong notes that one player has harmed another, who may then have grounds to sue. The holding is the victim's, if it was one.
func (g *Game) wrong(_ string, _, _ *Player, _ *Holding) {}
