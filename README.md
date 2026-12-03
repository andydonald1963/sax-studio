# Sax Studio (test build)

A test publish of Sax Studio on GitHub Pages, for trying the app in a browser without running a local server.

Open the site in Chrome or another modern browser. The bar at the top switches between:

- **Practice**: scales and patterns, chords, progressions, tuner, keyboard, long tones, and the scale play list
- **Transcribe**: Transcribe Studio
- **Log**: an automatic practice log, grouped by day, with weekly totals, notes and CSV/JSON export

Because this is served over HTTPS, the microphone (tuner and recording) should work in the browser, subject to the usual permission prompt.

Your original audio is never changed. Practice and log data stay in this browser (`localStorage`).

This is a test build, not a finished release. Folders `practice/` and `transcribe/` include licences and credits for the libraries and samples used.
