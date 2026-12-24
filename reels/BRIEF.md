# Zeta CV reels: rules for all of them

Zeta CV is a web app for Moroccan job seekers: paste a job offer, your CV is adapted to it, pick a
layout, download a PDF. You can also start from zero. The reels make someone think "ah, that's me"
and open the app. They show the idea, never a feature tour.

The owner's verdict on the last film was "it looks like AI generated it". These must look like a
Moroccan art director made them. Each reel is one world with its own medium, palette and joke.

## Format

- 1080 x 1920, 30 fps, one HyperFrames project per reel. One `index.html` with several scenes is fine.
- Frame 0 is the thumbnail: the world is already there, full, with the first line readable. Never empty,
  never a logo, never a fade from black.
- Everything that must be read or recognised sits in x 64-960, y 180-1400. Below 1400 is the app's own
  caption area and the right 120 px is its button rail: only scenery goes there. Scenery still fills the
  whole frame; no empty bands.
- Fifteen Zeta CV reels exist already (taxi, chat, hanout, couscous, photocopier, old PC, recruiter's face, lie detector, paper
  doll, red pen, table football, diary, plain app, instruction sheet, photo booth). Yours must not look like any of them.
- Text to read: at least 44 px. Main lines 84-170 px. A line holds 0.5 s + 0.3 s a word at least, and
  is dead still while it is read.
- The hero object of a shot fills at least 60% of the frame width.

## Copy is locked

Use the lines in your SPEC.md exactly, character for character. Do not add, translate or "improve" any
line. Darija is easy to get wrong. If something will not fit, change the size or the line break.

- Arabic script: `dir="rtl" lang="ar"`, never letter-spacing, never split into letters (it breaks the
  joins). Animate whole words or a clip-path wipe from right to left.
- French uses ’ and a no-break space before ? ! :

## Sound

- Voice: a Moroccan Darija voice, added after the render with the `darija-reel` skill (the owner asked for it on 2026-12-24). The
  picture must still work with the sound off. No whoosh, swoosh, riser, sparkle, glitch or cinematic impact. The owner asked
  for the swooshes to be removed.
- Music from the kit plus a few real sounds, each caused by something visible, its peak one frame after
  the picture. Rotate or re-pitch (`data-playback-rate`) a repeated sound.
- Music about 0.5-0.6 volume (the voice script lowers it under the lines), sounds 0.5-0.9. Fade the music out over the last 0.6 s.

## Banned

Glow, neon, lens flare, floating particles, mesh or purple gradients, glass cards, dark void, a soft blue
blob behind things. Numbered steps 1-2-3. Three cards in a row. Blur-in or fade-and-slide-up as the
default entrance. Titles that drift, breathe or scale after landing. Everything centred at one size.
Click rings. Emoji used as icons. Zellige, camels, lanterns, fezzes or flags as decoration.
The words IA, AI, ATS, score, garanti, gratuit, révolutionnaire. No claim beyond the locked copy.

## Craft

- Draw scenery as SVG with real observation: overlaps, uneven repeats, wear, things cropped by the frame.
  At least three depth planes. Give objects the two or three details that make them that object.
- One light direction. Flat hard shadows in a darker tone of the ground, no soft drop shadow on everything.
- Hands and people: simple, confident shapes. If a hand looks wrong, crop it or leave it out.
- Vary the motion: mechanical things move linear and stop hard, paper flutters and settles, people
  overshoot. Movement has weight and a cause. Exits are faster than entrances.
- Cuts are caused by something on screen. Hard cuts are welcome.
- Product: only the real screens and real CVs in the kit, never a redrawn or invented screen. The whole
  phone screen is unreadable at reel size, so crop and push in to the part that matters.

## HyperFrames contract

- One paused GSAP timeline: `window.__timelines["main"] = tl`, registered after the tweens. Root:
  `data-composition-id="main" data-start="0" data-duration=".." data-width="1080" data-height="1920"`.
- Timed elements: `class="clip"`, unique `id`, `data-start`, `data-duration`. Never tween display,
  visibility or autoAlpha on a `.clip`; animate a child.
- No Date.now, Math.random (write a small seeded function if you need scatter), timers, or `repeat: -1`.
- No CSS transform on an element GSAP transforms; put the static transform on a wrapper.
- Every `<audio>` has a unique id, `data-start`, `data-duration`, `data-volume`, `data-track-index`.
- Set the start state explicitly (`fromTo` or `gsap.set`): the renderer seeks to any frame in any order.
- `../../video/index.html` is a working example of the format. Do not copy its look.
- Every visible change is a function of timeline time. A canvas is allowed when it is redrawn from the timeline's own time in
  `onUpdate` and once at load, so any frame can be rendered alone.

## The logo (new, the owner asked for it in every reel)

`../_shared/logo/zeta-cv-logo.svg` (ink), `zeta-cv-logo-white.svg`, `zeta-cv-icon.svg` (white Z on a dark rounded square). The Z is
drawn as five lines of text on a CV: long, short, short, short, long. Everywhere the SPEC says `Zeta CV` as the brand (end
card, sign, board, screen title) use this logo as an inline SVG, never the name set in type. Inside a sentence somebody says or
types, it stays plain text.

- The path starts with the five bars of the Z, then the letters "eta CV". Split it so the five bars can move on their own, and let
  them arrive as something from your film. Bars first, then the rest of the word.
- One flat colour that suits the ground. Never distort it, outline it, change its proportions, or redraw the letters. Texture from
  your medium (paint, toner, paper) is fine. At least 700 px wide on the end card.
- The app screens in `app/` were recaptured with the logo in the header, same names, same size, same positions. Copy them again.

## Kit: `../_shared/` (copy what you use into your own `assets/`)

- `cv/*.png`: real CV pages from the app's renderer, 1588 x 2246. `cv/boxes.json`: for each CV, every
  text run as [text, x, y, w, h] on a 794 x 1123 page, for exact highlights and landings.
- `cv/photo-*.png`: the characters, 800 x 800.
- `app/<who>-<step>.png`: the real app in French on a phone, 1170 x 2532 (3x of 390 x 844). Steps: start,
  details, job-empty, job, design, done; your SPEC names the ones to use. In CSS px (multiply by 3): offer box x16 y303 w358 h196;
  blue button "Améliorer mon CV" x123 y781 w251 h51; on done, "Télécharger le PDF" x16 y781 w358 h51.
- `fonts/`: Inter, Tajawal, DUBAI-BOLD.TTF (strong Arabic poster face), aldhabi.ttf (Arabic pen
  handwriting, set it large with a thin -webkit-text-stroke), segoescb.ttf (Latin handwriting), Inkfree.ttf.
- `bgm/`: chaabi-darbuka (125 BPM), oud-warm, pizzicato-comic (104 BPM, 18 s), northafrican-hiphop
  (100 BPM), office-quirky (128 BPM), lofi (80 BPM).
- `sfx/`: named for what they are. Get durations with ffprobe.

## Working rules

- Work only inside your own reel folder. Never edit `_shared/`, another reel, the app, or `video*/`.
  Do not commit, push, publish or post anything. Do not download anything.
- The computer is short on memory. Run every HyperFrames command through the queue, from your folder:
  `bash ../_shared/hf.sh check --json`, `bash ../_shared/hf.sh snapshot --at 0,1.5,3`. Never start a preview
  server and never render: the lead renders.
- Loop: build, `check`, snapshot 10-14 frames across the reel, open the images and look, fix, repeat.
  Look at frame 0, every line at its landing, every transition mid-move, and the last frame.
- Judge as a Moroccan aged 23 scrolling at night: would I stop, do I get it with the sound off, does
  anything look machine-made? Fix the weakest shot before you finish.
- Finish with 0 errors in `check` and a report under 200 words: what each scene shows with its times,
  what you are least happy with, and anything in the SPEC you changed and why.

## Lessons from the first five (the owner liked the drawn, story-led ones)

- Nothing readable may be cut by the frame edge: check dates on a CV, the first letter of an Arabic word, the ends of signs.
- Arabic letters have long tails in `aldhabi`: leave at least 8% of free room around the words inside a sign.
- When you zoom on a CV, show its full width or crop it on purpose at a column, never through a word.
- `Lien en bio` and the logo stay up together for at least 2.2 s, and nothing moves over them.
- Isolated sounds peak near full level when the music is quiet: keep taps and clicks at 0.3-0.5, music at 0.5-0.7.
- Words that mean something else in another language get misread (YOU YOU YOU): look at each frame as a stranger.
- Draw things large. The usual weak spot is small objects floating in empty ground.
