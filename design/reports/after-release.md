# After the release of 2 January 2027

`c592a3f3` on `main` is live, with its maps in the GitHub release `world-1`. The release before it is `3f4c7c2b`, for going back. `main` is one new commit: the work behind it is on `life/next`. Start new work from `main`.

## To set up another computer
1. Clone the repository. Then, in `frontend`: `npm ci`, and `npm run world`, which fetches the maps.
2. Go and Node are in the versions that `backend/go.mod` and `.github/workflows/check.yml` name.
3. The owner's private files are not in git. Nothing but making maps again, and the guard for names that are never said, needs them.

## Open
- New pictures for the README (`docs/images/deal.jpg, decisions.jpg, phones.jpg, dream-picker.jpg, hero.jpg`) and `frontend/public/social.jpg`, which show the old look. They want a real graphics card.
- Changing the level of graphics stops the picture for a moment. In `scene/change/preparation.ts`, `settle()` should take its turn before the fence, and so should `meetShaders.ts`. `FORGOTTEN_ALONE_MS` has to grow with that.
- Measure what flights cost the server and the bill once people play, and bring HOSTING.md up to date.
- A tag starts the rehearsal again (`rehearse.yml` has no filter for tags), and a release waits for it.
- Try the game on a real iPhone, and in Safari on a Mac.
- Check `tax_facts.json` before 6 April 2027.
- `life/board-pace` has an unfinished try at drawing the board only while something moves.
