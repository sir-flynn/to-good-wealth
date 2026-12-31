package game

import "testing"

func TestABigDealStandsHereOrNext(t *testing.T) {
	g, p := dealt(t, offices, false, 1_000_000)
	for _, option := range []int{-1, 2} {
		if g.Apply(p.ID, Action{Type: "buy", Option: option}) == nil {
			t.Fatalf("a big deal could stand in place %d", option)
		}
	}
	must(t, g.Apply(p.ID, Action{Type: "buy", Option: standsNext}))
}

func TestPointsInHandAreInNoTotal(t *testing.T) {
	order := []placed{{Score: Score{PlayerID: "a", Total: 20, InHand: 40}, p: &Player{}}, {Score: Score{PlayerID: "b", Total: 25}, p: &Player{}}}
	if _, c := toldApart(order[0], order[1]); c <= 0 {
		t.Error("points in hand put somebody in front")
	}
}

func TestWorthNamesEverythingThereIsToEarn(t *testing.T) {
	w := worth(MinPlayers, raceNormal)
	equal(t, "a quarter", w.Quarter, quarterPoints)
	equal(t, "a part", w.Part, partPoints)
	equal(t, "money for a pound of pay", w.MoneyPer, moneyPer)
}
