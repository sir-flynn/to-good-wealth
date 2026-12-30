package game

// callTime asks the table to agree on a last few rounds.
func (g *Game) callTime(_ *Player) error { return notYet() }

// vote answers that, with 0 for yes and 1 for no. Nobody waits for their turn to do it.
func (g *Game) vote(_ *Player, _ int) error { return notYet() }

// goNow walks out of The Grind while the door is open.
func (g *Game) goNow(_ *Player) error { return notYet() }

// lastChoice settles what becomes of what a player built: 0 keeps it running, 1 hands it on and 2 gives it away.
func (g *Game) lastChoice(_ *Player, _ int) error { return notYet() }

// carryOn says whether to play on after the result, with 0 for yes and 1 for no.
func (g *Game) carryOn(_ *Player, _ int) error { return notYet() }

// stopHere goes back to the result. Only the host may.
func (g *Game) stopHere(_ *Player) error { return notYet() }

// botEnding is a bot's part in all of that.
func (g *Game) botEnding(_ *Player) (Action, bool) { return Action{}, false }
