# The owner has listened: three takes change

**Branch:** `claude/sounds-2`, from `origin/claude/sounds`. Report: `design/reports/sounds-2.md`. Read `RULES.md` and `sounds.md` first, and how `claude/sounds` did it.

The owner chose by ear. New raw recordings of `honour-touch-2`, `honour-applause` and `honour-letter` are in `design/sounds/` on `origin/life/tasks`, in place of the former ones. All others are the ones the owner chose: they stay byte for byte as `claude/sounds` has them.

1. Master the three with `audio/master.py` and list them with `scripts/sync_audio.sh`. Never commit a raw file.
2. `honour-applause` begins at nearly full strength and ends before it is quite still: give it a soft beginning of about a third of a second, and a fade to nothing. `honour-letter` ends while paper rustles loudly: a short fade that does not sound cut off. `honour-touch-2` is a soft pat and much quieter in its raw form than the first touch: the two have to sound like one sword touching two shoulders, so match them by ear's measure and not only by their mean.
3. Hold the timing of the whole ceremony against `honours.ts` again with the new applause and touch, and render `design/reports/sounds/ceremony.mp3` anew.

Tests, types, build and budget; Check on the last commit with its `headSha`, all green but `TestEveryOtherRace`.
