# 16. L'appel (the call)

**Idea.** The job hunt everybody lives now: dozens of CVs sent, no answer, and the family asking. Karim, the public writer of the
app, writes one CV per offer, faster and faster, until hundreds cover the screen. Then everything stops, and one phone rings.
**Angle.** Showcase of the app as it is now (offer, Karim, ATS score, PDF), told through hope. **Feeling.** Tired, then "wait, that was
easy", then "my turn".
**Honest.** The film shows a call for an interview, never a promise of a job. No "per day", no "guaranteed". Hundreds = one per offer.

**Look.** Two worlds. Before: night blue `#16203f`, the same grey CV on repeat, red pixel stamps. After: Karim's own medina at sunset
(`#f9c795`, `#e09a6b`, tarbouche red `#d02f3a`, suit blue `#2b3f78`, cream `#fff6e6`), drawn by the app's own code. CVs and screens are
real: the app's renderer, the app's screens, a real answer from its AI. Type: Dubai Bold. Person: Omar Berrada (from reel 1).

| s | picture | words |
| --- | --- | --- |
| 0-3.9 | wall of one same CV, stamped "SANS RÉPONSE" | 47 CV envoyés. / 0 réponse. |
| 3.9-6.6 | his mother writes, he types, then gives up | Ewa a weldi, jawbouk ? |
| 6.6-9 | his CV, "Recherche emploi" marked | Le même CV, pour tout le monde. |
| 9-12 | the app: offer pasted, button tapped | Colle l'offre. |
| 12-15.35 | Karim types | L'IA adapte ton CV. |
| 15.35-19.2 | the real score, stamped at 16.8 | Fait pour l'offre. |
| 19.2-21.6 | old CV becomes the new one, PDF button | Prêt à envoyer. |
| 21.6-27 | next offer, next CV, faster and faster | Une autre offre ? Un autre CV. / Offre n° 2... |
| 27-30.6 | pull out to hundreds | Des centaines d'offres. Un CV pour chacune. |
| 30.6-33.6 | silence, one phone rings | Un seul appel suffit. |
| 33.6-36.6 | he answers his mother | Jawbouni a mmi ! |
| 36.6-41 | Karim throws his tarbouche; logo | Le prochain CV, c'est le tien. / Lien en bio |

**Sound.** Night: only stamps and the phone. The music starts with the app, stops dead at 30.6, comes back on the answer.

Rebuild: `node tools/build.mjs`. New screens or CVs: `tools/screens.cjs`, `tools/cvs.mjs` (app running).
