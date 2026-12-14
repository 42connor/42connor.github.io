# 42connor.github.io

Connor Hood's site. The whole page is one painting (Van Gogh's *Almond Blossom* first) with
his work floating on it in windows, the way Monet Shot frames a take. A Monet Shot cursor
clicks the name and zooms; the first window rises from below; the painting crossfades
section by section.

- `index.html`, `style.css`, `main.js`: the page. `hero.css`, `hero.js`: the opening cursor take.
- `sound.js`: the music ("Jaago" by Lifafa, `media/music.m4a`, from the drop, played once) and
  the start: if the browser allows sound, music and site begin together; if not, one quiet Enter
  over the opening starts both. Also the dock button and the StyleFeatures film that ducks it.
- `route.js`: the ink line from Adelaide (production floor, Scouts) across the Pacific to San
  Francisco and behind every window.
- `pieces/`: six StyleFeatures pieces running live in the Work section (credits in each folder);
  Common Ground's window is the live site.
- `autoscroll.js`: the page reads itself, paced to land on the footer ~7 s before the song ends; any touch hands it back.
- `cv.html` (with `site.css`, `nav.js`): the CV.
- `v/` (not committed): the six design variants and six openings this came from.


<!-- earlier notes -->
# 42connor.github.io

Personal site and CV for Connor Hood. Static, no build step: `index.html`,
`site.css`, `site.js`, plus `cv.html` for the full printable CV.
Serve it over http (the hands procession loads `ornaments/hands.json`):

```sh
python3 -m http.server 4820
```

**Live:** https://42connor.github.io

## The idea

A motion study. Muybridge's *Horse in Motion* (1878, Palo Alto) opens the page:
its twelve shutters fire in order, then scrolling sets the whole card galloping.
Everything historical is printed in one ink, the green of Connor's swallows
engraving; colour arrives only on his own photos and film, which develop from
ink to full colour as they reach the middle of the screen.

| Path | What it is |
| --- | --- |
| `media/` | Connor's own photos and clips, cut and encoded for the web (H.264, muted, posters). iPhone HDR clips were tone-mapped to SDR with `avconvert` first. |
| `ornaments/walk.webp` | The 12 Muybridge frames as one sprite, in green ink. |
| `ornaments/plate-horse*.webp` | The whole 1878 card, untouched. |
| `ornaments/hands/` | Sculpted hands from The Met Open Access (CC0), printed in ink. |
| `ornaments/credits*.json` | Sources and licences (kept off the page). |
| `og-card.jpg` | Share card (a render of the opening). |

## Sound and motion

- **The bar** (`nav.js`) stays at the top the whole way down: dark over the films and paintings,
  light on paper, the current section underlined, a hairline for how far you've come. On phones,
  Menu opens a full page of links. The CV page has the same bar and footer.
- **Music** (`media/music.m4a`, the song is "Jaago" by Lifafa; not Connor's) loops quietly behind the page. Browsers only allow sound
  after a tap or key, so it starts on the visitor's first one; the Music button in the
  corner switches it, and an "off" is remembered. Fades run through Web Audio, because
  iPhones ignore a media element's volume.
- **The templates film** plays silently as a picture. *Watch with sound* fades the music
  out and plays the film from the start with its own sound; stopping it, letting it end,
  or scrolling away fades the music back in.
- **Autoscroll** (`autoscroll.js`, from socialacolyte.github.io) reads the page by itself
  after the opening, slower through the scroll scenes, and hands control back the moment
  the visitor scrolls. *Auto* in the corner turns it off.
- **Homer's Sloop, Nassau** is painted as you scroll by the StyleFeatures `wet-on-wet`
  piece, copied whole into `c/wet-on-wet/`.

Respects `prefers-reduced-motion` (finished states, nothing pinned) and prints
`cv.html` as a clean PDF.

## Added November 2026
- **Gilded Almond Blossom** (`gild.js`): the first painting is drawn in WebGL. Van Gogh's dark branch outlines and the wood are laid in gold leaf, which runs out along the branches from the trunk when the page opens (path length along the wood, baked at load). The leaf is cut into tiny facets that flash under a candle: the pointer, or on phones a slow wander that follows the scroll. The paint is relit as relief and the petals glow near the light. Debug: `?gild=1` (masks), `?gild=2` (path length), `?gilded`, `?run=0.5`, `?lx=.3&ly=.4` (fix the candle), `?bare`.
- **Engraved steel plates** (`plate.js`): any `.paint` layer with `data-engraving` becomes a plate of brushed steel (a real photograph, Gordeonbleu, Commons, public domain; grain levelled, its light taken out) with a real line drawing cut into it, lit by the pointer: a soft streak across the grain, the walls of the cuts glinting. Cut maps live in `ornaments/plate/`, stored 1024x2048 or 4096x2048 so they mip (red = cut, green = where gold is laid in). Attributes: `data-aspect`, `data-gold`, `data-x`/`data-h` or `data-cover`/`data-y`. Three plates: **Hackathons**, Schongauer's *Angel Gabriel* (Met, CC0), steel only; **Systems**, the 1899 Sanborn map of San Francisco, vol. 1 sheet 61 (Library of Congress): the Tenderloin with Market Street on the diagonal, every building etched, the brick ones in gold; **the end**, Leonardo's *Vitruvian Man* (photo Luc Viatour, public domain) in thin gold lines. Lesson: densely hatched engravings (Melencolia I, banknotes) break into blotches at screen size; sparse line work holds. `?plate=N` shows layer N from the start; `?lx=.6&ly=.35` holds the light. Retired attempts in `v/retired/`.
- **Hackathons**: two win blocks, 8090 (second place: Chamath photo, the pitch, the live Common Ground site) and Impossibl (won: the demo, the night with Fabio), each piled onto a big machined-metal mark, "2nd" and "Won".
- **Bridging lines** (class `bridge` / `lead-bridge`): one short line between his sentences and before section leads, a little quieter than what they lead to.
- **Autoscroll** paces itself to 1.25x the song's length (`STRETCH`), so it reads a quarter slower and reaches the footer shortly after the song ends.
- **Gold swallows** (`swallows.js`, `media/swallows-sheet.png`): the engraved trio from `swallows.mp4`, cut to a 63-frame grey mask, flown live in WebGL. Champagne gold with an ink keyline, lit by the same candle, frame-blended wingbeat (faster climbing or startled), a shadow on the painting, banking and turning round. One smaller trio makes a single visit over the blossom at the opening (two loops, then away until you come back up) and ride the route's pen across the Pacific (`.swallows` is now only the anchor). Pointer pushes them aside; a click startles them. `?birds=.4,.3` pins them for screenshots.
- **The start:** browsers only play sound after a click, tap or key (a scroll doesn't count), so when sound is blocked the page holds at the opening with Enter until that first click (`sound.js`, `html.gated`). A scroll attempt nudges Enter.
- **Swallows:** `media/swallows.webp`, white birds with their own transparency, made from `swallows.mp4` (no blend mode or filter, so no box on phones and no flicker while scrolling).
- **Autoscroll** follows the browser's own small scroll corrections and eases its speed, instead of fighting them.
- Photos from Connor's laptop (exported without location data): RYLA camp 2023, the lab coat on the production floor, Delhi, friends in Vietnam and Oakland, Frontier Tower.
- **Clip sound** (`sound.js`, `video[data-sound]`): studio-rig, studio-ceiling, hand-model and demo-room carry their original sound again (from the iPhone originals in Downloads/website content, matched to the frame). Each plays once as it reaches the middle of the screen, from the start; the music dips under it and comes back; clips that arrive together take turns. Never over the StyleFeatures film, and not if the visitor switched the music off. avatar's original is silent; studio-team's original isn't on this Mac. The silent versions are in `v/silent-clips/`.
- **The end** (`footer#end`, `end.js`): one plate for the whole bottom: the colophon lists, then his name at the foot of the Vitruvian Man, the email the Monet Shot cursor clicks (it takes a gold underline), the credits. The swallows come home when it arrives; the route's line comes to rest above his name.
- **Systems** now lists what each server does in plain lines (Don't Die, QuickBooks, the NFBA pilot) and names the others.

## November 26 2026: one agent per section
Each section was critiqued and rebuilt by its own agent (Work left alone). Each section's styles and
scripts now live in `sections/<name>.css` / `sections/<name>.js`; the full pre-agent site is in
`v/snapshots/pre-agents/` (gitignored) for rollback, and the shared brief is `v/AGENT-BRIEF.md`.
- **Opening** (`gild.js`, `hero.js`, `says.js`, `sections/opening.*`): the gold is a single hairline down the
  spine of each of Van Gogh's contour strokes, shaded as fine gold wire, with sparse leaf flakes that catch
  only near the pointer; it runs from the trunk on the first click, with the music. The name stays up and the
  photo comes to rest under it. The Monet Shot cursor clicks "Connor" once, and in the read-along presses each
  sticker onto the painting as the reading reaches it.
- **Adelaide** (`sections/adelaide.*`, painting layer 7): Whistler, *Symphony in Grey and Green: The Ocean*
  (Frick, public domain). The stops run as one bow; the route puts out to sea and crosses the width to SF.
- **Studio** (`sections/studio.css`, layer 1): Georges Demenÿ, *Fencer*, 1906 (The Met, CC0). The three room
  clips are one wide window; body and hand follow as a pair.
- **Hackathons** (`sections/hackathons.*`): Gabriel moved right (`data-x=".72"`), the work in one column
  beside him; photos sit on the plate as prints with shadows cast from the plate's light.
- **Systems** (`ornaments/plate/systems-riva-lines.webp`, build scripts in `v/tools/systems-plate/`): the
  RIVA 128ZX as one-pixel straight cuts, its memory arrays' real bit columns in gold. QuickBooks leads.
- **More** (`sections/more.*`): Spaceflight News large, webpaper live; dusk falls over the Turner (its own
  moon kept), and his last line holds mid-screen into the End.
- **The End** (`sections/end.*`, layer 6 is plain black): the colophon rolls as film end credits with the
  route line as its spine; then one window of footage (placeholder `media/studio-ceiling.mp4`, swap the one
  `<video class="end-film">` line for Connor's own) which the Monet Shot cursor clicks open full screen as
  the song ends; it plays once with its sound and freezes on its last frame. `earth.js` is retired.
- Shared-file edits made by agents: `main.js` (credits; the opening window starts below the screen),
  `route.js` (8090 ring position, Adelaide gap fix, `[data-route]` points), `sound.js` (`window.siteVoice`).
  Old rules for `.w-block`, `.sys-qb`, `.pair-sys`, `.foot`, `.end` in `style.css` are now unused.
