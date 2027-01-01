# table-join-1: one table out of seven pieces

Base: `origin/claude/table`. Your branch: `claude/table-join-1`. The task for the pieces was `design/tasks/table-pieces.md`; the rules and the plan are in `design/table/`, the drawings on `origin/life/tasks`.

## 1. Join
The pieces, each with its report in `design/reports/table-<letter>.md`. Read all seven reports whole before you begin: each has a part for you.

- A: `claude/table-a`. Or `claude/table-a-clean`, if its report says so; the same for F.
- B: `claude/table-b`. C: `claude/table-c-clean`. D: `claude/table-d`. E: `claude/table-e-clean`. F: `claude/table-f`. G: `claude/table-g-clean`.

**Never join a branch whose report says that its history trips the guard of the maps.** Join its clean one. Before each push look with `git log` that no such commit came along. The guard itself is not to be changed.

Join A first, then one at a time, with the types and tests after each.

## 2. Mend what several met, once and in the shared part
- **`Opened`**: on a phone it hangs from the top (`top: auto` is missing); on a laptop it is 38px short (the browser's own `max-height` is inherited); on a phone on its side with a notch it is off its place; the bar "somebody needs you" has to be inside the window at every size. It gets a way to be dressed: a cover, tabs and *Close* beside the sheet, a place for a button. Then the four covers made from outside with `:has()` (B's `Book`, C's `Cover`, D's `Folder`, E's `Sheet`) become one, and each sheet still looks as its piece left it.
- **`Explain`** keeps Escape to itself when it is open only because the mouse lay there. Mend it there, and take D's way round it out.
- Everything in the reports under "for the one who joins": a seat opens its own player's card (`atSeat`), the envelope (`atPost`), the one press more in the smokes on phones, `owned` for `LastBuys` and `ArrivalSummary`, the old names of tabs in the help and the hints, *Around the table* after the end of a game without *Pause* and *Your turn*, this player in the wide seat on phones.
- How long somebody's fifteen minutes of fame still last is back on their opened place card, as a public fact: let it into `public.ts`, and say it in a few words.
- The equestrian estate says "one chance in four of a rosette" (`dreams.json`), and the game gives one in five. The words follow the game. Look through the other dreams for the same fault.

## 3. Two checks that are red now and then. Find out why; do not just run them again
- `towns:table` sees no town of one's own on the phone, after *Try again*, in some runs (reports of `table-base` and `table-g`). Run it many times under load, and find out whether a player could see it too. If so, mend the game; if it is the tool, make it wait for what it means to see, and prove that it still fails when the town is not there.
- `smoke:phones` pressed *Buy 2* when the cash had gone (report of `table-b`). The same question.

## 4. Turn it on
When a whole game can be played in the new frame on all three sizes, by mouse, touch and keyboard, in three browsers, the new frame becomes the only one, and `?frame=table` and the old frame's own parts go, as far as waves 2 and 3 do not need them (plan, sections 5 and Q). Weigh it: the limits stay as they are. If the old frame has to stay a while for a reason you can name, leave the switch, turned on, and say so.

## 5. Look at the whole
Play whole games with the real 3D board at 1366x768, 1920x1080, 390x844, 390x664 and 844x390. Seven people made these sheets without seeing each other's. Lay them side by side and make them one family: the same paper, covers, tabs, type, spacing, sounds of a press and words for the same thing. Then set each beside its drawing. What looks less than excellent gets mended now.

Keep some 20 pictures of real games, at 1366x768 and 390x844, in an artifact of a run of Check named `table-wave-1`, among them the opened dream and the passport on a phone, which the owner has not seen.

## Done
Check green but for `TestEveryOtherRace` (or wholly, if the cure of `claude/judging` is in by then; do not join that yourself). Push the finished commit as `claude/table` too, by a plain forward push. Report in `design/reports/table-join-1.md`, last, with a list for each piece of wave 2, H to N, of its files, its door and what it must not touch.

## Seen in F's pictures, to be mended in part 5
- The first page on a laptop: the logo and its words lie in a large dark box hung over the sky, which is heavy beside `B-Welcome`. Find a way that keeps the words readable and lets the picture be seen: smaller, or a shade in the sky itself.
- The lobby on a phone: with a long name, *Start without …* takes three lines. Shorten what it shows, and keep the whole name for a screen reader.
- The lobby shows *Setting the table…* on an empty page while it is fetched. Fetch it early enough that this is hardly ever seen.

## After A's report
- Join `claude/table-a` itself. Its nine points "for whoever joins" are yours, the fifth included: a form on paper must be able to stand on the table without dusk round it, as wave 2 begins with that.
- **Weight:** A leaves 6.8 KB for all the others while both frames are there. So take the old frame away early, and let the budget be red on commits in between, but not at the end. The limit stays at 142.2 KB; the plan wants 5 KB more than before the table at the very end, so say what is still to be lost and by whom.
- On a phone with a card out, shares must be within reach to pay for a deal: the bank book leads to the market, and back to the card. Try it in a real game.
- Firefox and WebKit have not played the new frame yet. Let Check do so, and mend what they find. Run `npm run measure` against `origin/claude/joined-2`.
