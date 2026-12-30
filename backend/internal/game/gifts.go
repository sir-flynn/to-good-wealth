package game

type giftContent struct {
	Notes     map[string][]string `json:"notes"` // by kind: weekend, builder or garden
	Opened    []string            `json:"opened"`
	Returned  []string            `json:"returned"`
	Ornaments []ornament          `json:"ornaments"`
}

type ornament struct {
	ID   string `json:"id"`
	Name string `json:"name"`
}

// sendGift gives a weekend away with option 0, a builder with 1 or something for the garden with 2. Ref is the place or the ornament.
func (g *Game) sendGift(_ *Player, _ string, _ int, _ string) error { return notYet() }

// receive keeps a gift with option 0 and sends it back with 1.
func (g *Game) receive(_ *Player, _ string, _ int) error { return notYet() }

// peace closes whatever one player could hold against another, once they have kept a gift from them.
func (g *Game) peace(_, _ *Player) {}
