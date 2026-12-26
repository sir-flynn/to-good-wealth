package room

import (
	"strings"
	"unicode"

	"golang.org/x/text/unicode/norm"
)

// twins are letters drawn the same as another in most typefaces: Cyrillic and Greek beside Latin, then I, l, 1 and 0, O.
var twins = strings.NewReplacer(
	"А", "A", "В", "B", "Е", "E", "К", "K", "М", "M", "Н", "H", "О", "O", "Р", "P", "С", "C", "Т", "T", "У", "Y", "Х", "X",
	"Ѕ", "S", "Ј", "J", "Ё", "Ë", "Ї", "Ï", "І", "l",
	"а", "a", "е", "e", "о", "o", "р", "p", "с", "c", "у", "y", "х", "x", "ѕ", "s", "ј", "j", "і", "i", "ё", "ë", "ї", "ï",
	"ԁ", "d", "һ", "h", "ӏ", "l", "ԛ", "q", "ԝ", "w",
	"Α", "A", "Β", "B", "Ε", "E", "Ζ", "Z", "Η", "H", "Ι", "l", "Κ", "K", "Μ", "M", "Ν", "N", "Ο", "O", "Ρ", "P", "Τ", "T",
	"Υ", "Y", "Χ", "X", "ο", "o", "ν", "v",
	"I", "l", "1", "l", "|", "l", "0", "O",
)

// blanks count as printed characters but draw nothing, or a box, depending on the font.
const blanks = "\u2800\ufffc\U00013441\U00013442\U00016fe4\U0001d159"

// invisible characters change a name without changing how it reads.
func invisible(r rune) bool {
	return !unicode.IsGraphic(r) || strings.ContainsRune(blanks, r) || unicode.In(r, unicode.Other_Default_Ignorable_Code_Point, unicode.Variation_Selector)
}

// alike says whether two names could be taken for each other. It errs on the side of yes, which only costs a number.
func alike(a, b string) bool {
	a, b = seen(a), seen(b)
	return strings.EqualFold(a, b) || strings.EqualFold(twins.Replace(a), twins.Replace(b))
}

// seen is what is left of a name once its invisible parts and letter widths are set aside.
func seen(name string) string {
	return strings.Map(func(r rune) rune {
		if invisible(r) {
			return -1
		}
		return r
	}, norm.NFKC.String(name))
}
