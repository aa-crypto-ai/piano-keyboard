(() => {
  const keymap = window.PIANO_KEYMAP || {};
  const lowerWhite = keymap.LOWER_WHITE;
  const lowerBlack = keymap.LOWER_BLACK;
  const upperWhite = keymap.UPPER_WHITE;
  const upperBlack = keymap.UPPER_BLACK;

  // ---------- Config ----------
  const DEFAULT_LOWER_BASE = 3; // lower row base octave (so middle C lives on , and Q)
  const MIN_BASE = 1;
  const MAX_BASE = 5;
  const NOTE_TO_SEMITONE = {
    C: 0,
    "C#": 1,
    Db: 1,
    D: 2,
    "D#": 3,
    Eb: 3,
    E: 4,
    F: 5,
    "F#": 6,
    Gb: 6,
    G: 7,
    "G#": 8,
    Ab: 8,
    A: 9,
    "A#": 10,
    Bb: 10,
    B: 11,
  };
  const SHARP_TO_FLAT = {
    "C#": "Db",
    "D#": "Eb",
    "F#": "Gb",
    "G#": "Ab",
    "A#": "Bb",
  };
  const FULL_PIANO_NOTES = ["A0", "Bb0", "B0"];
  for (let octave = 1; octave <= 7; octave += 1) {
    FULL_PIANO_NOTES.push(
      `C${octave}`,
      `Db${octave}`,
      `D${octave}`,
      `Eb${octave}`,
      `E${octave}`,
      `F${octave}`,
      `Gb${octave}`,
      `G${octave}`,
      `Ab${octave}`,
      `A${octave}`,
      `Bb${octave}`,
      `B${octave}`,
    );
  }
  FULL_PIANO_NOTES.push("C8");

  const SAMPLE_LIBRARY = Object.fromEntries(
    FULL_PIANO_NOTES.map((note) => [
      note,
      new URL(`assets/audio/piano88/${note}.mp3`, window.location.href).href,
    ]),
  );

  // ---------- State ----------
  let lowerBase = DEFAULT_LOWER_BASE;
  const upperBase = () => lowerBase + 1;

  const activeKeys = new Map();    // code -> { pitch, el, audio }
  const heldBySustain = new Set(); // voice objects
  const preloadBank = new Map();   // url -> HTMLAudioElement
  let sustain = false;
  let preloadPromise = null;
  let preloadFailed = false;
  let masterVolume = dbToLinear(Number(document.getElementById("volume").value));
  const keyboardContainer = document.getElementById("keyboard");

  // ---------- Setup ----------
  if (!lowerWhite || !lowerBlack || !upperWhite || !upperBlack) {
    document.getElementById("status").textContent = "Key map failed to load.";
    throw new Error("Key map is required for the piano to run.");
  }

  // ---------- Build keyboards ----------
  function pitchToMidi(pitch) {
    const match = /^([A-G](?:#|b)?)(-?\d+)$/.exec(pitch);
    if (!match) throw new Error(`Invalid pitch: ${pitch}`);
    return (Number(match[2]) + 1) * 12 + NOTE_TO_SEMITONE[match[1]];
  }

  function keyDimensions() {
    const rootStyle = getComputedStyle(document.documentElement);
    return {
      whiteWidth: Number.parseFloat(rootStyle.getPropertyValue("--white-width")) || 56,
      blackWidth: Number.parseFloat(rootStyle.getPropertyValue("--black-width")) || 36,
    };
  }

  function buildKeyboard(keys) {
    const container = keyboardContainer;
    container.innerHTML = "";
    const { whiteWidth, blackWidth } = keyDimensions();

    const totalWhites = keys.filter((key) => !key.black).length;
    container.style.width = `${totalWhites * whiteWidth}px`;

    const codeToEl = new Map();

    for (const key of keys.filter((entry) => !entry.black)) {
      const el = document.createElement("div");
      el.className = "key white";
      el.style.left = `${key.whiteIndex * whiteWidth}px`;
      el.dataset.pitch = key.pitch;
      el.innerHTML = renderKeyMarkup(key.triggers);
      container.appendChild(el);
      for (const trigger of key.triggers) codeToEl.set(trigger.code, el);
    }

    for (const key of keys.filter((entry) => entry.black)) {
      const el = document.createElement("div");
      el.className = "key black";
      const center = (key.whiteIndex + 1) * whiteWidth;
      el.style.left = `${center - blackWidth / 2}px`;
      el.dataset.pitch = key.pitch;
      el.innerHTML = renderKeyMarkup(key.triggers);
      container.appendChild(el);
      for (const trigger of key.triggers) codeToEl.set(trigger.code, el);
    }

    return codeToEl;
  }

  function renderKeyMarkup(triggers) {
    const triggerMarkup = triggers
      .map((trigger) => `<span class="label">${escapeHtml(trigger.label)}</span>`)
      .join("");
    const triggerClass = triggers.length > 1 ? "trigger-labels dual" : "trigger-labels";
    return `<span class="${triggerClass}">${triggerMarkup}</span><span class="note-name"></span>`;
  }

  function escapeHtml(value) {
    return value.replace(/[&<>"']/g, (c) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    }[c]));
  }

  function updateStatus(text) {
    document.getElementById("status").textContent = text;
  }

  function showReadyStatus() {
    updateStatus("Ready (offline, 88 samples)");
    setTimeout(() => {
      const status = document.getElementById("status");
      if (status.textContent === "Ready (offline, 88 samples)") status.textContent = "";
    }, 1500);
  }

  function dbToLinear(db) {
    return Math.max(0, Math.min(1, Math.pow(10, db / 20)));
  }

  function samplePitchFor(pitch) {
    const match = /^([A-G]#?)(-?\d+)$/.exec(pitch);
    if (!match) throw new Error(`Invalid pitch: ${pitch}`);
    const note = SHARP_TO_FLAT[match[1]] || match[1];
    return `${note}${match[2]}`;
  }

  function isBlackNote(note) {
    return note.includes("#");
  }

  function buildCombinedLayout() {
    const groups = new Map();
    const sourceEntries = [
      ...lowerWhite.map((entry) => ({ entry, row: "lower" })),
      ...lowerBlack.map((entry) => ({ entry, row: "lower" })),
      ...upperWhite.map((entry) => ({ entry, row: "upper" })),
      ...upperBlack.map((entry) => ({ entry, row: "upper" })),
    ];

    for (const { entry, row } of sourceEntries) {
      const baseOffset = row === "lower" ? 0 : 12;
      const relativePitch = `${entry.note}${entry.octave + Math.floor((baseOffset + NOTE_TO_SEMITONE[entry.note]) / 12)}`;
      const relativeMidi = baseOffset + (entry.octave * 12) + NOTE_TO_SEMITONE[entry.note];
      const key = groups.get(relativeMidi) || {
        black: isBlackNote(entry.note),
        pitch: relativePitch,
        relativeMidi,
        triggers: [],
      };
      key.triggers.push({ code: entry.code, label: entry.label, row });
      groups.set(relativeMidi, key);
    }

    const sorted = Array.from(groups.values()).sort((left, right) => left.relativeMidi - right.relativeMidi);
    let whiteIndex = 0;
    for (const key of sorted) {
      if (key.black) {
        key.whiteIndex = whiteIndex - 1;
      } else {
        key.whiteIndex = whiteIndex;
        whiteIndex += 1;
      }
      key.triggers.sort((left, right) => left.row.localeCompare(right.row) || left.label.localeCompare(right.label));
    }
    return sorted;
  }

  function setPitchShift(audio) {
    if ("preservesPitch" in audio) audio.preservesPitch = false;
    if ("mozPreservesPitch" in audio) audio.mozPreservesPitch = false;
    if ("webkitPreservesPitch" in audio) audio.webkitPreservesPitch = false;
  }

  function preloadSamples() {
    if (preloadPromise) return preloadPromise;

    updateStatus("Offline mode. Loading 88 local samples…");
    preloadPromise = Promise.all(Object.entries(SAMPLE_LIBRARY).map(([pitch, url]) => new Promise((resolve, reject) => {
      const audio = new Audio(url);
      preloadBank.set(url, audio);
      audio.preload = "auto";

      const onReady = () => resolve(audio);
      const onError = () => reject(new Error(`Missing offline sample for ${pitch}.`));

      audio.addEventListener("loadeddata", onReady, { once: true });
      audio.addEventListener("error", onError, { once: true });
      audio.load();
    }))).then(() => {
      preloadFailed = false;
      showReadyStatus();
    }).catch((error) => {
      preloadFailed = true;
      updateStatus(error.message);
      console.error(error);
    });

    return preloadPromise;
  }

  function cloneAudio(url) {
    const template = preloadBank.get(url);
    const audio = template ? template.cloneNode() : new Audio(url);
    audio.src = url;
    audio.preload = "auto";
    audio.currentTime = 0;
    audio.volume = masterVolume;
    setPitchShift(audio);
    return audio;
  }

  const combinedLayout = buildCombinedLayout();
  const keyEls = buildKeyboard(combinedLayout);

  // code -> { entry, row: 'lower'|'upper', el }
  const codeIndex = new Map();
  for (const key of [...lowerWhite, ...lowerBlack]) {
    codeIndex.set(key.code, { entry: key, row: "lower", el: keyEls.get(key.code) });
  }
  for (const key of [...upperWhite, ...upperBlack]) {
    codeIndex.set(key.code, { entry: key, row: "upper", el: keyEls.get(key.code) });
  }

  // ---------- Labels / pitch ----------
  function pitchFor(entry, row) {
    const base = row === "lower" ? lowerBase : upperBase();
    return `${entry.note}${base + entry.octave}`;
  }

  function refreshLabels() {
    for (const [code, info] of codeIndex) {
      if (!info.el) continue;
      const noteEl = info.el.querySelector(".note-name");
      if (noteEl) noteEl.textContent = pitchFor(info.entry, info.row);
    }
    document.getElementById("octave-label").textContent = `C${lowerBase} / C${upperBase()}`;
  }
  refreshLabels();

  // ---------- Audio ----------
  function releaseMatchingSustained(pitch) {
    for (const voice of Array.from(heldBySustain)) {
      if (voice.pitch !== pitch) continue;
      stopVoice(voice);
      heldBySustain.delete(voice);
    }
  }

  function stopVoice(voice) {
    if (!voice || voice.stopped) return;
    voice.stopped = true;
    heldBySustain.delete(voice);
    voice.audio.pause();
    try {
      voice.audio.currentTime = 0;
    } catch (error) {
      console.debug("Unable to reset audio element", error);
    }
  }

  function attack(code) {
    if (activeKeys.has(code) || preloadFailed) return;
    const info = codeIndex.get(code);
    if (!info) return;

    const pitch = pitchFor(info.entry, info.row);
    const samplePitch = samplePitchFor(pitch);
    const sampleUrl = SAMPLE_LIBRARY[samplePitch];
    if (!sampleUrl) {
      updateStatus(`Pitch ${pitch} is outside the 88-key sample range.`);
      return;
    }
    releaseMatchingSustained(pitch);

    const audio = cloneAudio(sampleUrl);
    audio.playbackRate = 1;
    const voice = { pitch, el: info.el, audio, stopped: false };

    activeKeys.set(code, voice);
    info.el.classList.add("pressed");

    audio.addEventListener("ended", () => {
      heldBySustain.delete(voice);
      if (activeKeys.get(code) === voice) {
        activeKeys.delete(code);
        info.el.classList.remove("pressed");
      }
    }, { once: true });

    const playPromise = audio.play();
    if (playPromise) {
      playPromise.catch((error) => {
        activeKeys.delete(code);
        info.el.classList.remove("pressed");
        updateStatus("Playback was blocked. Use a direct key press or click on the piano.");
        console.error(error);
      });
    }
  }

  function release(code) {
    const voice = activeKeys.get(code);
    if (!voice) return;

    activeKeys.delete(code);
    voice.el.classList.remove("pressed");

    if (sustain) {
      heldBySustain.add(voice);
      return;
    }

    stopVoice(voice);
  }

  function releaseAllSustained() {
    for (const voice of Array.from(heldBySustain)) stopVoice(voice);
    heldBySustain.clear();
  }

  function panicReleaseAll() {
    for (const voice of activeKeys.values()) {
      voice.el.classList.remove("pressed");
      stopVoice(voice);
    }
    activeKeys.clear();
    releaseAllSustained();
  }

  function updateLiveVolumes() {
    for (const voice of activeKeys.values()) voice.audio.volume = masterVolume;
    for (const voice of heldBySustain) voice.audio.volume = masterVolume;
  }

  // ---------- Keyboard events ----------
  window.addEventListener("keydown", (e) => {
    if (e.repeat) return;
    if (e.code === "NumpadAdd") {
      e.preventDefault();
      if (lowerBase < MAX_BASE) {
        panicReleaseAll();
        lowerBase += 1;
        refreshLabels();
      }
      return;
    }
    if (e.code === "NumpadSubtract") {
      e.preventDefault();
      if (lowerBase > MIN_BASE) {
        panicReleaseAll();
        lowerBase -= 1;
        refreshLabels();
      }
      return;
    }
    if (e.code === "Space") {
      e.preventDefault();
      if (!sustain) {
        sustain = true;
        const indicator = document.getElementById("sustain-indicator");
        indicator.classList.add("sustain-on");
        indicator.classList.remove("sustain-off");
      }
      return;
    }

    if (!codeIndex.has(e.code)) return;
    e.preventDefault();
    attack(e.code);
  });

  window.addEventListener("keyup", (e) => {
    if (e.code === "Space") {
      e.preventDefault();
      sustain = false;
      const indicator = document.getElementById("sustain-indicator");
      indicator.classList.remove("sustain-on");
      indicator.classList.add("sustain-off");
      releaseAllSustained();
      return;
    }

    if (!codeIndex.has(e.code)) return;
    e.preventDefault();
    release(e.code);
  });

  window.addEventListener("blur", panicReleaseAll);

  // ---------- Pointer events on keys ----------
  for (const [code, info] of Array.from(codeIndex.entries())) {
    const el = info.el;
    const pointerCode = `__pointer__${code}`;
    codeIndex.set(pointerCode, info);

    el.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      el.setPointerCapture?.(e.pointerId);
      attack(pointerCode);
    });

    const up = (e) => {
      e.preventDefault();
      release(pointerCode);
    };

    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
    el.addEventListener("pointerleave", (e) => {
      if (e.buttons === 0) release(pointerCode);
    });
  }

  // ---------- Controls ----------
  document.getElementById("octave-down").addEventListener("click", () => {
    if (lowerBase > MIN_BASE) {
      panicReleaseAll();
      lowerBase--;
      refreshLabels();
    }
  });

  document.getElementById("octave-up").addEventListener("click", () => {
    if (lowerBase < MAX_BASE) {
      panicReleaseAll();
      lowerBase++;
      refreshLabels();
    }
  });

  document.getElementById("volume").addEventListener("input", (e) => {
    masterVolume = dbToLinear(Number(e.target.value));
    updateLiveVolumes();
  });

  preloadSamples();
})();
