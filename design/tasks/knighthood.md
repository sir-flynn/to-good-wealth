# knighthood: a good enough name may bring a title

Branch `claude/knighthood`, from `origin/claude/whole`. The owner's wish: when your reputation is high enough, there is a chance that you are awarded a knighthood. Read "Your name", "In the public eye", "The race" and "The last money" in `docs/RULES.md` first. The figures below are where to begin: measure, and change them where the measuring says so.

## The rule
- **Who**: somebody in The Good Life with a reputation of 80 or more at the start of two of their own turns running. From the second of these on there is a chance each turn, about 15% at 80 and rising to 30% at 100, so that it is earned and never certain. Once offered, never offered again. Not once the last lap has been called, nor while playing on, nor while they are played for, away or in bed.
- **How often**: aim for somebody at the table getting one in about one normal game in three, and seldom more than one in a game. Say how often at each length and number of players.
- **What decides**: only the name. Never what they own, and no gift may buy it. Its dice are its own, apart from the game's, so that every other card and roll stays as it would have been.
- **The letter comes from the Cabinet Office**, not from the Palace. In life its honours secretariat writes in strict confidence, once the list is agreed, to ask whether somebody would be content for their name to go forward to the King, and is answered in writing. Nothing may be said until the list is published. After that the Palace invites them to an investiture. So: the letter from the Cabinet Office, the answer, the list, the ceremony.
- **It** is private (`Mine`), as real ones are: the table hears nothing until it is accepted. Three answers: *Accept as Sir*, *Accept as Dame*, *Decline*. Never guess which from a name, a face or a marriage. Also a way to accept and not use a title. No answer in time is asked again on the next turn, and never accepts by itself.
- **What it brings**: 5 points, kept, with a line of its own in the race and in the results, and the title before their name wherever the table reads it: the players' list, the log, cards about them, the podium. Declining brings no points, is told to nobody, and gives +2 to their name, for reasons they may keep to themselves.
- **It can be lost**: a name that falls under 30 forfeits it, points and title, and the table is told. It does not come back.
- **It cannot be bought.** Once in a while, somebody with a name of 60 to 79 gets a visit from a pleasant man who can "have a word" for a donation. Selling honours has been a crime in Britain since 1925. Saying yes costs the money, brings no title, rules out the real one, and comes out three times in four, for 10 off the name. The words on the card have to give a careful reader enough to know. Turning him away costs nothing. Use the machinery of `approach` or `publicity`, whichever fits, and leave this out of the judging of choices unless it fits there without trouble.
- **The balance**: 5 points must not decide games by luck. Measure how often the winner changes because of it. If it is more than one game in 30, give the title without points, and say so.
- Bots accept, nearly always. A title for a bot follows its name in the same neutral way: draw it.

## How it looks and sounds
- A letter headed "Cabinet Office", in plain type and with no crest, marked "In confidence", in dry, warm and official words of our own ("would you be content for..."). The ceremony is the Palace's. Several tellings, so that a second game does not repeat the first.
- Once accepted, a short ceremony on the board for the whole table: the piece on a small cushion, a sword that touches one side and then the other, light, sound as below. Five seconds at most, never holding up anybody's move, still with reduced motion, and not while the camera is away on a visit or a journey. It is fetched only when needed: the board's download has no room left.
- A small sign of it stays on the player's row for the rest of the game.
- No real monarch, politician, family, coat of arms or emblem, by name or by likeness. "The King", "the Palace" and "the Cabinet Office" as institutions are enough.
- The help, `RULES.md`, the reel's moments, the ending's stories and the hint for somebody who comes near ("People are saying good things about you") know of it. Long names of 20 letters with a title have to fit on all three sizes, on phones too.

## Sound
It gets music and sounds of its own, made in ElevenLabs by the owner's side, as all the others were. You cannot make them. What you do:
- Add them to `audio/spec.json` in the form of its neighbours, each with a prompt as careful as theirs: a stately ceremonial piece of about 12 seconds for the ceremony, brass and strings, instrumental, that carries the four-note melody of the main theme and is nobody else's tune (no anthem, no known march); a heavy envelope opened and thick paper unfolded; a sword drawn softly and laid on each shoulder; warm polite applause in a large hall with a carpet; and a short low turn for when a title is lost.
- Wire up their names, times and levels, and let the nearest sounds that the game has stand in until the files are there, in one place that is easy to change. The ceremony has to be right with the sound off.

## Tests
Every edge: the turn it is offered on is taken over by another card, a vote, a pause; leaving; the last lap called while the letter lies open; a rematch; a name that falls and rises; two players; a table of bots; that nothing of the letter or of declining reaches anybody else; that all other cards and rolls are the same with it and without it. The simulations have to pass with no limit moved.

Another job, `claude/last-touches`, is changing the camera and the lobby, and `claude/whole-mend` what the board downloads: keep out of their way.
