# DESIGN.md: Ivolga, built to your screen

Version 3. Supersedes `../DESIGN.md` (version 1, "The Curated Atelier"). Shares no layout or
visual language with version 2 (the drawing set).

## Brief

- **Subject:** Ivolga (Іволга), a custom furniture workshop in Odessa, founded in 2003 by Igor Vasylkov.
- **Audience:** home owners, restaurateurs, developers, interior designers. One visit, one decision: write or not.
- **Job:** see the work, understand what the workshop does, get in touch. In that order, with few words.
- **Owner's note:** light, beautiful, balanced, professional; as little text as possible.
- **Assets:** 135 real photos in 8 categories, the founder's portrait, the oriole logo, UA/EN copy.

## Concepts considered

| | Idea | Anchor | Signature | O / F / Fe / P |
|---|---|---|---|---|
| A. Name | The oriole sings from the tree: the page is scored like birdsong | the name Іволга | wood grain drawn as a sound wave | 4 / 3 / 3 / 3 |
| **B. Material** | **The site is a cabinet built to the exact size of your screen. Open its doors to see the work.** | **the workshop makes furniture to fit one room; this one fits one screen** | **a real-time 3D cabinet that measures the browser window, opens, and lets you step inside** | **5 / 5 / 4 / 2** |
| C. Process | One plank travels down the page and becomes a table | work from raw wood to finish | the plank is cut as you scroll | 4 / 4 / 2 / 3 |

## Concept card

```
Idea:        Ivolga's site is a cabinet built to fit your screen; every door has work behind it.
Metaphor:    built-in furniture: carcass, fronts, hinges, veneer that runs on from door to door.
Signature:   the hero cabinet (src/cabinet/hero-scene.ts). It is laid out from the live window,
             its fronts are framed oak with a raised panel and a dark glaze in the profile, its doors open on
             arrival to show the work, and scrolling walks you through the kitchen's niche into the kitchen.
Emotion:     "someone made this for me, and it fits."
Motion verb: swing open, soft-close. Quick to start, slow over the last few degrees.
Screenshot:  the cabinet filling the window, seven compartments open and lit, the study's door ajar to show its front.
             On a phone all eight stand open: there is no pointer to open the last one.
```

## Palette

| Role | Hex | Source |
|---|---|---|
| plaster (ground) | `#F2F3F0` | the white walls in the workshop's photos, by daylight; slightly green, not cream |
| ink | `#1A1C19` | the black oven columns and handles |
| muted | `#585D56` | 6.2:1 on plaster |
| green | `#1D4A3D` | the glazed tile behind the vanity (Bathroom_and_Sauna/DSC_5389), the lacquered kitchen |
| oriole | `#FFD000` | the bird in the logo: "open now", focus on dark, text selection. Never text on plaster |
| wood | textures | `public/wood/oak.webp` drawn by `scripts/oak.mjs`; `public/wood/dark.webp` from DSC_5339, rectified and light-corrected from the original; `public/wood/oak-sheet.webp` (the process wardrobe) from Poly Haven's "Oak Veneer 01", CC0, by `scripts/oak-sheet.mjs` |

Colour comes from the furniture. The interface itself is plaster, ink and one green.

## Type

One family, two cuts: **Commissioner** (Google, OFL, full Ukrainian Cyrillic). Its `FLAR` and `VOLM`
axes turn a plain sans into one with chisel-cut stroke ends. Display uses the flared cut at 350,
tracking -0.03em; text and UI use the plain cut at 400 to 500. Commissioner sits next to the logo's
serif without copying it.

## Rules

- 12 columns, gutter `clamp(16px, 1.6vw, 28px)`, page margin `clamp(20px, 3.4vw, 64px)`.
- Radius 2px: a softened edge, like a sanded front. No pills, no cards, no shadows as decoration.
- No eyebrows, no section numbers, no dashes in copy. A heading, then the thing itself.
- Photos are never tinted. Captions name the piece in two to five words.

## Motion

- Fronts: open 0.95 s `power3.inOut`, close with `softClose` (src/cabinet/ease.ts).
- The hero cabinet is made all the way round: fronts have framed backs, sit on cup hinges with arms that follow the door,
  flaps hang on two telescopic stays and stop level, handles stand on posts, edges are veneered, insides are pale wood.
  Nothing in it may pass through anything else, and an open door may not cover the finish samples.
- With a mouse every front of it can be pulled open or shut. It follows the hand and stays exactly where it is left,
  doors and flaps alike; pointing at it moves it no more. Its label is printed on the front and turns with it, and moves
  onto the free part of the photo once the front is half out of the way. A click on an open front shuts it, a click on a shut one steps inside, as before.
  The view stands still while the pointer is on a front.
- Opening doors belong to the hero cabinet. Selected works are plain photos: nothing covers them while you scroll, and on
  hover the photo comes forward a little. Three of them have a close-up of the same piece laid over a corner; it slides
  out once, as a drawer does, and stays out.
- Gallery: plain photos, nothing in the way. "More" is a closed front in the last place; it opens the next lot (18 in the
  gallery, 9 in most sections) and says how many are shown.
- Process: scrolling only picks the step. The step plays to its end by itself in about a second, so the drawing is never
  left half done. Measuring is a survey on site (laser level, +1,000 mark, every size taken more than once); drawing is
  a sheet with three aligned views, blackened cuts and a title block the client signs. Figures come from
  `src/cabinet/wardrobe.ts`, the same numbers the 3D piece is built from; `src/cabinet/drafting.ts` inks them.
  The alcove is only there for the survey. Once made, the piece stands free by a wall, turned to show its side, its depth and
  its shadow: inside the alcove it reads as a flat picture.
  What was measured stays: the socket on the wall comes back on the drawing and behind its opening in the back panel. Fronts
  end on one line, the joints between them are dark, and nothing raw shows once the piece is hung. Its veneer is
  a scan of one real sheet, laid over the whole front once: the leaves come from the same log, so neighbours are alike, and no
  two are the same. The ends are cut from the middle of the sheet, which the open shelves leave over.
- Phone: as the first compartment moves up the screen its photo leans in, 1.7 times at most, on the oven cabinet at its
  left. A portrait window wide enough for the big cabinet walks to the same spot.
- Buttons are flap fronts: the face tips up and the next face is behind it.
- Step inside: a clicked door or section photo grows to the full window and becomes the next page's lead photo.
  A page without a lead photo opens from behind a pair of white doors.
- Idle: the eye drifts a few pixels, so the cabinet keeps its depth. Doors do not move on their own.
- Reduced motion or no WebGL: the same cabinet as a flat grid of photos, all content visible, no scrub, no
  finish samples (there are no fronts to refinish). A phone held sideways gets the process as plain text.

## Sections

```
HERO  wall + cabinet, 200svh sticky      KITCHEN  full-bleed photo you walked into
h1, one line, two actions    | tall run  WORKS    photos hung at uneven heights, 8 pieces
low run with a stone worktop | 5 fronts  PROCESS  sticky: a wardrobe is surveyed, drawn up, made, hung
                                         WORKSHOP portrait, one sentence, four facts
                                         QUESTIONS five, the first one open
                                         REQUEST  green room: pick a piece, the first line
                                                  writes itself, add a note, send it to Telegram or by mail
```

`/portfolio` lists every photo by section; `/portfolio/<section>` is one section: photos first, then what we
make, three projects, wood, price, time and questions. Both lead to the same
request form with the section already chosen. In the photo viewer "I want one like this" takes the photo to
the form, and its link goes into the message. The 404 is an empty compartment.

## Decisions and assumptions

- The photographed finish is named by tone ("темне дерево"), not by species: the photo does not say which
  veneer it is. The oak is drawn, so it can be called oak.
- `src/lib/sectionText.ts` holds the section pages' texts. Only known facts and what the photos show go in:
  prices, lead times and species that Igor has not confirmed stay out.
- Exact duplicate photos are shown once. Nothing was deleted; the strongest photos come first and the
  rest open with one button.
- On large screens the header always stays, and past the first screen its contact link becomes a button; on phones a call and
  Telegram bar does that job until the form's own button is in view.
- The message opens in Telegram as a draft. Nothing is sent or stored by the site.
