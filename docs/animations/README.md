# The pictures of the README

Every note shown in `bach`, `chopin`, `delay` and `expect` comes from the model; `hero` is a drawing of the idea, `comparison`, `comparison-table` and `comparison-chords` are drawn from the figures of [comparison.json](../comparison.json), `kinds` from those of [results-by-kind.json](../results-by-kind.json), and `highlights` repeats figures given lower in the page. After a change of model, make them again from the root of the repository:

```sh
node docs/animations/listen.mjs   # the model listens and writes heard.json; prints what it found and missed
node docs/animations/build.mjs    # draws docs/images/*.svg, for light and dark pages, moving and still
node docs/animations/film.mjs bach     # films docs/images/bach.mp4, with the sound (ffmpeg, Chrome, playwright-core)
node docs/animations/film.mjs chopin   # the same for Chopin
```

Then compare the sentences of the two README files with what `listen.mjs` prints.

- `bach.wav`: bars 1 to 4 of the Prelude in C major BWV 846 by J. S. Bach, played by Kimiko Ishizaka, [Open Well-Tempered Clavier](https://commons.wikimedia.org/wiki/File:Kimiko_Ishizaka_-_Bach_-_Well-Tempered_Clavier,_Book_1_-_01_Prelude_No._1_in_C_major,_BWV_846.ogg), CC0 1.0. Made with `ffmpeg -ss 1 -t 17.5 -i <the file> -ac 1 -ar 24000 bach.wav`, nothing else.
- `chopin.wav`: upbeat and bars 1 to 4 of the Prelude in E minor op. 28 no. 4 by F. Chopin, played by Jeannette Fang for Musopen, [The Complete Works of Frédéric Chopin](https://archive.org/details/musopen-chopin-complete-works-flac), CC0 1.0. Made with `ffmpeg -t 17.65 -i <the file> -map 0:a -ac 1 -ar 24000 chopin.wav`, nothing else.
- `pieces.mjs`: both scores, typed from the music. `listen.mjs` lays what it heard along them. A missed note is drawn hollow, at the time of the notes heard with it.
- The chords of `expect` are `test/sounds/chords.wav`, made from single recorded notes. The score given to the model is in `listen.mjs`.
- `glyphs.json`: outlines of the fonts Jost and GFS Didot (SIL Open Font License), made by `glyphs.py`.
