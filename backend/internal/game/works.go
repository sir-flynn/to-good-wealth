package game

// worksContent is what is said as something is done up. {name} is what it is about.
type worksContent struct {
	Started []string `json:"started"`
	Done    []string `json:"done"`
	Overran []string `json:"overran"`
	Stopped []string `json:"stopped"`
}

// improve does something up or makes a business grow: properly with option 0, for less with 1.
func (g *Game) improve(_ *Player, _ string, _ int) error { return notYet() }
