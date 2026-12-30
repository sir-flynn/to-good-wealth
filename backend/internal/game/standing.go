package game

// The three names somebody can have, by their reputation.
const (
	nameDoubted = "doubted"
	nameKnown   = "known"
	nameTrusted = "trusted"
)

// standingWords is what a name is called, and what it does.
type standingWords struct {
	Title string   `json:"title"`
	Lines []string `json:"lines"`
}
