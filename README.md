# Keyboard Piano

A local HTML piano keyboard that you can play with your computer keyboard or mouse. The reason of creating this simple piano keyboard is I couldn't find any online virtual piano which puts C note of the 2 neighbouring octaves as `Q` and `Z` while notes span to the rightmost of the keyboard to `]` and `/`. This is fully AI generated.

## Features

- Fully offline: open `index.html` directly in a browser
- Exact 88-note local piano sample bank in `assets/audio/piano88`
- Merged visual keyboard layout with overlapping notes showing both trigger keys
- Octave transpose controls in the UI and on the keyboard with Numpad `+` and `-`
- Sustain with `Space`
- Click/tap support
- Volume slider

## Usage

Open `index.html` in your browser.

### Controls

- Play notes: the mapped computer keys shown on the piano
- Sustain: `Space`
- Octave down: Numpad `-`
- Octave up: Numpad `+`
- Mouse/touch: click or tap any piano key

## Key layout

The keyboard uses two computer-key rows mapped onto one merged piano layout:

- Lower row: `Z X C V B N M , . /` with black keys `S D G H J L ;`
- Upper row: `Q W E R T Y U I O P [ ]` with black keys `2 3 5 6 7 9 0 =`

Where both rows target the same piano note, both trigger keys are shown on the same piano key.

## Files

- `index.html` — app shell
- `styles.css` — layout and visuals
- `keymap.js` — computer keyboard mapping data
- `piano.js` — playback and interaction logic
- `assets/audio/piano88` — local piano samples

## Credits

Piano samples are based on the MusyngKite acoustic grand piano soundfont.
