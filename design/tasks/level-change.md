# level-change: no standstill when the picture changes its level

Base: `origin/claude/joined-2`. Your branch: `claude/level-change`.

Measured on a real laptop (integrated graphics, 1920x1080): with the picture on Auto the game starts on Medium, finds it too slow and drops to Low. **The whole page then stands still for 6 to 8 seconds.** Starting a game stops the picture for 1 to 2 seconds on Medium and above, and now and then for more. The owner will play on such a laptop. This is the worst thing that is left in how the game runs.

1. **Find out what takes the time.** The likely things: every shader made again at once because lights, shadows, tone or passes change; materials and geometry thrown away and built again; the picture's targets made anew; dreams and towns ordered again on the page's thread. Count programs made, shaders compiled, buffers and textures uploaded and components mounted in the moment of the change, and take a profile of the page's thread. Drawing in software has other speeds, so go by counts and by what blocks, not by seconds alone.
2. **Cure it.** What can stay, stays. What has to be new is made ready beside the old picture, a little in each frame (`compileAsync`, `KHR_parallel_shader_compile`, a few meshes or materials at a time), and the old picture goes on being drawn until the new one is ready. Nobody may see a black, empty or half-made board. The page must answer a press within 100 ms all the time.
3. **Choose better at the beginning.** Auto could know sooner that Medium is too much: what it learnt the last time on this device, the size of the window, a short trial behind the first page. Never a guess that leaves a good computer on Low: it has to be able to go up as well, just as quietly.
4. The same for starting a game, and for a player who changes the level in the settings.
5. Write a test or a tool that counts what is made at a change and fails when it comes back.

Write in the report exactly what somebody with a real card should measure, and how, with the commands.
