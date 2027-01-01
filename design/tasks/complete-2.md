# The whole, mended after its two last reviews

**Branch:** `claude/complete-2`, from `origin/claude/complete`. Report: `design/reports/complete-2.md`. Read `RULES.md` and `design/reports/complete.md` first. Each point with a test that fails without its cure. Somebody else works on the pace of drawing (`settings/` for quality, resolution and Auto; `scene/pace`, `journey/path.ts`) and on `tools/world/bake/list.mjs`: leave those to them.

## Secrets between players
1. **VAT shows in the sums.** Each holding's `cashflow` is public and so is `finances.passive`, from which `vatInTill()` is taken: whoever adds up knows that somebody is late or has split their business. What others are sent of passive and cash flow has to agree with the holdings and with the payday line, for somebody in the drawer, somebody who split, and anybody else. What the owner sees stays. Look at what the page then says about how near others are to leaving The Grind: it must neither lie nor tell.
2. **The hard month** (`sleeping.go`, `content/sleeping.json`) has a title that nothing else has, so the table knows at once what it is. Others get a sealed card, as with any private thing, and the log has the same words as for other private visitors. `docs/RULES.md` says so.
3. `docs/RULES.md`, where it says that insurance, loans and pensions are for their own player alone: say also that cash and sums are public, so a payment can be noticed though not what it was for.

## The page that loads itself again
4. `newRelease.ts`, `useFetched.ts`. Once, in WebKit, an open help sheet vanished as a phone was turned, just after the line had been cut: a decorative part had failed to load, and the page reloaded itself a moment after the sheet was closed.
   - A part with a fallback (towns and their life, the world, the finishes and finest textures, causeways) never makes the page reload. It is asked for again when the line is back. If a browser will not ask twice for the same module, offer it in words, and force nothing.
   - Only a part without which nobody can play makes it reload, after several quiet seconds: no sheet, no card to answer, not in somebody's turn that is being watched move, and looked at once more right before. Once it is on its way, nothing can be opened any more.
   - The true case as a test in `phoneGame`.

## Less motion
5. `settings/store.ts` keeps `reducedMotion: false` for people who never chose, as soon as anything else is saved, and from then on the system is not asked. Keep it only once the player has pressed the setting. An old saved `true` is a choice; an old saved `false` counts as none, and the system is asked. Test: open, change the volume, ask the system for less, open again.

## Smaller
6. `Movement.tsx`: a delayed figure is written into text that React owns. Lay the old figure over the top instead, or else make sure that an outdated one can never come back.
7. `Layout.tsx`, `settles`: a first press is used up only where something is there to settle.
8. `audio/graph.ts`, `Graph.start()`: a limit in time, and another try at the next press.
9. `models/dreams/load/workshop.ts`: a limit for a worker that never answers, as `town/studio.ts` has.
10. `net/apart.ts`: all letters from the right, by `\p{Script=…}` or with U+10800 to 10FFF and U+1EC00 to 1EEFF.
11. `check.yml` no longer runs by itself for `claude/table`.
12. The guard (`guard.mjs`, `nearby.mjs`): refuse pictures that carry EXIF, XMP, GPS or text blocks; read commit messages and tags for pairs of degrees as files are; and `npm test` says in one line, outside Check, when the hook is not turned on in this clone.
13. `webgl-constants` names no licence in the lock file: find out whether it is in the build, and if so which licence it has, and have `licences.txt` say it.

## Proof
Types, all tests, build, budget (no limit moved), guards. Whole games by `smoke`, `smoke:phones` and `smoke:bots`. Check on the last commit with its `headSha`, all green but `TestEveryOtherRace`. Push the report only once it is final.
