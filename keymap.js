// Each key entry:
//   code:    KeyboardEvent.code (stable across layouts)
//   label:   character to show on the key
//   note:    pitch class ("C", "C#", "D", ...)
//   octave:  octave offset relative to that row's base octave
//             (0 = base octave, 1 = base+1, 2 = base+2)
//   black:   true if accidental
//   whiteIndex: position among the row's white keys (for layout).
//               Black keys also use whiteIndex to anchor between two whites
//               (the black sits to the right of white[whiteIndex]).

// ---------- LOWER ROW (base octave N) ----------
// Whites: Z X C V B N M , . /
// Blacks: S D _ G H J _ L ; _

const LOWER_WHITE = [
  { code: "KeyZ",     label: "Z", note: "C", octave: 0, black: false, whiteIndex: 0 },
  { code: "KeyX",     label: "X", note: "D", octave: 0, black: false, whiteIndex: 1 },
  { code: "KeyC",     label: "C", note: "E", octave: 0, black: false, whiteIndex: 2 },
  { code: "KeyV",     label: "V", note: "F", octave: 0, black: false, whiteIndex: 3 },
  { code: "KeyB",     label: "B", note: "G", octave: 0, black: false, whiteIndex: 4 },
  { code: "KeyN",     label: "N", note: "A", octave: 0, black: false, whiteIndex: 5 },
  { code: "KeyM",     label: "M", note: "B", octave: 0, black: false, whiteIndex: 6 },
  { code: "Comma",    label: ",", note: "C", octave: 1, black: false, whiteIndex: 7 },
  { code: "Period",   label: ".", note: "D", octave: 1, black: false, whiteIndex: 8 },
  { code: "Slash",    label: "/", note: "E", octave: 1, black: false, whiteIndex: 9 },
];

const LOWER_BLACK = [
  { code: "KeyS",      label: "S", note: "C#", octave: 0, black: true, whiteIndex: 0 }, // between Z and X
  { code: "KeyD",      label: "D", note: "D#", octave: 0, black: true, whiteIndex: 1 }, // between X and C
  // no black between C(E) and V(F)
  { code: "KeyG",      label: "G", note: "F#", octave: 0, black: true, whiteIndex: 3 }, // between V and B
  { code: "KeyH",      label: "H", note: "G#", octave: 0, black: true, whiteIndex: 4 }, // between B and N
  { code: "KeyJ",      label: "J", note: "A#", octave: 0, black: true, whiteIndex: 5 }, // between N and M
  // no black between M(B) and ,(C)
  { code: "KeyL",      label: "L", note: "C#", octave: 1, black: true, whiteIndex: 7 }, // between , and .
  { code: "Semicolon", label: ";", note: "D#", octave: 1, black: true, whiteIndex: 8 }, // between . and /
];

// ---------- UPPER ROW (base octave N+1) ----------
// Whites: Q W E R T Y U I O P [ ]
// Blacks: 2 3 _ 5 6 7 _ 9 0 _ = _

const UPPER_WHITE = [
  { code: "KeyQ",         label: "Q", note: "C", octave: 0, black: false, whiteIndex: 0 },
  { code: "KeyW",         label: "W", note: "D", octave: 0, black: false, whiteIndex: 1 },
  { code: "KeyE",         label: "E", note: "E", octave: 0, black: false, whiteIndex: 2 },
  { code: "KeyR",         label: "R", note: "F", octave: 0, black: false, whiteIndex: 3 },
  { code: "KeyT",         label: "T", note: "G", octave: 0, black: false, whiteIndex: 4 },
  { code: "KeyY",         label: "Y", note: "A", octave: 0, black: false, whiteIndex: 5 },
  { code: "KeyU",         label: "U", note: "B", octave: 0, black: false, whiteIndex: 6 },
  { code: "KeyI",         label: "I", note: "C", octave: 1, black: false, whiteIndex: 7 },
  { code: "KeyO",         label: "O", note: "D", octave: 1, black: false, whiteIndex: 8 },
  { code: "KeyP",         label: "P", note: "E", octave: 1, black: false, whiteIndex: 9 },
  { code: "BracketLeft",  label: "[", note: "F", octave: 1, black: false, whiteIndex: 10 },
  { code: "BracketRight", label: "]", note: "G", octave: 1, black: false, whiteIndex: 11 },
];

const UPPER_BLACK = [
  { code: "Digit2",  label: "2", note: "C#", octave: 0, black: true, whiteIndex: 0 }, // Q-W
  { code: "Digit3",  label: "3", note: "D#", octave: 0, black: true, whiteIndex: 1 }, // W-E
  { code: "Digit5",  label: "5", note: "F#", octave: 0, black: true, whiteIndex: 3 }, // R-T
  { code: "Digit6",  label: "6", note: "G#", octave: 0, black: true, whiteIndex: 4 }, // T-Y
  { code: "Digit7",  label: "7", note: "A#", octave: 0, black: true, whiteIndex: 5 }, // Y-U
  { code: "Digit9",  label: "9", note: "C#", octave: 1, black: true, whiteIndex: 7 }, // I-O
  { code: "Digit0",  label: "0", note: "D#", octave: 1, black: true, whiteIndex: 8 }, // O-P
  { code: "Equal",   label: "=", note: "F#", octave: 1, black: true, whiteIndex: 10 }, // [-]
];

window.PIANO_KEYMAP = {
  LOWER_WHITE,
  LOWER_BLACK,
  UPPER_WHITE,
  UPPER_BLACK,
};
