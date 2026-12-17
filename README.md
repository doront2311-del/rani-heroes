# גיבורי הברק

Learning game for a 4-year-old on an Android tablet with a stylus: tracing Hebrew letters and numbers 1-10, finding letters, counting, with original superhero characters and a coin loop.

- Static PWA, no build step. Serve the folder and open `index.html`.
- Content lives in `js/content.js` (letters, stroke paths, order, economy, heroes).
- Narration: `audio/<key>.mp3` files listed in `audio/manifest.json` are played when present; otherwise the device's Hebrew text-to-speech is used.
- `?reset` in the URL clears saved progress.
