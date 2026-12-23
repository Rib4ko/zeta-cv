# Ten reels for Zeta CV (1080 x 1920, 30 fps, French)

Goal: a job seeker recognises their own life, laughs or nods, and remembers one true thing about a CV.
Every film is one idea in one medium. The medium decides the type, the colours, how things move and what you hear.

## Banned in all ten
Dark empty backgrounds, glow, particles, light beams, confetti, gradients behind text, glass cards; words that fade and
slide up; titles that keep growing; whooshes, risers and booms; a computer voice; "boostez", "révolutionnaire",
"en quelques secondes"; an interview guarantee, an ATS score, a made-up number of users.

## Always
- Frame 0 already shows the joke or the problem. It is also the cover.
- Things move like the medium: drawings and cut paper on 12 frames a second, a computer in hard jumps, a pen at hand speed.
- A line that has landed is still. Reading time: 0.5 s + 0.3 s a word.
- Key words between y 168 and y 1400: Instagram and TikTok cover the rest.
- No narrator. Sounds have a visible cause. The music stops when the joke lands.
- The name appears once, at the end, made of the film's own material.

| # | Film | Idea | Medium | Music |
|---|------|------|--------|-------|
| 01 | cv-final | 41 files called CV_final | an old office PC | lift music |
| 02 | les-yeux | a recruiter reads "motivé, dynamique" and falls asleep | flat poster shapes, mustard | sleepy tuba |
| 03 | detecteur | the AI takes a lie-detector test | graph paper, ink needle, typewriter | spy bass |
| 04 | la-tenue | nobody wears one outfit everywhere | paper doll with tabs | French 60s pop |
| 05 | stylo-rouge | a teacher corrects the usual CV sentence | typed page, red pen | bare piano |
| 06 | le-match | a CV application as a football commentary | table football seen from above | batucada |
| 07 | journal | a CV keeps a diary | school notebook, blue ballpoint | acoustic guitar |
| 08 | sans-effets | the real app, nothing else | real screens at phone size | funk bass |
| 09 | mode-emploi | how to assemble a CV, no words | printed instruction sheet | marimba |
| 10 | photomaton | four tries at a CV photo, then: it is optional | photo booth strip | surf guitar |

True facts used: a CV adapted to a pasted offer, a copy per offer, PDF download, optional photo, seven layouts, lines the AI
added are listed under "À vérifier avant l'envoi", improving can take up to a minute.

## To rebuild

`node build.mjs 01`, then `npx hyperframes check` and `npx hyperframes render -o ../renders/01-cv-final.mp4` in the film folder, then `node finish.mjs 01`. The logo comes from `brand/zeta-cv-logo.svg`: write `{{logo:HEIGHT}}` in a film.
