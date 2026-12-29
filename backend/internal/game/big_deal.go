package game

// bigDeal is a property or a business in The Good Life. Its two versions differ only in what they say, and one of them has a snag.
type bigDeal struct {
	Kind     string `json:"kind"`
	Class    string `json:"class"`
	Title    string `json:"title"`
	Price    int    `json:"price"`
	Worth    int    `json:"worth"` // where that is not the price
	Down     int    `json:"down"`
	Cashflow int    `json:"cashflow"` // a payday, after the mortgage
	Sound    string `json:"sound"`
	Snag     string `json:"snag"`
	Wrong    string `json:"wrong"` // what the snag was
}
