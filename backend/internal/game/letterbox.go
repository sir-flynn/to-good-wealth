package game

import "slices"

// Every letter from the Ministry of Brown Envelopes is kept, so that whoever it came to can read it again. Some are private, so they are
// in no State, and Mine says only that something has changed. The letters themselves are sent when their owner asks.

const (
	mostLetters = 40 // for each player. The oldest go first, and Older counts them

	fromMinistry = "ministry" // on a card
	stampPaid    = "paid"
	stampLate    = "late"
)

// letterbox is what the engine keeps for one player.
type letterbox struct {
	letters []*Letter // oldest first
	older   int
	came    int
	changes int
	card    *Letter // the one on the table
	news    *Letter // the latest of those in Taxes.News, which the next on the same day would join
}

// marks are what a letter has on it besides its words.
type marks struct {
	stamp   string
	figures *Figures
}

// file keeps a letter as it comes.
func (g *Game) file(p *Player, l Letter) *Letter {
	b := &p.letterbox
	b.came++
	b.changes++
	l.No, l.Round = b.came, g.round+1
	b.letters = append(b.letters, &l)
	if over := len(b.letters) - mostLetters; over > 0 {
		b.letters = slices.Delete(b.letters, 0, over)
		b.older += over
	}
	g.tellOfLetter(p, 0)
	return &l
}

func (g *Game) fileNews(p *Player, n *TaxNews) *Letter {
	return g.file(p, Letter{Title: n.Title, Body: n.Body, Stamp: n.Stamp, Figures: n.Figures})
}

// fileCard keeps the card on the table, if it is a letter.
func (g *Game) fileCard(p *Player, c *Card) {
	p.letterbox.card = nil
	if c.From == fromMinistry {
		p.letterbox.card = g.file(p, Letter{Title: c.Title, Body: c.Body, Stamp: c.Stamp, Return: c.Return, Cost: c.Cost, Gain: c.Gain})
	}
}

// markCard brings the kept letter up to date with the one on the table, once that has been answered.
func (p *Player) markCard(c *Card) {
	l := p.letterbox.card
	if l == nil {
		return
	}
	found := c.Approach != nil && c.Approach.Reveal != nil
	if l.Stamp != c.Stamp || l.False != found {
		l.Stamp, l.False = c.Stamp, found
		p.letterbox.changes++
	}
}

// taxNews writes about tax in The Grind. The pairs fill the gaps in the words.
func (g *Game) taxNews(p *Player, w moment, m marks, pairs ...string) {
	p.Ministry.News = w.letter(pairs...).with(m)
	g.fileNews(p, p.Ministry.News)
}

// vatNews writes about VAT.
func (g *Game) vatNews(p *Player, w moment, m marks, pairs ...string) {
	p.till.news = w.letter(pairs...).with(m)
	g.fileNews(p, p.till.news)
}

// outerNews writes about tax in The Good Life. Two that come on the same day are one letter.
func (g *Game) outerNews(p *Player, w moment, m marks, pairs ...string) {
	t, b := p.taxes(), &p.letterbox
	joins := t.News != nil && b.news != nil
	t.news(w, pairs...)
	if !joins {
		t.News.with(m)
		b.news = g.fileNews(p, t.News)
		return
	}
	t.News.with(marks{}) // the words have both sets of figures, and one table could not
	b.news.Body, b.news.Stamp, b.news.Figures = t.News.Body, "", nil
	b.changes++
}

func (n *TaxNews) with(m marks) *TaxNews {
	n.Stamp, n.Figures = m.stamp, m.figures
	return n
}

// Letters is every letter this player has been sent, newest first. It is for their eyes only, and a copy.
func (g *Game) Letters(playerID string) Letters {
	all := Letters{Letters: []Letter{}}
	p := g.player(playerID)
	if p == nil {
		return all
	}
	all.Older = p.letterbox.older
	for _, l := range slices.Backward(p.letterbox.letters) {
		all.Letters = append(all.Letters, *l)
	}
	return all
}
