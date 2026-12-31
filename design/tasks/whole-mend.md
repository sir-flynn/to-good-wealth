# whole-mend: what the joining left open

Branch `claude/whole-mend`, from `origin/claude/whole`. Another job, `claude/last-touches`, works at the same time on the camera following a piece, looking at a dream, the lobby and the sculptures: leave those alone, and keep changes to `CameraRig.tsx` and the director small.

1. **The board was empty in two pictures** of an early game, and the towns' report saw the same. The likely cause is that the canvas is wiped whenever its size changes and stays empty until the next picture. Prove it or find the real cause, then draw in the same turn as the size changes, so that nobody ever sees an empty board. Test it: change the size and the number of dots many times, on every level, and read the canvas back each time before the browser shows it.
2. **Memory grows by 3 or 4 listeners a game.** Find what keeps them, let it go, and play five games in a row to show that nothing grows.
3. **The download of the board has 0.7 KB left** of its limit. Find at least 15 KB in it that can be fetched later or made smaller, without anything appearing late. Do not raise the limit.
4. **`world:journeys` takes 13 minutes on GitHub** against 7 before the joining, and failed once because a journey had not begun by itself in five minutes. Find what takes longer there, by timing its parts in Check itself. If a player on a slow computer could meet it, mend it in the page. Then give it a job of its own if it still needs one. Do not lengthen the wait.
5. **The towns kept the page busy for 17.7 ms at a time** where 8 are allowed, nearly all of it three.js making a shader ready. Have the shaders made ready beforehand, at a time when nothing moves (`compileAsync`, or while the lobby is up), and measure again.
6. Look by eye at what the joining did not: a finished stay in a hotel, High and Ultra, the pictures of Firefox and WebKit, and the finale page by page on the three sizes.
