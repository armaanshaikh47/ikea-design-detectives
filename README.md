# IKEA Design Detectives · 宜家设计侦探

A bilingual (English / Simplified Chinese) phone journal for a GCSE Design and Technology trip to IKEA.

Pupils complete four missions on their own phone:

1. Photo hunt: one photo for each design element (line, form, colour, texture, proportion, pattern)
2. Measure and fit: a product measurement compared with a body measurement
3. How it's made: joints, fittings and flat-pack parts, labelled in English and Chinese
4. 30-second review: ACCESS FM prompts for the product they will redesign

They then export one print-friendly PDF and hand it in on Teams.

## Privacy

- Answers and photos stay on the pupil's phone (browser storage). Nothing is uploaded.
- The site has no server, no sign-in, no tracking and no external scripts or fonts.

## How it works

- Plain HTML, CSS and JavaScript. No build step.
- `pdf.js` draws each A4 page on a canvas and saves it as a small PDF, so Chinese text uses the phone's own fonts.
- Hosted with GitHub Pages from the `main` branch.
