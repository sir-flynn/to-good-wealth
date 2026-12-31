//go:build balance

package game

import "testing"

// heedless is a bot that plays as if there were no quarters.
func heedless(g *Game, p *Player, a Action) Action {
	kept := g.state.Quarters
	g.state.Quarters = nil
	defer func() { g.state.Quarters = kept }()
	return g.BotAction(p.ID)
}

// TestBotsPlayForQuarters has one bot pay them no heed, among others that do. It should win less than its share.
func TestBotsPlayForQuarters(t *testing.T) {
	eachRace(t, func(t *testing.T, rt raceTable) {
		rt.length, rt.kinds = raceNormal, map[string]kind{"p1": {move: heedless}}
		games := playRaces(t, racesOf(rt, setting("RACE_GAMES", raceFirstSize*rt.players)))
		won := map[bool]*winShare{}
		for _, g := range games {
			add(won, true, g, "p1")
		}
		t.Logf("one that pays quarters no heed wins %.2fx its share of %d games", won[true].rate(), len(games))
		if won[true].rate() > 1 {
			t.Error("so there is nothing to be gained by playing for them")
		}
	})
}
