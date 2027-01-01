# The guard reads more

Base: `origin/life/ready`. Branch: `claude/guard-more`. Change only `frontend/tools/world/`, `.githooks/`, `.github/workflows/guard.yml`, `scripts/` and their tests and words. Another job works on the rest.

1. **Pictures** (`frontend/tools/world/pictures.mjs`)
   - GIF: walk its blocks (colour tables, extensions, pictures with their sub-blocks) as PNG and JPEG are walked. Today `21 FE` anywhere in the drawn part is refused by chance. A true comment, a plain text block, or anything after the trailer is refused; so is an application block other than the one for looping (NETSCAPE2.0, ANIMEXTS1.0).
   - PNG and JPEG: a list of the chunks and parts that are allowed, and all others refused, instead of a list of the bad ones. Every picture that we track has to pass; if one does not, look at what it carries before you allow it.
   - Refuse ICO, JPEG XL, TIFF, PDF and any video or audio container that can carry a place (MP4, MOV, WebM and the like) unless the file is approved by name, as the guard approves other things. Know them by how they begin and not by their names. Sounds that the game has are tracked already: they have to pass if they carry nothing besides the sound, or be approved by name with a reason.
   - Read `data:image/...;base64,` in text files, SVG above all, as the picture that it is.
2. **Tags** (`guard.mjs`, `tagsOf`, `guard.yml`, the hook)
   - A tag that is pushed is always read, its name and its words, annotated or lightweight, even where its commit is on `main` already and the range is empty. Both in the hook, which is told the names of what is pushed, and on GitHub, where a push of a tag has to start the guard.
   - The name of a pushed branch is read in the same way.
3. **The private list** (`bake/list.mjs`; what it reads is never repeated in a message, only the number of the line)
   - `Allowed:` in any case is the same as `allowed:`.
   - An allowed id that belongs to no dream is told of, by the number of its line.
4. **`scripts/import_places.py`**: it reads names with positions behind them now (`names_in`). Check it with a list that you make up, in Python, and add a small test if the project has a place for one.

Write a test for each point first, and see it fail. Run all tests in `frontend/tools`, types, and the guard over the whole tree and with `--since origin/main` (the branch's own history may be refused with `--onto-main`, which is right). Then `gh workflow run check.yml --ref claude/guard-more` if you can, or say that you could not.

Use made-up names and positions only, in tests, commits and the report. Report in `design/reports/guard-more.md`, pushed only once it is final.
