# towns-on-board-mend: what the reviews of the towns on the board left to do

Branch `claude/towns-on-board-mend`, from `origin/claude/towns-on-board`. Check each point against the code first, and say so in the report if one turns out to be wrong. `claude/town-changes-mend` is changing `handle.ts`, and `Keeper.ts` a little, at the same time, to raise a building course by course: fetch it now and then, keep your changes there small, and join it before you finish if it has reported.

1. **Three failures in a row on one town take everybody's town away for the rest of the game** (`Keeper.ts`). Keep what stands, set the failing town aside so that the others go on, and try it again after longer and longer waits. A phone that loses its network for ten seconds must have its towns back. Give up only if nothing was ever drawn, and even then try again when the network returns.
2. **What changes in a town seen close to comes too late**: the far form is drawn before the near one, and both pictures of the whole town are drawn again every time (0.3 to 1.8 s in the worker), while the show of an arrival waits 3 s. Draw the near form first where one stands, and draw only the changed part of the two pictures. Measure before and after.
3. **A worker that goes silent stops all towns.** Give each order about 30 seconds, then close the worker and begin again, by the rule of point 1.
4. **An upright phone pays for towns it does not show.** Start them there with the first wide view, visit or `askNear`, and let "Your town" start them.
5. **After a reload the towns can stand in other places**, if somebody has left. Have the server send how many streets were dealt at the start, as public state, and count places from that. Mirror it in `protocol.ts`.
6. **The download budget** does not count `TownLife`, and is over 90 KB with it. Count it, and have the worker fetch the public works and the grand buildings (`works.ts`, `recipes/grand.ts`) only when a town needs them. Do not raise the limit.
7. **Towns go on working during a journey** through the globe. Start and hand over nothing while the board is not shown.
8. **A lost graphics card:** add a step to `look.mjs` that loses it and gets it back, and keep live `hold` and `askNear` requests through it.
9. `upload.ts` keeps every mesh alive on the page after it has been handed over, about 6 MB on High. Let go of it.
10. `Keeper.next()` turns every town into text for each picture. Do it when something changes.
11. The signs go up in one piece of 1 MB. Split them as the rest is.
12. A town that is held gets no near form, and a sunk block may leave its shade and its lamplight on the ground. Look, and mend.
13. A player's own town should be the one seen best during play. At 1280 x 800 it is 70% clear and at 1024 x 768 only 35%, while others are wholly clear. Test how much of the island is clear, not only its middle, and choose the place by that.
14. **`secrets.test.ts` proves less than it says**: the recorded game holds no snag, and none of `hidden`, `arrival`, `sleeping` or `reasons`. Put made-up ones of every kind into what the test knows, check that each is present, and see the test fail when a town is made to show one. Correct "every secret" in the README and in the Go comment.
15. The report says that each game leaves four textures, a buffer and a program behind. A reviewer thinks that this is the piece picker's own renderer, which destroys its context. Count per context, and settle it.
