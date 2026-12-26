package server

import (
	"net/http"
	"net/netip"
	"strings"
)

// origin is where a visitor comes from, for limits. An IPv6 customer can be given a whole /48 of networks, so those also
// share a wider budget; for IPv4 the site is empty.
type origin struct{ address, site string }

const siteFactor = 4 // how many addresses' worth one site may use

// clientOrigin names the visitor for rate limiting. Forwarded addresses are read from the right, because each
// trusted proxy appends the address it saw and anything further left can be forged.
func clientOrigin(r *http.Request, trustedProxies int) origin {
	if trustedProxies > 0 {
		hops := strings.Split(strings.Join(r.Header.Values("X-Forwarded-For"), ","), ",")
		if i := len(hops) - trustedProxies; i >= 0 {
			if addr, err := netip.ParseAddr(strings.TrimSpace(hops[i])); err == nil {
				return originOf(addr)
			}
		}
	}
	if remote, err := netip.ParseAddrPort(r.RemoteAddr); err == nil {
		return originOf(remote.Addr())
	}
	return origin{address: r.RemoteAddr}
}

// originOf groups IPv6 by /64, which is what a single home or phone is given.
func originOf(addr netip.Addr) origin {
	addr = addr.Unmap().WithZone("")
	if addr.Is6() {
		return origin{netip.PrefixFrom(addr, 64).Masked().String(), netip.PrefixFrom(addr, 48).Masked().String()}
	}
	return origin{address: addr.String()}
}
