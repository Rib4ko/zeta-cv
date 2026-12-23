# Reel 15: Niveau 1

**Idea.** Looking for a first job is a badly designed video game: "beginner wanted, 5 years of experience".
**Angle.** First job, for 20-year-olds. Honest ending: the CV gets you through level 1; the interview is yours. **Language** French, one Darija joke. **Length** about 24 s.
**Music** `chiptune` (14 s: play it twice, or cut it at the game over and start it again).

## Look: a 16-bit platform game set in Agadir

Real pixel art: one logical grid of 180 x 320 shown at 6x, nothing off the grid, no smoothing (`image-rendering: pixelated`), a fixed palette of at most 24 colours,
sprites with 3-tone shading and dark outlines, walk cycles of 4-6 frames, everything stepping in whole pixels. Draw sprites as arrays or paint them with a
script to PNG. Sunset over the bay: coral, peach, violet-blue sea, three parallax layers: the hill, palms and white buildings, the promenade with lamp posts and a
snail-soup cart. Your own design: no plumber, no mushrooms, no question-mark blocks, no green pipes, nothing that recalls a known game.

The hero is Adam (`cv/photo-adam.png`: messy dark hair, violet shirt), small backpack, holding a CV. HUD on top, in a pixel font you draw (accents included, É À ’ …):
`NIVEAU 1` and three hearts and a small CV with `x1`.
Everything to read is in that pixel font at a size of at least 44 px on screen. The app screen and the CV are the exceptions: real, crisp, inside a pixel window frame.

## Shots

1. **0-3.2** Frame 0: Adam in front of a tall gate, huge sign above: `DÉBUTANT ACCEPTÉ`. He is happy, he jumps. The sign then unrolls a second line, like small print, the
   letters ticking in: `(avec 5 ans d’expérience)`. He freezes in the air for a beat, then drops.
2. **3.2-8.6** He tries. Attempt one: he throws his CV at the gate, it comes back in his face, a heart goes. Attempt two: a ringing phone flies by, he chases it: speech box
   `On vous rappellera.` It flies away, a heart goes. Attempt three: next to the gate, a lift; a boy in sunglasses walks past, goes straight up, waving; tag over his
   head: `bak sa7bi`. (Everybody in Morocco knows this joke: "your dad is my friend".) Last heart goes.
3. **8.6-11.0** `GAME OVER`. Then `CONTINUER ?` with a countdown 3, 2, 1: he hits the button on 1.
4. **11.0-15.6** The bench on the promenade: he sits, takes out his phone. Pixel window opens: the real screen `app/adam-job.png`: the offer `Développeur web junior`, the row
   `L’adapter à cette offre`, the blue button; pixel hand presses. The real CV `cv/niveau.png` comes out in a window, full width, for 1.4 s. Item text: `CV ADAPTÉ`. The CV in the HUD
   turns to colour.
5. **15.6-19.4** Second try. In front of the gate, five platforms slide in: long, short, short, short, long, exactly like the five bars of the logo. He jumps them, one coin sound each,
   and goes over the gate. `NIVEAU 1 TERMINÉ`. The door behind it: `NIVEAU 2 : L’ENTRETIEN`. He turns to us; text box: `Là, c’est à toi.`
6. **19.4-24.5** The camera pulls the five platforms to the front: they were the Z. "eta CV" joins them (the logo at its true shape, crisp, one flat colour, not
   pixelated). A game button `CRÉER MON CV` that blinks by hard on/off twice then stays, and `Lien en bio`.

**Sounds** jump-8bit, bump-8bit, coin-8bit (raise the pitch at each platform), text-8bit while letters tick in, gameover-8bit, powerup-8bit, blip-8bit on the countdown.

**The app screen.** Two real captures of the same step: `app/adam-job.png` (top: the offer) and `app/adam-job-2.png` (the same page scrolled 327 CSS px: the row
`L’adapter à cette offre · Conseillé` whole, at CSS px x32 y426 w294 h23, multiply by 3, and the blue button under it). Show the offer first, then scroll to the
second one, tap the row, then the button. The bottom bar (from about CSS y 765) is the same in both and must not move while the page scrolls.
