/* Tenor Sax Studio – note explorer + scales
   Tenor saxophone (B♭) sounds a major ninth (14 semitones) below written pitch. */
(() => {
  'use strict';
  const VF = Vex.Flow;
  const TRANSPOSE = -14;                // written -> concert
  const LOW = 58;                        // written B♭3
  const HIGH = 90;                       // written F♯6
  const ALT_HIGH = 96;                   // written C7 (altissimo)
  const SHARP = ['C','C♯','D','D♯','E','F','F♯','G','G♯','A','A♯','B'];
  const FLAT  = ['C','D♭','D','E♭','E','F','G♭','G','A♭','A','B♭','B'];
  const BLACK = new Set([1,3,6,8,10]);
  const LETTERS = ['C','D','E','F','G','A','B'];
  const LETTER_PC = [0,2,4,5,7,9,11];
  const ACC_SYM = { '-2': '𝄫', '-1': '♭', '0': '', '1': '♯', '2': '𝄪' };
  const ACC_VF = { '-2': 'bb', '-1': 'b', '0': 'n', '1': '#', '2': '##' };
  const ACC_ASCII = { '-1': 'b', '0': '', '1': '#' };
  // Rhythm cells: durations in crotchet beats (each cell lasts exactly one beat) and their VexFlow durations
  const RHYTHMS = {
    crotchets: { label: 'Crotchets', cell: [1], vf: ['q'] },
    quavers:   { label: 'Quavers', cell: [0.5, 0.5], vf: ['8', '8'] },
    swing:     { label: 'Swing quavers', cell: [0.5, 0.5], vf: ['8', '8'], swing: true },
    triplets:  { label: 'Quaver triplets', cell: [1 / 3, 1 / 3, 1 / 3], vf: ['8', '8', '8'], tuplet: 3 },
    semis:     { label: 'Semiquavers', cell: [0.25, 0.25, 0.25, 0.25], vf: ['16', '16', '16', '16'] },
    dotted:    { label: 'Dotted quaver + semiquaver', cell: [0.75, 0.25], vf: ['8d', '16'] },
    q2s:       { label: 'Quaver + 2 semiquavers', cell: [0.5, 0.25, 0.25], vf: ['8', '16', '16'] },
    s2q:       { label: '2 semiquavers + quaver', cell: [0.25, 0.25, 0.5], vf: ['16', '16', '8'] },
    twice:     { label: 'Each note twice (quavers)', cell: [0.5, 0.5], vf: ['8', '8'], repeat: 2 },
    // two-beat cells (span 2)
    charleston:{ label: 'Charleston (dotted crotchet + quaver)', cell: [1.5, 0.5], vf: ['qd', '8'], span: 2 },
    bossa:     { label: 'Bossa figure (quaver, crotchet, quaver)', cell: [0.5, 1, 0.5], vf: ['8', 'q', '8'], span: 2 },
    tresillo:  { label: 'Tresillo 3-3-2', cell: [0.75, 0.75, 0.5], vf: ['8d', '8d', '8'], span: 2 },
    qtrip:     { label: 'Crotchet triplets', cell: [2 / 3, 2 / 3, 2 / 3], vf: ['q', 'q', 'q'], tuplet: 3, span: 2 },
    funk16:    { label: 'Funk 16ths (semiquaver, quaver, semiquaver)', cell: [0.25, 0.5, 0.25], vf: ['16', '8', '16'] },
  };
  // Practice patterns, grouped by style. cell = scale-degree offsets from each step (descending mirrors them unless
  // mirror:false); a [deg, semitones] pair adds a chromatic note; scale overrides the note set (from the key's root);
  // grace = { interval from root: semitone offset of a grace note }; rhythm/drums = suggestions when chosen.
  const PATTERNS = {
    straight:   { group: 'Basics', label: 'Straight scale', rhythm: 'crotchets' },
    thirds:     { group: 'Basics', label: 'In thirds (chromatic: minor thirds)', rhythm: 'quavers', title: 'Diatonic thirds: 1–3, 2–4, 3–5 … (in a chromatic scale these are minor thirds)' },
    altThirds:  { group: 'Basics', label: 'Alternating thirds (1-3-2-4 …)', cell: [0, 2, 1, 3], chromCell: [0, 3, 1, 4], rhythm: 'quavers', title: 'Up a third, then down a third, stepping up the scale: 1–3–2–4, 2–4–3–5 …' },
    fourths:    { group: 'Basics', label: 'In fourths (1-4, 2-5 …)', cell: [0, 3], chromCell: [0, 5], rhythm: 'quavers', title: 'Diatonic fourths: 1–4, 2–5, 3–6 … (in a chromatic scale these are perfect fourths)' },
    fifths:     { group: 'Basics', label: 'In fifths (1-5, 2-6 …)', cell: [0, 4], chromCell: [0, 7], rhythm: 'quavers', title: 'Diatonic fifths: 1–5, 2–6, 3–7 … (in a chromatic scale these are perfect fifths)' },
    altFourths: { group: 'Basics', label: 'Alternating fourths (1-4-2-5 …)', cell: [0, 3, 1, 4], chromCell: [0, 5, 1, 6], rhythm: 'quavers', title: 'Up a fourth, then down a fourth, stepping up the scale: 1–4–2–5, 2–5–3–6 …' },
    sixths:     { group: 'Basics', label: 'In sixths (1-6, 2-7 …)', cell: [0, 5], chromCell: [0, 9], rhythm: 'quavers', title: 'Diatonic sixths: 1–6, 2–7, 3–8 … (in a chromatic scale these are major sixths)' },
    altSixths:  { group: 'Basics', label: 'Alternating sixths (1-6-2-7 …)', cell: [0, 5, 1, 6], chromCell: [0, 9, 1, 10], rhythm: 'quavers', title: 'Up a sixth, then down a sixth, stepping up the scale: 1–6–2–7, 2–7–3–8 …' },
    digital:    { group: 'Bebop', label: '1-2-3-5 digital pattern', cell: [0, 1, 2, 4], rhythm: 'swing', drums: 'swing', title: 'The classic digital cell from each step of the scale: 1–2–3–5, 2–3–4–6 …' },
    digitalDown:{ group: 'Bebop', label: '5-3-2-1 digital pattern', cell: [4, 2, 1, 0], rhythm: 'swing', drums: 'swing', title: 'The same cell coming down: 5–3–2–1, then from the next step 6–4–3–2 …' },
    fours:      { group: 'Bebop', label: '1-2-3-4 groups (sequenced in 4s)', cell: [0, 1, 2, 3], rhythm: 'swing', drums: 'swing' },
    fives:      { group: 'Bebop', label: '5-note groups', cell: [0, 1, 2, 3, 4], rhythm: 'quavers', title: 'Five notes up from each scale degree in turn: 1–2–3–4–5, then 2–3–4–5–6, and so on, up to the top of the range, ending on the tonic. With Up and down on, the same groups come back down as a mirror image.' },
    enclosure:  { group: 'Bebop', label: 'Enclosures (scale note above, chromatic below, target)', cell: [1, [0, -1], 0], mirror: false, rhythm: 'triplets', drums: 'swing' },
    bebop8:     { group: 'Bebop', label: 'Bebop scale 8-note runs (chord tones on the beat)', scale: 'bebop', cell: [0, 1, 2, 3, 4, 5, 6, 7], step: 4, rhythm: 'swing', drums: 'swing' },
    arp1353:    { group: 'Swing / Standard', label: '1-3-5-3 arpeggio pattern', cell: [0, 2, 4, 2], chordal: true, rhythm: 'swing', drums: 'swing' },
    triads:     { group: 'Swing / Standard', label: 'Triads up the scale (1-3-5, 2-4-6 …)', cell: [0, 2, 4], chordal: true, rhythm: 'triplets', drums: 'swing', title: 'A diatonic triad on each degree, going up: 1–3–5, 2–4–6, 3–5–7 … (needs a 7-note scale)' },
    triadsAlt:  { group: 'Swing / Standard', label: 'Triads up then down (1-3-5, 6-4-2 …)', cell: [0, 2, 4, 5, 3, 1], chordal: true, step: 2, rhythm: 'triplets', drums: 'swing', title: 'Triad up, next triad down: 1–3–5 then 6–4–2, then 3–5–7 then 8–6–4 … (needs a 7-note scale)' },
    sevenths:   { group: 'Swing / Standard', label: '7th-chord arpeggios (1-3-5-7, 2-4-6-8 …)', cell: [0, 2, 4, 6], chordal: true, rhythm: 'swing', drums: 'swing', title: 'A diatonic 7th-chord arpeggio on each degree, going up (needs a 7-note scale)' },
    seventhsAlt:{ group: 'Swing / Standard', label: '7ths up then down (1-3-5-7, 8-6-4-2 …)', cell: [0, 2, 4, 6, 7, 5, 3, 1], chordal: true, step: 2, rhythm: 'swing', drums: 'swing', title: '7th-chord up, next 7th-chord down: 1–3–5–7 then 8–6–4–2 … (needs a 7-note scale)' },
    bluesScale: { group: 'Blues', label: 'Blues scale up and down', scale: 'blues', cell: [0], rhythm: 'swing', drums: 'shuffle' },
    bluesLick:  { group: 'Blues', label: 'Blues-scale lick cells (1-♭3-4-♭5-5-4)', scale: 'blues', cell: [0, 1, 2, 3, 4, 2], rhythm: 'triplets', drums: 'shuffle' },
    pentFours:  { group: 'Blues', label: 'Pentatonic in 4s (minor pent. in minor keys, major pent. in major)', scale: 'pent', cell: [0, 1, 2, 3], rhythm: 'swing', drums: 'shuffle' },
    minorGrace: { group: 'Blues', label: 'Minor pentatonic with ♭5→5 grace-note bends', scale: 'minpent', cell: [0, 1, 2, 3], grace: { 7: -1 }, rhythm: 'swing', drums: 'shuffle' },
    majorGrace: { group: 'Blues', label: 'Major pentatonic with ♭3→3 grace-note bends', scale: 'majpent', cell: [0, 1, 2, 3], grace: { 4: -1 }, rhythm: 'swing', drums: 'shuffle' },
    bossaScale: { group: 'Bossa Nova', label: 'Scale in the bossa figure (♪ ♩ ♪)', cell: [0], rhythm: 'bossa', drums: 'bossa' },
    bossaArp:   { group: 'Bossa Nova', label: '7th arpeggios with bossa syncopation', cell: [0, 2, 4, 6], chordal: true, rhythm: 'bossa', drums: 'bossa' },
    bossaThirds:{ group: 'Bossa Nova', label: 'Broken thirds on the Charleston figure', cell: [0, 2], chromCell: [0, 3], rhythm: 'charleston', drums: 'bossa' },
    tresTriads: { group: 'Latin', label: 'Triads in tresillo (3-3-2)', cell: [0, 2, 4], chordal: true, rhythm: 'tresillo', drums: 'samba' },
    montuno:    { group: 'Latin', label: 'Montuno-style broken thirds (1-3-2-4)', cell: [0, 2, 1, 3], chromCell: [0, 3, 1, 4], rhythm: 'quavers', drums: 'samba' },
    afro68:     { group: 'Latin', label: '6/8 arpeggio 1-3-5-8-5-3 (triplets)', cell: [0, 2, 4, 7, 4, 2], chordal: true, rhythm: 'triplets', drums: 'afro68' },
    balladArp:  { group: 'Ballad', label: 'Arpeggiated 7ths in crotchet triplets', cell: [0, 2, 4, 6], chordal: true, rhythm: 'qtrip', drums: 'brushes' },
    balladLong: { group: 'Ballad', label: 'Long-tone scale (crotchets)', cell: [0], rhythm: 'crotchets', drums: 'brushes' },
    balladThirds:{ group: 'Ballad', label: 'Thirds in crotchets', cell: [0, 2], chromCell: [0, 3], rhythm: 'crotchets', drums: 'brushes' },
    funkPent:   { group: 'Funk', label: 'Minor pentatonic 16th figure (1-4-♭3-4)', scale: 'minpent', cell: [0, 2, 1, 2], rhythm: 'funk16', drums: 'funk' },
    funkDigital:{ group: 'Funk', label: 'Digital 1-2-3-5 in semiquavers', cell: [0, 1, 2, 4], rhythm: 'semis', drums: 'funk' },
  };
  // derived scales built on the key's root: [semitones, letter steps]
  const DERIVED = {
    minpent: [[0, 0], [3, 2], [5, 3], [7, 4], [10, 6]],
    majpent: [[0, 0], [2, 1], [4, 2], [7, 4], [9, 5]],
    blues:   [[0, 0], [3, 2], [5, 3], [6, 4], [7, 4], [10, 6]],
    majblues:[[0, 0], [2, 1], [3, 2], [4, 2], [7, 4], [9, 5]],
    bebopMaj:[[0, 0], [2, 1], [4, 2], [5, 3], [7, 4], [8, 5], [9, 5], [11, 6]],
    bebopMin:[[0, 0], [2, 1], [3, 2], [4, 2], [5, 3], [7, 4], [9, 5], [10, 6]],
  };
  const PREROLL = 0.010;        // every sample is trimmed to start 10 ms before its measured onset …
  const SAMPLER_ATTACK = 0.004; // … and triggered 10 ms early, so the audible attack lands on the beat
  const TONE_FILES = { nv_soft: 'samples-nv_soft.js', nv_strong: 'samples-nv_strong.js', vib: 'samples-vib.js' };
  const STEPS = {
    major:    [0,2,4,5,7,9,11],
    natural:  [0,2,3,5,7,8,10],
    harmonic: [0,2,3,5,7,8,11],
    melodic:  [0,2,3,5,7,9,11],
    dorian:   [0,2,3,5,7,9,10],
  };
  // Written keys offered (tonic letter index, accidental). F♯/G♭ major and D♯/E♭ minor are both listed.
  const MAJOR_KEYS = [[0,0],[1,-1],[1,0],[2,-1],[2,0],[3,0],[3,1],[4,-1],[4,0],[5,-1],[5,0],[6,-1],[6,0]];
  const MINOR_KEYS = [[0,0],[0,1],[1,0],[1,1],[2,-1],[2,0],[3,0],[3,1],[4,0],[4,1],[5,0],[6,-1],[6,0]];
  // diminished roots, and the name used for each pitch class when a root has to be derived (concert)
  const ROOT_NAMES = [[0,0],[1,-1],[1,0],[2,-1],[2,0],[3,0],[3,1],[4,0],[5,-1],[5,0],[6,-1],[6,0]];
  const DIM_ROOTS = ROOT_NAMES;
  const DIM_IV = { hw: [0,1,3,4,6,7,9,10], wh: [0,2,3,5,6,8,9,11] };
  const DIM_CANON = { hw: 3, wh: 6 };
  // Every scale type in one list. ring: which ring of the key wheel it sits on (minor-type scales sit inside
  // with the minors); iv + parent: a mode of a major scale (spelt and signed like its parent major key,
  // parent = [letter steps, semitones] from the root); der + sig: a derived scale (pentatonic / blues) with the
  // major or minor key signature of its own root; open: no key signature.
  const MODE_INFO = {
    major:    { group: 'Major & modes', label: 'Major', name: 'major', ring: 'major' },
    dorian:   { group: 'Major & modes', label: 'Dorian (minor with a raised 6th)', name: 'Dorian', ring: 'minor', iv: [0, 2, 3, 5, 7, 9, 10], parent: [-1, -2] },
    phrygian: { group: 'Major & modes', label: 'Phrygian (minor with a flat 2nd)', name: 'Phrygian', ring: 'minor', iv: [0, 1, 3, 5, 7, 8, 10], parent: [-2, -4] },
    lydian:   { group: 'Major & modes', label: 'Lydian (major with a raised 4th)', name: 'Lydian', ring: 'major', iv: [0, 2, 4, 6, 7, 9, 11], parent: [-3, -5] },
    mixo:     { group: 'Major & modes', label: 'Mixolydian (major with a flat 7th)', name: 'Mixolydian', ring: 'major', iv: [0, 2, 4, 5, 7, 9, 10], parent: [3, 5] },
    aeolian:  { group: 'Major & modes', label: 'Aeolian (natural minor)', name: 'Aeolian', ring: 'minor', iv: [0, 2, 3, 5, 7, 8, 10], parent: [2, 3] },
    locrian:  { group: 'Major & modes', label: 'Locrian (minor with a flat 2nd and flat 5th)', name: 'Locrian', ring: 'minor', iv: [0, 1, 3, 5, 6, 8, 10], parent: [1, 1] },
    minor:    { group: 'Minor', label: 'Minor (natural, harmonic or melodic)', name: 'minor', ring: 'minor' },
    blues:    { group: 'Blues & pentatonic', label: 'Blues (minor blues)', name: 'blues', ring: 'minor', der: 'blues', sig: 'minor' },
    majblues: { group: 'Blues & pentatonic', label: 'Major blues', name: 'major blues', ring: 'major', der: 'majblues', sig: 'major' },
    majpent:  { group: 'Blues & pentatonic', label: 'Major pentatonic', name: 'major pentatonic', ring: 'major', der: 'majpent', sig: 'major' },
    minpent:  { group: 'Blues & pentatonic', label: 'Minor pentatonic', name: 'minor pentatonic', ring: 'minor', der: 'minpent', sig: 'minor' },
    dim:      { group: 'Symmetric', label: 'Diminished (half-whole or whole-half)', name: 'diminished', ring: 'major', open: true },
    whole:    { group: 'Symmetric', label: 'Whole tone', name: 'whole tone', ring: 'major', open: true, sym: [0, 2, 4, 6, 8, 10] },
    chrom:    { group: 'Symmetric', label: 'Chromatic', name: 'chromatic', ring: 'major', open: true },
  };
  const modeInfo = (k) => MODE_INFO[k.mode] || MODE_INFO.major;   // C half-whole: C D♭ E♭ E F♯ G A B♭ · C whole-half: C D E♭ F G♭ A♭ A B

  const state = {
    spelling: 'flat', view: 'written', altissimo: false, tone: 'nv_soft',
    current: 67, sounding: null, octBase: 60, midiIs: 'written', ready: false,
    key: null,            // null = single-note mode, else { letter, acc, mode }
    startDeg: 1,         // 1 = the root; 2 = Dorian of a major key, and so on
    startDegUser: false, // true only after the player picks a mode other than the default
    modesOfKey: false,   // Scale menu: Modes of a key (playlist of the seven modes)
    modeEvery: false,    // Scale menu: Mode on every root (parallel modes, e.g. C Dorian, F Dorian, …)
    modeEveryId: 'dorian',
    minorForm: 'natural', dimForm: 'hw', pattern: 'straight', lastPattern: 'thirds', scaleKind: 'scales', scaleStep: 1, scaleStepSub: null, upDown: true, tempo: 100,
    chromSpell: 'auto', drumStyle: 'swing',
    rhythm: 'auto', swing: 66, accents: false, direction: 'fwd', metroOn: false, twoFour: false, clickVol: -8, playKey: null,
    loopA: null, loopB: null, loopMode: 'off', finishRoot: true, startRoot: false, thruKeys: 1, thruRandom: false, thruPause: 1, thruHoldLast: true, thruDir: 'sharps', drill: '', drillStart4: false, drillSmooth: false, drillThru: 'one', drillPiano: true, drillPage: 0, finishing: false, arm: null, countIn: 4,
    playIndex: null,      // index into the scale sequence being highlighted
  };
  const samplers = {};
  const loading = {};
  const $ = (id) => document.getElementById(id);
  const statusEl = $('status');
  const setStatus = (text, cls) => { statusEl.textContent = text; statusEl.className = 'status ' + (cls || ''); };

  // ---------- pitch helpers ----------
  const mod = (n, m) => ((n % m) + m) % m;
  const pcName = (m, sp = state.spelling) => (sp === 'sharp' ? SHARP : FLAT)[mod(m, 12)];
  const octave = (m) => Math.floor(m / 12) - 1;
  const fullName = (m) => pcName(m) + octave(m);
  const freq = (m) => 440 * Math.pow(2, (m - 69) / 12);
  const topWritten = () => (state.altissimo ? ALT_HIGH : HIGH);
  const inRange = (w) => w >= LOW && w <= topWritten();
  const register = (w) => {
    if (w <= 73) return 'Lower (no octave key)';
    if (w <= 85) return 'Upper (octave key)';
    if (w <= 90) return 'Palm keys / side F♯';
    return 'Altissimo';
  };
  // spelled note: { letter (0-6), acc (-2..2), midi }
  const spellOct = (sp) => Math.floor((sp.midi - sp.acc) / 12) - 1;
  const spelledName = (sp, withOct = true) => LETTERS[sp.letter] + ACC_SYM[sp.acc] + (withOct ? spellOct(sp) : '');
  const tonicName = (k) => LETTERS[k.letter] + ACC_SYM[k.acc];
  // F♯ and G♭ are the same pitch (the tritone from C), the turning point of the circle.
  // Lists and other key labels show both names; the stave still uses one spelling.
  const tonicLabel = (k, asMinor) => {
    if (!k) return '';
    if (rootPcOf(k) === 6) return asMinor ? 'F♯m/G♭m' : 'F♯/G♭';
    return tonicName(k) + (asMinor ? 'm' : '');
  };
  const DIM_NAME = { hw: 'half-whole diminished', wh: 'whole-half diminished' };
  const keyLabel = (k) => (k.mode === 'dim' ? `${tonicName(k)} ${DIM_NAME[state.dimForm]}` : `${tonicName(k)} ${modeInfo(k).name}`);
  const openKey = (k) => !!modeInfo(k).open;
  // the major or minor key whose signature (and letter names) a scale uses; null for open keys
  function sigKey(k) {
    const M = modeInfo(k);
    if (M.open) return null;
    if (M.parent) {
      const letter = mod(k.letter + M.parent[0], 7), pc = mod(LETTER_PC[k.letter] + k.acc + M.parent[1], 12);
      return { letter, acc: mod(pc - LETTER_PC[letter] + 6, 12) - 6, mode: 'major' };
    }
    if (M.sig) return { letter: k.letter, acc: k.acc, mode: M.sig };
    return k;
  }

  // ---------- keys and scales ----------
  const formOf = (k) => (k.mode === 'minor' ? state.minorForm : k.mode === 'dim' ? state.dimForm : k.mode);
  const spellCache = new Map();
  function dimSpelling(k, form) {
    // 8 notes, so one letter repeats. Try every place the repeat can go and keep the most readable:
    // no double accidentals, few accidentals, little sharp/flat mixing, avoid E♯ B♯ F♭ C♭.
    const rootPc = mod(LETTER_PC[k.letter] + k.acc, 12);
    let best = null;
    for (let rep = 1; rep < 8; rep++) {
      const notes = []; let step = 0;
      for (let i = 0; i < 8; i++) {
        if (i > 0 && i !== rep) step++;
        const letter = (k.letter + step) % 7;
        const pc = mod(rootPc + DIM_IV[form][i], 12);
        notes.push({ letter, acc: mod(pc - LETTER_PC[letter] + 6, 12) - 6, pc });
      }
      const sharps = notes.filter((n) => n.acc > 0).length, flats = notes.filter((n) => n.acc < 0).length;
      const doubles = notes.filter((n) => Math.abs(n.acc) > 1).length;
      const odd = notes.filter((n) => n.acc !== 0 && [2, 6, 0, 3].includes(n.letter) && ((n.acc > 0 && (n.letter === 2 || n.letter === 6)) || (n.acc < 0 && (n.letter === 0 || n.letter === 3)))).length;
      const against = k.acc < 0 ? sharps : k.acc > 0 ? flats : 0;   // flat roots prefer flats, sharp roots sharps
      const score = doubles * 10 + sharps + flats + 0.5 * Math.min(sharps, flats) + 0.5 * odd + 0.3 * against + (rep === DIM_CANON[form] ? 0 : 0.1);
      if (!best || score < best.score) best = { score, notes };
    }
    return best.notes;
  }
  // a 6-note symmetric scale (whole tone): one letter is skipped; keep the most readable spelling
  function symSpelling(k, ivs) {
    const rootPc = mod(LETTER_PC[k.letter] + k.acc, 12), n = ivs.length;
    let best = null;
    for (let skip = 1; skip <= n; skip++) {          // skip = n: six letters in a row (C D E F♯ G♯ A♯)
      const notes = []; let step = 0;
      for (let i = 0; i < n; i++) {
        if (i > 0) step += i === skip ? 2 : 1;
        const letter = (k.letter + step) % 7, pc = mod(rootPc + ivs[i], 12);
        notes.push({ letter, acc: mod(pc - LETTER_PC[letter] + 6, 12) - 6, pc });
      }
      const sharps = notes.filter((x) => x.acc > 0).length, flats = notes.filter((x) => x.acc < 0).length;
      const doubles = notes.filter((x) => Math.abs(x.acc) > 1).length;
      const odd = notes.filter((x) => (x.acc > 0 && (x.letter === 2 || x.letter === 6)) || (x.acc < 0 && (x.letter === 0 || x.letter === 3))).length;
      const against = k.acc < 0 ? sharps : k.acc > 0 ? flats : 0;
      const score = doubles * 10 + sharps + flats + 0.5 * Math.min(sharps, flats) + 0.5 * odd + 0.3 * against + 0.05 * (k.acc < 0 ? sharps : flats);
      if (!best || score < best.score) best = { score, notes };
    }
    return best.notes;
  }
  function scaleSpelling(k, form = formOf(k)) {
    // ordered degrees: [{ letter, acc, pc }]
    const ck = `${k.mode}:${k.letter}:${k.acc}:${form}`;
    if (spellCache.has(ck)) return spellCache.get(ck);
    let degs;
    const M = modeInfo(k);
    if (k.mode === 'dim') degs = dimSpelling(k, form);
    else if (M.sym) degs = symSpelling(k, M.sym);
    else if (M.der) {
      const rootPc = mod(LETTER_PC[k.letter] + k.acc, 12);
      degs = DERIVED[M.der].map(([st, ls]) => { const letter = (k.letter + ls) % 7, pc = mod(rootPc + st, 12); return { letter, acc: mod(pc - LETTER_PC[letter] + 6, 12) - 6, pc }; });
    } else if (M.iv) {
      const tonicPc = LETTER_PC[k.letter] + k.acc;
      degs = M.iv.map((st, i) => { const letter = (k.letter + i) % 7, pc = mod(tonicPc + st, 12); return { letter, acc: mod(pc - LETTER_PC[letter] + 6, 12) - 6, pc }; });
    }
    else if (k.mode === 'chrom') degs = (k.acc < 0 ? FLAT : SHARP).map((n, pc) => ({ letter: LETTERS.indexOf(n[0]), acc: n.length > 1 ? (n[1] === '♯' ? 1 : -1) : 0, pc }));
    else {
      const steps = k.mode === 'major' ? STEPS.major : STEPS[form];
      const tonicPc = LETTER_PC[k.letter] + k.acc;
      degs = steps.map((st, i) => {
        const letter = (k.letter + i) % 7;
        const pc = mod(tonicPc + st, 12);
        return { letter, acc: mod(pc - LETTER_PC[letter] + 6, 12) - 6, pc };
      });
    }
    const map = new Map(degs.map((d) => [d.pc, { letter: d.letter, acc: d.acc }]));
    spellCache.set(ck, map);
    return map;
  }
  function keySigAccs(k) {
    // accidental of each letter in the key signature (major / natural minor); diminished = open key
    const accs = new Array(7).fill(0);
    if (openKey(k)) return accs;
    scaleSpelling(sigKey(k), 'natural').forEach((v) => { accs[v.letter] = v.acc; });
    return accs;
  }
  const sigCount = (k) => keySigAccs(k).reduce((a, b) => a + b, 0);
  const sigText = (k) => { if (openKey(k)) return 'open key, no signature'; const n = sigCount(k); return n === 0 ? 'no sharps or flats' : `${Math.abs(n)}${n > 0 ? '♯' : '♭'}`; };
  const vfKeySpec = (k) => { if (openKey(k)) return 'C'; const s = sigKey(k); return LETTERS[s.letter] + ACC_ASCII[s.acc] + (s.mode === 'minor' ? 'm' : ''); };
  function concertKey(k) {
    // down a major 9th = down a major 2nd in pitch class terms; respell if it would need 7+ accidentals
    const pc = mod(LETTER_PC[k.letter] + k.acc - 2, 12);
    if (openKey(k)) { const [letter, acc] = ROOT_NAMES[pc]; return { letter, acc, mode: k.mode }; }
    const cands = [];
    for (let L = 0; L < 7; L++) {
      const acc = mod(pc - LETTER_PC[L] + 6, 12) - 6;
      if (Math.abs(acc) <= 1) cands.push({ letter: L, acc, mode: k.mode });
    }
    const pref = cands.find((c) => c.letter === mod(k.letter - 1, 7));
    if (pref && Math.abs(sigCount(pref)) <= 6) return pref;
    return cands.sort((a, b) => Math.abs(sigCount(a)) - Math.abs(sigCount(b)))[0];
  }
  const curPattern = () => PATTERNS[state.pattern] || PATTERNS.straight;
  function derivedName(k, P = curPattern()) {
    if (!P.scale) return null;
    if (P.scale === 'pent') return modeInfo(k).ring === 'minor' ? 'minpent' : 'majpent';
    if (P.scale === 'bebop') return k.mode === 'major' || k.mode === 'mixo' || k.mode === 'lydian' ? 'bebopMaj' : (k.mode === 'minor' || k.mode === 'dorian' || k.mode === 'aeolian' || k.mode === 'phrygian') ? 'bebopMin' : null;
    return P.scale;
  }
  // spelling of the notes the current exercise uses: a derived scale (pentatonic, blues, bebop) built on the
  // key's root, or the key's own scale
  const exCache = new Map();
  function exSpelling(k) {
    const dn = derivedName(k);
    if (!dn) return scaleSpelling(k);
    const ck = `${k.mode}:${k.letter}:${k.acc}:${dn}`;
    if (exCache.has(ck)) return exCache.get(ck);
    const rootPc = mod(LETTER_PC[k.letter] + k.acc, 12);
    const map = new Map(DERIVED[dn].map(([st, ls]) => {
      const letter = (k.letter + ls) % 7, pc = mod(rootPc + st, 12);
      return [pc, { letter, acc: mod(pc - LETTER_PC[letter] + 6, 12) - 6 }];
    }));
    exCache.set(ck, map);
    return map;
  }
  // move a spelled note by letter steps and semitones (e.g. written -> concert: down a 9th = letter -1, -14)
  function transposeSp(sp, letterSteps, semis) {
    const midi = sp.midi + semis, letter = mod(sp.letter + letterSteps, 7);
    const acc = mod(mod(midi, 12) - LETTER_PC[letter] + 6, 12) - 6;
    return Math.abs(acc) <= 1 ? { letter, acc, midi } : defaultSpell(midi);
  }
  const nameToSp = (n, midi) => ({ letter: LETTERS.indexOf(n[0]), acc: n.length > 1 ? (n[1] === '♯' ? 1 : -1) : 0, midi });
  // spell a midi note in a key; non-scale notes fall back to sharps/flats to suit the key.
  // Chromatic: sharps going up and flats coming down (hint), or all sharps / all flats.
  function spellIn(midi, k, hint) {
    const pc = mod(midi, 12);
    if (k.mode === 'chrom' && !derivedName(k)) {
      const pref = state.chromSpell === 'auto' ? (hint || (k.acc < 0 ? 'flat' : 'sharp')) : state.chromSpell;
      return nameToSp((pref === 'flat' ? FLAT : SHARP)[pc], midi);
    }
    const m = exSpelling(k);
    if (m.has(pc)) return { ...m.get(pc), midi };
    const names = sigCount(k) < 0 || (openKey(k) && k.acc < 0) ? FLAT : SHARP;
    return nameToSp(names[pc], midi);
  }
  function defaultSpell(midi) { return nameToSp(pcName(midi), midi); }
  const writtenSpell = (w, hint) => (state.key ? spellIn(w, state.key, hint) : defaultSpell(w));
  const concertSpell = (w, hint) => (state.key ? spellIn(w + TRANSPOSE, concertKey(state.key), hint) : defaultSpell(w + TRANSPOSE));
  const rootPcOf = (k) => mod(LETTER_PC[k.letter] + k.acc, 12);

  // ----- Start on (play the parent scale from a chosen degree) -----
  const DEG_ORD = ['1st', '2nd', '3rd', '4th', '5th', '6th', '7th'];
  const MAJOR_MODE_CYCLE = [
    { id: 'major', short: 'Major', label: 'Major' },
    { id: 'dorian', short: 'Dorian', label: 'Dorian' },
    { id: 'phrygian', short: 'Phrygian', label: 'Phrygian' },
    { id: 'lydian', short: 'Lydian', label: 'Lydian' },
    { id: 'mixo', short: 'Mixolydian', label: 'Mixolydian' },
    { id: 'aeolian', short: 'Aeolian', label: 'Aeolian (natural minor)' },
    { id: 'locrian', short: 'Locrian', label: 'Locrian' },
  ];
  const MELODIC_MINOR_CYCLE = [
    { short: 'Melodic minor', label: 'Melodic minor' },
    { short: 'Dorian ♭2', label: 'Dorian ♭2' },
    { short: 'Lydian augmented', label: 'Lydian augmented' },
    { short: 'Lydian dominant', label: 'Lydian dominant' },
    { short: 'Mixolydian ♭6', label: 'Mixolydian ♭6' },
    { short: 'Locrian ♮2', label: 'Locrian ♮2' },
    { short: 'Altered', label: 'Altered (super Locrian)' },
  ];
  const HARMONIC_MINOR_CYCLE = [
    { short: 'Harmonic minor', label: 'Harmonic minor' },
    { short: 'Locrian ♮6', label: 'Locrian ♮6' },
    { short: 'Ionian ♯5', label: 'Ionian ♯5' },
    { short: 'Dorian ♯4', label: 'Dorian ♯4' },
    { short: 'Phrygian dominant', label: 'Phrygian dominant' },
    { short: 'Lydian ♯2', label: 'Lydian ♯2' },
    { short: 'Ultra Locrian', label: 'Ultra Locrian' },
  ];
  // Where this scale sits in the major-mode cycle (so Start on can name the remaining modes).
  const MODE_CYCLE_POS = { major: 0, dorian: 1, phrygian: 2, lydian: 3, mixo: 4, aeolian: 5, locrian: 6, minor: 5 };
  // How each mode alters the root's own major scale (parallel modes).
  const ALTER_FROM_MAJOR = {
    major: [],
    dorian: ['♭3', '♭7'],
    phrygian: ['♭2', '♭3', '♭6', '♭7'],
    lydian: ['♯4'],
    mixo: ['♭7'],
    aeolian: ['♭3', '♭6', '♭7'],
    locrian: ['♭2', '♭3', '♭5', '♭6', '♭7'],
  };
  const MAJOR_DEG_PC = { 1: 0, 2: 2, 3: 4, 4: 5, 5: 7, 6: 9, 7: 11 };
  function alterList(mode) {
    if (mode === 'minor') {
      const f = state.minorForm;
      if (f === 'harmonic') return ['♭3', '♭6'];
      if (f === 'melodic') return ['♭3'];
      if (f === 'dorian') return ['♭3', '♭7'];
      return ['♭3', '♭6', '♭7'];
    }
    return ALTER_FROM_MAJOR[mode] || [];
  }
  function degreeAlterations(k) {
    if (!k || !alterList(k.mode).length) return {};
    const root = rootPcOf({ letter: k.letter, acc: k.acc, mode: 'major' });
    const out = {};
    alterList(k.mode).forEach((lab) => {
      const m = lab.match(/([♭♯])([1-7])/);
      if (!m) return;
      const pc = mod(root + MAJOR_DEG_PC[+m[2]] + (m[1] === '♭' ? -1 : 1), 12);
      out[pc] = lab;
    });
    return out;
  }
  function alterSubtitle(k) {
    if (!k) return '';
    const al = alterList(k.mode);
    if (!al.length) return '';
    const root = (tonicLabel(k) || tonicName(k)) + ' major';
    if (al.length === 1) return root + ' with ' + al[0];
    if (al.length === 2) return root + ' with ' + al[0] + ' and\u00a0' + al[1];
    return root + ' with ' + al.slice(0, -1).join(', ') + ' and ' + al[al.length - 1];
  }
  function scaleDegrees(k) {
    if (!k) return [];
    return [...scaleSpelling(k).entries()].map(([pc, v]) => ({ letter: v.letter, acc: v.acc, pc }));
  }
  function startOnCycle(k) {
    if (!k) return [];
    if (k.mode === 'minor' && state.minorForm === 'melodic') return MELODIC_MINOR_CYCLE;
    if (k.mode === 'minor' && state.minorForm === 'harmonic') return HARMONIC_MINOR_CYCLE;
    const pos = MODE_CYCLE_POS[k.mode];
    if (pos != null) {
      const n = scaleDegrees(k).length || 7;
      return Array.from({ length: n }, (_, i) => MAJOR_MODE_CYCLE[(pos + i) % 7]);
    }
    const n = scaleDegrees(k).length;
    return Array.from({ length: n }, (_, i) => ({ short: (DEG_ORD[i] || ((i + 1) + 'th')) + ' degree', label: (DEG_ORD[i] || ((i + 1) + 'th')) + ' degree' }));
  }
  function startOnInfoFor(k, deg) {
    if (!k || !(deg >= 2)) return null;
    const degs = scaleDegrees(k);
    if (degs.length < 2) return null;
    const i = Math.min(deg, degs.length) - 1;
    const d = degs[i];
    const cycle = startOnCycle(k);
    const nm = cycle[i] || { short: (DEG_ORD[i] || ((i + 1) + 'th')) + ' degree', label: (DEG_ORD[i] || ((i + 1) + 'th')) + ' degree' };
    const fromName = tonicName({ letter: d.letter, acc: d.acc, mode: 'major' });
    const modeShort = nm.short || nm.label;
    const modeTitle = fromName + ' ' + modeShort; // "D Dorian" stays on one line; the mode's own root, never the parent key
    const modeKey = { letter: d.letter, acc: d.acc, mode: nm.id || k.mode };
    return {
      i, deg: d, nm, modeKey, fromName, modeShort, modeTitle,
      parentTitle: scaleTitle(k),
      title: modeTitle,
      headingLine: 'starting on ' + fromName + ' · ' + modeTitle,
      badge: modeTitle,
    };
  }
  function startOnInfo() {
    return startOnInfoFor(state.key, state.startDeg);
  }
  function setStartDeg(deg, opts) {
    opts = opts || {};
    const n = Math.max(1, Math.min(7, Math.round(+deg || 1)));
    state.startDeg = n;
    if (opts.user) state.startDegUser = n >= 2;
    try {
      localStorage.setItem('saxStudio.startDeg', String(state.startDeg));
      localStorage.setItem('saxStudio.startDegUser', state.startDegUser ? '1' : '0');
    } catch (e) { /* storage blocked */ }
    if (typeof fillStartOn === 'function') fillStartOn();
    if (window.__spl && typeof window.__spl.render === 'function') window.__spl.render();
    if (window.__keyWheel && typeof window.__keyWheel.render === 'function') window.__keyWheel.render();
  }
  function startOnPc() {
    const info = startOnInfo();
    return info ? info.deg.pc : (state.key ? rootPcOf(state.key) : 0);
  }
  function notesFromStart(u) {
    if (!(state.startDeg >= 2) || !u || !u.length) return u;
    const pc = startOnPc();
    const i0 = u.findIndex((m) => mod(m, 12) === pc);
    return i0 > 0 ? u.slice(i0) : u;
  }
  function fillStartOn() {
    const sel = $('startOnPick'); if (!sel) return;
    const k = state.key;
    const lab = sel.previousElementSibling;
    const wrap = sel.closest('.pb-mode');
    if (state.modeEvery && !state.modesOfKey && state.mode === 'scales') {
      sel.hidden = false;
      if (lab && lab.htmlFor === 'startOnPick') lab.hidden = false;
      if (wrap) wrap.hidden = false;
      const html = MAJOR_MODE_CYCLE.map((nm) => {
        const label = nm.id === 'major' ? 'Major' : (nm.short || nm.label);
        return '<option value="' + nm.id + '">' + label + '</option>';
      }).join('');
      if (sel.innerHTML !== html) sel.innerHTML = html;
      const cur = alterList(state.modeEveryId).length || state.modeEveryId === 'major' ? (state.modeEveryId || 'dorian') : 'dorian';
      if (sel.value !== cur) sel.value = cur;
      return;
    }
    const stepOk = !state.scaleStep || state.scaleStep === 5 || state.modesOfKey || state.modeEvery;
    const show = !!(stepOk && k && state.mode === 'scales' && scaleDegrees(k).length >= 2 && k.mode !== 'chrom');
    sel.hidden = !show;
    if (lab && lab.htmlFor === 'startOnPick') lab.hidden = !show;
    if (wrap) wrap.hidden = !show;
    if (!show) return;
    const cycle = startOnCycle(k);
    const degs = scaleDegrees(k);
    const parentNm = (k.mode === 'major') ? (tonicLabel(k) + ' major') : scaleTitle(k);
    const html = cycle.map((nm, i) => {
      const d = degs[i];
      const tonic = d ? tonicName({ letter: d.letter, acc: d.acc, mode: 'major' }) : '';
      const label = (i === 0)
        ? (parentNm + (tonic ? ' (from ' + tonic + ')' : ''))
        : (tonic ? (tonic + ' ' + (nm.short || nm.label)) : (nm.short || nm.label));
      return `<option value="${i + 1}">${label}</option>`;
    }).join('');
    if (sel.innerHTML !== html) sel.innerHTML = html;
    const max = cycle.length || 1;
    if (state.startDeg > max) state.startDeg = 1;
    if (sel.value !== String(state.startDeg)) sel.value = String(state.startDeg);
  }

  let seqCache = null, seqCacheKey = '';
  function scaleSequence() {
    const ck0 = JSON.stringify([state.key, formOf(state.key), state.pattern, state.upDown, state.altissimo, state.loopMode, state.startRoot, state.startDeg]);
    if (seqCache && ck0 === seqCacheKey) return seqCache;
    const sq = rawScaleSequence();
    seqCache = state.startRoot ? rootStart(sq, curPattern().cell ? (state.key.mode === 'chrom' && curPattern().chromCell ? curPattern().chromCell : curPattern().cell).length : state.pattern === 'thirds' ? 2 : 1) : sq;
    seqCacheKey = ck0;
    return seqCache;
  }
  // "Start on root note": begin on the first group that starts on the root (the lowest root in range).
  // A continuous cycle is rotated; a one-pass exercise drops the run-up below the root (those notes still
  // come on the way down), so the stave, loops, reverse and back-and-forth all use the new order.
  function rootStart(sq, groupLen) {
    const all = sq.all, rootPc = startOnPc(), upLen = sq.up.length;
    let k = -1;
    for (let i = 0; i < (sq.cyclic ? all.length : upLen); i += groupLen) if (mod(all[i], 12) === rootPc) { k = i; break; }
    if (k <= 0) return sq;
    const rot = (a) => (a ? (sq.cyclic ? a.slice(k).concat(a.slice(0, k)) : a.slice(k)) : a);
    const na = rot(all);
    na.dirs = rot(all.dirs); na.grace = rot(all.grace); na.spell = rot(all.spell);
    const nUp = Math.max(1, upLen - k);
    na.zL = all.zL; na.zUp = nUp; na.zCyc = all.zCyc; na.zOff = k % (all.zL || 1);
    return { ...sq, all: na, up: na.slice(0, nUp), down: na.slice(nUp), rootStart: k, groupEnd: sq.groupEnd != null ? (sq.cyclic ? na.length : Math.max(0, sq.groupEnd - k)) : sq.groupEnd };
  }
  // After falling thirds or fourths reach the bottom of the horn, keep the same rising interval
  // back to the lowest key note when that lands on it. Only walk the scale when a further pair
  // would shoot past the key note (C major ends D–B, C; D major ends D–B, C♯–D).
  function closeToTonic(u, out, span) {
    if (!out.length || !u || !u.length) return out;
    const rootPc = startOnPc();
    if (mod(out[out.length - 1], 12) === rootPc) return out;
    let t = -1;
    for (let i = 0; i < u.length; i++) if (mod(u[i], 12) === rootPc) { t = i; break; }
    if (t < 0) return out;
    let li = u.lastIndexOf(out[out.length - 1]);
    if (li < 0) { li = -1; for (let i = 0; i < u.length; i++) if (u[i] <= out[out.length - 1]) li = i; }
    for (let i = li + 1; i < t; i++) {
      if (i + span >= u.length) break;
      if (u[i + span] > u[t]) break;
      if (u[i] === out[out.length - 1]) continue;
      out.push(u[i], u[i + span]);
      if (mod(u[i], 12) === rootPc || mod(u[i + span], 12) === rootPc) return out;
    }
    if (mod(out[out.length - 1], 12) !== rootPc) {
      let j = u.lastIndexOf(out[out.length - 1]);
      if (j < 0) j = li;
      const dir = Math.sign(t - j);
      if (dir) for (let k = j + dir; k >= 0 && k < u.length; k += dir) {
        if (u[k] !== out[out.length - 1]) out.push(u[k]);
        if (k === t) break;
      }
    }
    return out;
  }
  function rawScaleSequence() {
    // Written midi numbers. Straight: lowest scale note -> highest -> back down -> up to the nearest root.
    // Thirds: 1-3, 2-4, 3-5 … up; 8-6, 7-5 … down; then in the same pattern (or a short scale close) to the key note.
    const ck = JSON.stringify([state.key, formOf(state.key), state.pattern, state.upDown, state.altissimo, state.loopMode, state.startRoot, state.startDeg]);
    if (seqCache && ck === seqCacheKey) return seqCache;
    const P = curPattern();
    if (P.cell) { seqCache = patternSequence(P); seqCacheKey = ck; return seqCache; }
    const g = state.key.mode === 'chrom' ? 3 : 2;    // thirds: scale steps apart (chromatic: a minor third)
    if (seqCache && ck === seqCacheKey) return seqCache;
    const u = notesFromStart(exerciseNotes());
    const n = u.length;
    const r = u.findIndex((m) => mod(m, 12) === startOnPc());
    const tail = r > 0 ? u.slice(1, r + 1) : [];
    let up, down, thirdsEnd = null;
    if (state.loopMode === 'cont') {
      // Continuous: one seamless cycle with no root tail; the last note leads straight back into the first.
      if (state.pattern === 'thirds') {
        // Top (kept): last rising pair ends on the highest note; the first falling pair starts a step below, so the peak is not repeated.
        // Bottom (v29): last falling pair ends on the lowest note; the rise restarts a step above, so the floor is not repeated
        // (in C: … D–B | C–E). The leftover lowest note is only heard as the end of the last falling third.
        up = []; for (let i = 1; i + g < n; i++) up.push(u[i], u[i + g]);
        down = []; for (let j = n - 2; j >= g; j--) down.push(u[j], u[j - g]);
      } else {
        // up to the top, down to the note above the lowest, then wrap to the lowest
        up = u.slice();
        down = u.slice(1, -1).reverse();
      }
      seqCache = finishSeq({ notes: u, up, down, all: up.concat(down), cyclic: true }, null, null, state.pattern === 'thirds' ? 2 : 1);
      seqCacheKey = ck;
      return seqCache;
    }
    if (state.pattern === 'thirds') {
      up = []; for (let i = 0; i + g < n; i++) up.push(u[i], u[i + g]);
      down = [];
      // the ascent ends on the top note, so the descent starts a step below it (7-5, 6-4 …) – no repeated pitch
      if (state.upDown) { for (let j = n - 2; j >= g; j--) down.push(u[j], u[j - g]); thirdsEnd = up.length + down.length; closeToTonic(u, down, g); }
      else thirdsEnd = up.length;
    } else {
      up = u.slice();
      down = state.upDown ? u.slice(0, -1).reverse().concat(tail) : [];
    }
    seqCache = finishSeq({ notes: u, up, down, all: up.concat(down), groupEnd: thirdsEnd }, null, null, state.pattern === 'thirds' ? 2 : 1);
    seqCacheKey = ck;
    return seqCache;
  }
  // per-note direction (+1 up / -1 down; chromatic spelling) and grace notes travel with the pitch array
  function finishSeq(sq, dirs = null, grace = null, groupLen = 1) {
    sq.all.dirs = dirs || sq.all.map((_, i) => (i < sq.up.length ? 1 : -1));
    if (!dirs && !sq.cyclic) {       // the climb back to the root after the descent goes up again
      for (let i = sq.all.length - 1; i > sq.up.length && sq.all[i] > sq.all[i - 1]; i--) sq.all.dirs[i] = 1;
    }
    sq.all.grace = grace;
    sq.groupLen = groupLen;
    sq.all.zL = groupLen; sq.all.zUp = sq.up.length; sq.all.zCyc = !!sq.cyclic;   // v30: pattern-group length travels with the notes (zone loops)
    sq.all.spell = null;
    // chromatic leaps (thirds, fourths …) are spelt as real intervals from the group's first note
    // (C–E♭ not C–D♯; A♯–C♯), the first note following "sharps up, flats down"
    if (state.key.mode === 'chrom' && state.chromSpell === 'auto' && groupLen > 1) {
      const STEPS_FOR = { 3: 2, 4: 2, 5: 3, 7: 4, 8: 5, 9: 5 };
      sq.all.spell = sq.all.map((m, i) => {
        const g0 = i - (i % groupLen), f = sq.all[g0], d = m - f;
        if (i === g0 || !(Math.abs(d) in STEPS_FOR)) return null;
        const fs = spellIn(f, state.key, sq.all.dirs[g0] > 0 ? 'sharp' : 'flat');
        const letter = mod(fs.letter + Math.sign(d) * STEPS_FOR[Math.abs(d)], 7);
        const acc = mod(mod(m, 12) - LETTER_PC[letter] + 6, 12) - 6;
        return Math.abs(acc) <= 1 ? { letter, acc } : null;
      });
    }
    return sq;
  }
  function exerciseNotes() {
    const pcs = new Set(exSpelling(state.key).keys());
    const u = [];
    for (let m = LOW; m <= topWritten(); m++) if (pcs.has(mod(m, 12))) u.push(m);
    return u;
  }
  // Generic pattern: the cell is applied from every step of the scale going up, then mirrored coming down.
  // A group whose first note would repeat the previous pitch is skipped, so no pitch sounds twice in a row and
  // the groups stay whole (in time with the rhythm). Ends by stepping to the nearest root.
  function patternSequence(P) {
    const u = notesFromStart(exerciseNotes()), n = u.length;
    const cell = state.key.mode === 'chrom' && P.chromCell ? P.chromCell : P.cell;
    const deg = (c) => (Array.isArray(c) ? c[0] : c), semi = (c) => (Array.isArray(c) ? c[1] : 0);
    const mx = Math.max(...cell.map(deg)), mn = Math.min(0, ...cell.map(deg)), step = P.step || 1;
    const out = [], dirs = [];
    const push = (grp, d) => {
      if (out.length && grp[0] === out[out.length - 1]) return false;
      grp.forEach((m) => { out.push(m); dirs.push(d); }); return true;
    };
    const cont = state.loopMode === 'cont';
    const riseFrom = (cont && state.pattern === 'fourths') ? 1 : -mn;   // v29: fourths continuous restarts a step above the lowest, like the top
    for (let i = riseFrom; i + mx < n; i += step) push(cell.map((c) => u[i + deg(c)] + semi(c)), 1);
    const upLen = out.length;
    let gEnd = out.length;
    if (state.upDown || cont) {
      const downGroups = [];
      if (P.mirror === false) for (let i = n - 1 - mx; i + mn >= 0; i -= step) downGroups.push(cell.map((c) => u[i + deg(c)] + semi(c)));
      else for (let i = n - 1 + mn; i - mx >= 0; i -= step) downGroups.push(cell.map((c) => u[i - deg(c)] - semi(c)));
      // Continuous: the cycle must not end with the group it starts with, nor on the pitch it starts on.
      // Fourths (v29): keep the last falling fourth, which ends on the lowest note; the rise already starts a step above.
      const first = out.slice(0, cell.length).join();
      const keepFloor = state.pattern === 'fourths';
      while (cont && !keepFloor && downGroups.length > 1 && (downGroups[downGroups.length - 1].join() === first || downGroups[downGroups.length - 1].slice(-1)[0] === out[0])) downGroups.pop();
      downGroups.forEach((g) => push(g, -1));
      gEnd = out.length;
      if (!cont) {
        if (state.pattern === 'fourths') {
          const before = out.length;
          closeToTonic(u, out, mx);
          for (let i = before; i < out.length; i++) dirs.push(out[i] >= (out[i - 1] || out[i]) ? 1 : -1);
        }
        else {
        // step to the nearest root
        const rootPc = startOnPc();
        let li = u.indexOf(out[out.length - 1]);
        if (li < 0) li = u.findIndex((m) => m >= out[out.length - 1]);
        if (mod(out[out.length - 1], 12) !== rootPc && li >= 0) {
          let up = li, dn = li;
          while (up < n && mod(u[up], 12) !== rootPc) up++;
          while (dn >= 0 && mod(u[dn], 12) !== rootPc) dn--;
          const target = dn < 0 || (up < n && up - li <= li - dn) ? up : dn;
          if (target >= 0 && target < n) for (let j = li + Math.sign(target - li); ; j += Math.sign(target - li)) {
            if (u[j] !== out[out.length - 1]) { out.push(u[j]); dirs.push(Math.sign(target - li)); }
            if (j === target) break;
          }
        }
        }
      }
    }
    let grace = null;
    if (P.grace) {
      const rootPc = startOnPc();
      grace = out.map((m) => { const g = P.grace[mod(m - rootPc, 12)]; return g === undefined ? null : m + g; });
    }
    const sq = { notes: u, up: out.slice(0, upLen), down: out.slice(upLen), all: out, cyclic: cont, groupEnd: gEnd };
    return finishSeq(sq, dirs, grace, cell.length);
  }
  // ---------- v16: a pattern drawn on the plain scale ----------
  // The stave keeps the plain scale (up and back down, crotchets). The pattern that is played is mapped note by
  // note onto it, and a bracket joins the notes of the current group. Playback still uses the pattern's own sequence.
  let ovCache = null, ovCacheKey = '';
  function plainSequence() {
    const P = curPattern();
    const P2 = { ...P, cell: [0], chromCell: null, step: 1, grace: null, mirror: true };
    const sq = patternSequence(P2);
    return state.startRoot ? rootStart(sq, 1) : sq;
  }
  function patternOverlay() {
    if (state.mode !== 'scales' || !state.key || state.pattern === 'straight' || state.patFull) return null;
    const ck = JSON.stringify([state.key, formOf(state.key), state.pattern, state.upDown, state.altissimo, state.loopMode, state.startRoot, state.startDeg, state.chromSpell]);
    if (ovCacheKey === ck) return ovCache;
    ovCacheKey = ck; ovCache = null;
    const pa = scaleSequence(), L = pa.groupLen || 1;
    if (L < 2) return null;
    const pl = plainSequence();
    const gEnd = pa.groupEnd != null ? pa.groupEnd : pa.all.length;
    let ts = pl.all.length;
    if (!pl.cyclic) while (ts - 1 >= pl.up.length && pl.all.dirs[ts - 1] === 1 && ts - 1 > pl.up.length - 1) ts--;
    if (ts < pl.up.length) ts = pl.up.length;
    const find = (m, lo, hi) => { for (let j = lo; j < hi; j++) if (pl.all[j] === m) return j; return -1; };
    const map = [];
    for (let i = 0; i < pa.all.length; i++) {
      const m = pa.all[i];
      let j;
      if (i >= gEnd && !pa.cyclic) j = find(m, ts, pl.all.length);
      else if (i < pa.up.length) j = find(m, 0, pl.up.length);
      else j = find(m, pl.up.length, ts);
      if (j < 0) j = find(m, 0, pl.all.length);
      if (j < 0) return null;                   // the pattern uses a note the plain scale does not have: show it in full
      map.push(j);
    }
    ovCache = { map, L, groupEnd: gEnd, pl, n: pa.all.length };
    return ovCache;
  }
  // plain-scale note (display index) -> where to start or end a loop in the pattern
  function ovLoopIndex(ov, j, which) {
    let first = -1, last = -1;
    ov.map.forEach((d, i) => { if (d === j) { if (first < 0) first = i; last = i; } });
    if (first < 0) return null;
    if (which === 'start') return first < ov.groupEnd ? Math.floor(first / ov.L) * ov.L : first;
    return last < ov.groupEnd ? Math.min(ov.groupEnd - 1, Math.floor(last / ov.L) * ov.L + ov.L - 1) : last;
  }
  function drawPatternGroup() {
    // Colour the notes of the current pattern group on the plain scale; the sounding note stays red.
    const svg = $('stave') && $('stave').querySelector('svg'); if (!svg) return;
    const ov = patternOverlay();
    const playing = state.playKey !== null && state.playKey !== undefined;
    let i = playing ? parseInt(state.playKey, 10) : 0; if (!(i >= 0)) i = 0;
    // the tint only changes when the group changes (every few notes), so skip the measuring and redrawing in between
    const sig = ov ? [staveGen, ovCacheKey, playing, Math.floor(i / ov.L), i >= ov.groupEnd].join('|') : staveGen + '|none';
    if (sig === patSig && svg === patSvg) return;
    patSig = sig; patSvg = svg;
    svg.querySelectorAll('.pat-band').forEach((n) => n.remove());
    staveNoteEls.forEach((n) => { if (n.el) n.el.classList.remove('pat-group', 'faint'); });
    if (!ov) return;
    if (i >= ov.groupEnd) return;                 // the closing steps back to the root have no group tint
    const a = Math.floor(i / ov.L) * ov.L, NS = 'http://www.w3.org/2000/svg';
    const byLine = new Map();
    for (let k = a; k < Math.min(a + ov.L, ov.groupEnd); k++) {
      const n = staveNoteEls.find((x) => x.el && x.seqIndex === ov.map[k]); if (!n) continue;
      n.el.classList.add('pat-group');
      if (!playing) n.el.classList.add('faint');
      const head = n.el.querySelector('.vf-notehead') || n.el, bb = head.getBBox();
      const arr = byLine.get(n.line) || []; arr.push({ x: bb.x, x2: bb.x + bb.width, y: bb.y, y2: bb.y + bb.height }); byLine.set(n.line, arr);
    }
    byLine.forEach((pts) => {
      const x1 = Math.min(...pts.map((q) => q.x)) - 6, x2 = Math.max(...pts.map((q) => q.x2)) + 6;
      const y1 = Math.min(...pts.map((q) => q.y)) - 5, y2 = Math.max(...pts.map((q) => q.y2)) + 5;
      const r = document.createElementNS(NS, 'rect');
      r.setAttribute('class', 'pat-band' + (playing ? '' : ' faint'));
      r.setAttribute('x', x1); r.setAttribute('y', y1);
      r.setAttribute('width', Math.max(8, x2 - x1)); r.setAttribute('height', Math.max(8, y2 - y1));
      r.setAttribute('rx', 6);
      const first = svg.querySelector('.vf-stavenote');
      svg.insertBefore(r, first || svg.firstChild);
    });
  }
  function chromaticSequence() {
    const up = [];
    for (let m = LOW; m <= topWritten(); m++) up.push(m);
    if (state.loopMode === 'cont') return up.concat(up.slice(1, -1).reverse());
    return up.concat(state.upDown ? up.slice(0, -1).reverse() : []);
  }

  // ---------- notation ----------
  let staveNoteEls = [];   // [{ el, seqIndex, midi, line }]
  let staveGen = 0;        // bumps every time the stave is redrawn, so per-note highlighting can skip work that cannot have changed
  let patSig = '', patSvg = null, alterSig = '', alterSvg = null;
  let lineBoxes = [];      // per system: { y1, y2 } in drawing units
  let lastWidth = 0, lastHeight = 0;

  let concertSteps = -1;
  function drawStave() {
    if (state.mode === 'chords' && !state.drill) {
      bindChordBoard();
      renderChordBoard();
    }
    if (state.mode === 'prog') { bindProgBoard(); renderProgBoard(); } else if ($('progListCard')) $('progListCard').hidden = true;
    const el = $('stave');
    el.innerHTML = '';
    staveNoteEls = []; lineBoxes = []; staveGen++;
    lastWidth = el.clientWidth; lastHeight = el.clientHeight;
    // concert spelling follows the concert key's letter (written D♭ major sounds as concert B major, not C♭)
    const dk = state.mode === 'scales' ? state.key : state.mode === 'prog' ? progKeySp() : state.drill ? (() => { const sc = buildScore(); return sc.pages[Math.min(state.drillPage || 0, sc.pages.length - 1)].key; })() : null;
    concertSteps = dk && !openKey(dk) ? mod(concertKey(dk).letter - dk.letter + 3, 7) - 3 : -1;
    if (state.mode !== 'scales') drawScore(el); else if (state.key) drawScale(el); else drawSingle(el);
    markStave();
    if (state.mode !== 'scales' && litBar >= 0) markBar(litBar);
    drawLoopOverlay();
    updateStaveTitle();
  }
  // ---- the title to the left of the stave, like a track title on the sleeve ----
  // Scales: the scale's name (written, or concert in concert view) with the other pitch underneath.
  // Chords: the chord symbol in jazz shorthand. Progressions: the chord now playing (live) and the tune's name.
  const JAZZ_SYM = { m7b5: 'ø7', dim7: '°7', dim: '°', mMaj7: 'm(maj7)' };
  const jazzSym = (root, q, bass) => spName(root) + (JAZZ_SYM[q] !== undefined ? JAZZ_SYM[q] : QUAL[q].sym) + (bass ? '/' + spName(bass) : '');
  function scaleTitle(k) {
    const r = tonicName(k), f = formOf(k);
    if (k.mode === 'major') return r + ' major';
    if (k.mode === 'minor') return r + (f === 'harmonic' ? ' harmonic minor' : f === 'melodic' ? ' melodic minor' : f === 'dorian' ? ' Dorian minor' : ' minor');
    if (k.mode === 'dim') return r + ' dim (' + (f === 'hw' ? 'H–W' : 'W–H') + ')';
    if (k.mode === 'chrom') return 'Chromatic from ' + r;
    return r + ' ' + modeInfo(k).name;
  }
  let titleNext = null, titleChord = null, titleMark = null;
  function updateStaveTitle() {
    const T = $('staveTitle'); if (!T) return;
    const concert = state.view === 'concert';
    let kicker = '', big = '', sub = '';
    if (state.mode === 'scales') {
      if (titleNext) { kicker = 'Next'; big = titleNext; sub = 'get ready'; }
      else if (!state.key) { kicker = 'Single note'; big = spelledName(writtenSpell(state.current), false); sub = 'concert ' + spelledName(concertSpell(state.current), false); }
      else {
        const parentW = scaleTitle(state.key), parentC = scaleTitle(concertKey(state.key));
        const so = state.modeEvery ? null : startOnInfo();
        kicker = state.pattern !== 'straight' ? curPattern().label : (concert ? 'Concert' : 'Scale');
        // Parallel modes: the heading is the mode (C Dorian); the subtitle says it is the root's major, altered.
        // Otherwise the key name stays the main heading; a Start-on mode is only a smaller line under it.
        big = concert ? parentC : parentW;
        const showAlter = state.modeEvery || (state.key && state.key.mode === 'minor');
        const modeLine = so ? (concert
          ? ('starting on ' + tonicName(concertKey(so.modeKey)) + ' · ' + tonicName(concertKey(so.modeKey)) + '\u00a0' + so.modeShort)
          : so.headingLine) : (showAlter ? alterSubtitle(concert ? concertKey(state.key) : state.key) : '');
        const pitchLine = (concert ? 'written ' : 'concert ') + (concert ? parentW : parentC);
        sub = modeLine ? (modeLine + '\n' + pitchLine) : pitchLine;
      }
    } else if (state.mode === 'chords' && state.drill) {
      let c = titleChord;
      if (!c) { const sc = buildScore(), pg = sc.pages[Math.min(state.drillPage || 0, sc.pages.length - 1)]; c = sc.bars[pg.a].chords[0]; }
      if (state.drill === 'diat') {
        const k = c.key, ck = concertKey(k);
        kicker = 'Key'; big = (concert ? spName(ck) : spName(k)) + 'maj'; sub = (concert ? 'written ' + spName(k) : 'concert ' + spName(ck)) + ' major';
        const P = $('drillPlay'), live = !!titleChord;
        const st0 = mod(concertKey(k).letter - k.letter + 3, 7) - 3;
        P.querySelector('.dp-k').textContent = live ? 'Now playing' : 'First chord';
        P.querySelector('.dp-big').textContent = drillSym(c.root, c.q);
        P.querySelector('.dp-rn').textContent = DIAT_RN[c.deg];
        P.querySelector('.dp-notes').textContent = `${QWORD[c.q]} · ${toneNames(c)} · concert ${jazzSym(toConcertSp(c.root, st0), c.q)} · say “${spName(c.root)} ${QWORD[c.q].replace(/ \(.*\)/, '')}” in your head`;
        P.classList.toggle('dp-live', live);
      } else {
      const dk = c.key, st = mod(concertKey(dk).letter - dk.letter + 3, 7) - 3, cr = toConcertSp(c.root, st), f = chordFn(c, state.drill);
      kicker = `${{ '36251': '3-6-2-5-1', tune: 'Autumn Leaves', horn: 'Up & down the horn' }[state.drill]} in ${keyLabel(concert ? concertKey(dk) : dk)}`;
      big = concert ? jazzSym(cr, c.q) : jazzSym(c.root, c.q); sub = `${f.rn} · ${f.fn}` + ' · ' + (concert ? 'written ' + jazzSym(c.root, c.q) : 'concert ' + jazzSym(cr, c.q));
      }
    } else if (state.mode === 'chords') {
      const root = chordRootSp(state.chordRoot), q = state.chordQual, inv = Math.min(state.chordInv, coreCount(q) - 1);
      const cr = toConcertSp(root);
      kicker = QUAL[q].label.replace(/ \(.*\)$/, '');
      big = jazzSym(concert ? cr : root, q); sub = (concert ? 'written ' + jazzSym(root, q) : 'concert ' + jazzSym(cr, q)) + (inv ? ' · ' + ['', '1st', '2nd', '3rd'][inv] + ' inversion' : '');
      if (state.chordPlay === 'inversions') { kicker = 'Inversions'; sub = (concert ? 'written ' + jazzSym(root, q) : 'concert ' + jazzSym(cr, q)) + ' · each inversion, going up' + (state.chordUpDown ? ' and back down' : ''); }
      if (state.chordPlay === 'matrix') { const n = coreCount(q); kicker = 'Inversion matrix'; sub = (n === 3 ? '6' : '24') + ' patterns · every order of the chord tones'; }
    } else {
      let c = titleChord;
      if (!c) { const sc = buildScore(), b0 = sc.bars[state.progFrom || 0] || sc.bars[0]; c = b0 && b0.chords[0]; }
      kicker = PROGS[state.prog].label;
      const dk = progKeySp(), st = dk && !openKey(dk) ? mod(concertKey(dk).letter - dk.letter + 3, 7) - 3 : -1;
      if (c) { const cr = toConcertSp(c.root, st), cb = c.bass && toConcertSp(c.bass, st); big = concert ? jazzSym(cr, c.q, cb) : jazzSym(c.root, c.q, c.bass); sub = concert ? 'concert pitch' : 'concert ' + jazzSym(cr, c.q, cb); }
      else { big = '—'; sub = ''; }
    }
    T.querySelector('.st-kicker').textContent = kicker;
    T.querySelector('.st-big').textContent = big;
    T.querySelector('.st-sub').textContent = sub;
    T.classList.toggle('st-next', !!titleNext && state.mode === 'scales');
    T.classList.toggle('st-long', big.length > 9);
    T.classList.toggle('st-drill', state.mode === 'chords' && !!state.drill);
    const hint = $('ionianHint');
    if (hint) {
      const soNow = (state.mode === 'scales' && state.key && !state.modeEvery) ? startOnInfo() : null;
      const plainMajor = state.mode === 'scales' && !!state.key && state.key.mode === 'major' && !titleNext && !soNow;
      if (hint.hidden === plainMajor) hint.hidden = !plainMajor;
    }
    const hb = $('progHelpBtn'); if (hb) { const v = !(state.mode === 'chords' && state.drill); if (hb.hidden !== v) hb.hidden = v; }
    updateProgExplain();
  }

  function drawSingle(el) {
    const w = state.current;
    const showConcert = state.view === 'concert';
    const m = showConcert ? w + TRANSPOSE : w;
    const renderer = new VF.Renderer(el, VF.Renderer.Backends.SVG);
    const S = 1.6, width = 300;
    if (!showConcert) {
      renderer.resize(width * S, 200 * S);
      const ctx = renderer.getContext(); ctx.scale(S, S);
      const stave = new VF.Stave(20, 55, width - 40);
      stave.addClef('treble').setContext(ctx).draw();
      singleNote(ctx, stave, 'treble', defaultSpell(m), w);
      $('staveCaption').textContent = 'Single note · written pitch for tenor sax · treble clef';
    } else {
      renderer.resize(width * S, 230 * S);
      const ctx = renderer.getContext(); ctx.scale(S, S);
      const treble = new VF.Stave(40, 20, width - 60);
      const bass = new VF.Stave(40, 120, width - 60);
      treble.addClef('treble').setContext(ctx).draw();
      bass.addClef('bass').setContext(ctx).draw();
      connect(ctx, treble, bass);
      if (m >= 60) singleNote(ctx, treble, 'treble', defaultSpell(m), w); else singleNote(ctx, bass, 'bass', defaultSpell(m), w);
      $('staveCaption').textContent = 'Single note · concert pitch (what actually sounds) · grand stave';
    }
  }
  function singleNote(ctx, stave, clef, sp, w) {
    const note = makeNote(sp, clef, 'w', sp.acc !== 0 ? sp.acc : null);
    VF.Formatter.FormatAndDraw(ctx, stave, [note]);
    staveNoteEls.push({ el: note.getSVGElement(), seqIndex: null, midi: w });
  }
  function connect(ctx, a, b) {
    new VF.StaveConnector(a, b).setType('brace').setContext(ctx).draw();
    new VF.StaveConnector(a, b).setType('singleLeft').setContext(ctx).draw();
  }
  function makeNote(sp, clef, dur, showAcc) {
    const key = `${LETTERS[sp.letter].toLowerCase()}/${spellOct(sp)}`;
    const note = new VF.StaveNote({ clef, keys: [key], duration: dur, auto_stem: true });
    if (showAcc !== null && showAcc !== undefined) note.addModifier(new VF.Accidental(ACC_VF[showAcc]), 0);
    return note;
  }

  // ---------- rhythm helpers ----------
  function rhythmOf() {
    const key = state.rhythm === 'auto' ? (curPattern().rhythm || 'crotchets') : state.rhythm;
    return [key, RHYTHMS[key]];
  }
  function cellSlots(R) {
    // [{ off, dur }] in beats; swing moves the second quaver later (ratio = first quaver's share of the beat)
    if (R.swing) { const r = state.swing / 100; return [{ off: 0, dur: r }, { off: r, dur: 1 - r }]; }
    let off = 0;
    return R.cell.map((d) => { const o = { off, dur: d }; off += d; return o; });
  }
  const isAccent = (rk, beat, j) => (rk === 'crotchets' ? beat % 2 === 1 : j > 0);   // off-beats (2 & 4 for crotchets)
  // v36: beat accents. Eight eighth-note places in a bar: 1 & 2 & 3 & 4 & (index 0..7).
  const ACCENT_KEY = 'saxStudio.beatAccents';
  const ACCENT_PLACES = ['1', '&', '2', '&', '3', '&', '4', '&'];
  const ACCENT_PRESETS = [
    ['none', 'None', []], ['backbeat', 'Backbeat 2 & 4', [2, 6]], ['offbeats', 'Off-beats', [1, 3, 5, 7]],
    ['downbeat', 'Downbeat 1', [0]], ['charleston', 'Charleston', [0, 3]],
  ];
  const ACCENT_TIPS = { none: 'No accents', backbeat: 'Accent beats 2 and 4', offbeats: 'Accent the "and" of each beat', downbeat: 'Accent beat 1', charleston: 'Accent beat 1 and the "and" of 2' };
  state.beatAccents = [false, false, false, false, false, false, false, false];
  try {
    const sv = JSON.parse(localStorage.getItem(ACCENT_KEY) || 'null');
    if (Array.isArray(sv) && sv.length === 8) state.beatAccents = sv.map(Boolean);
  } catch (e) { /* */ }
  const accentAny = () => state.beatAccents.some(Boolean);
  const sameAccents = (list) => state.beatAccents.every((v, i) => v === list.includes(i));
  // which eighth-note place of the bar a position (in beats) falls on, or -1 for 16ths, triplets and other places
  function accentPlace(posInBar) {
    const x = ((posInBar % 4) + 4) % 4, k = Math.round(x * 2);
    return Math.abs(x * 2 - k) < 0.04 ? k % 8 : -1;
  }
  const swungRhythm = () => !!(rhythmOf()[1] && rhythmOf()[1].swing);
  // a sax note: posInCell is its offset in beats from the start of its rhythm cell (after swing), cellStart its bar position
  function saxAccentAt(posInCell, cellStart, j) {
    if (swungRhythm() && j % 2 === 1) return accentPlace(cellStart + Math.floor(posInCell + 1e-9) + 0.5);   // swung "and"
    return accentPlace(cellStart + posInCell);
  }
  function setBeatAccents(list, save = true) {
    state.beatAccents = Array.from({ length: 8 }, (_, i) => list.includes(i));
    state.accents = accentAny();
    const cb = $('accents'); if (cb) cb.checked = sameAccents([1, 3, 5, 7]);
    if (save) { try { localStorage.setItem(ACCENT_KEY, JSON.stringify(state.beatAccents)); } catch (e) { /* */ } }
    syncBeatAccentUi();
    drawStave();
  }
  function syncBeatAccentUi() {
    const grid = $('beatAccentGrid'); if (!grid) return;
    [...grid.children].forEach((b, i) => b.setAttribute('aria-pressed', state.beatAccents[i] ? 'true' : 'false'));
    const pr = ACCENT_PRESETS.find((x) => sameAccents(x[2]));
    $('beatAccentPresets').value = pr ? pr[0] : 'custom';
  }
  function buildBeatAccentUi() {
    const grid = $('beatAccentGrid'), pre = $('beatAccentPresets'); if (!grid || !pre) return;
    ACCENT_PLACES.forEach((t, i) => {
      const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.dataset.i = i;
      if (i % 2) b.classList.add('ba-and');
      const beat = Math.floor(i / 2) + 1;
      b.title = i % 2 ? `Accent the "and" of ${beat}` : `Accent beat ${beat}`;
      b.setAttribute('aria-label', b.title);
      b.addEventListener('click', () => { const on = ACCENT_PLACES.map((_, k) => state.beatAccents[k]).map((v, k) => (k === i ? !v : v)); setBeatAccents(on.map((v, k) => (v ? k : -1)).filter((k) => k >= 0)); b.blur(); });
      grid.appendChild(b);
    });
    ACCENT_PRESETS.forEach(([id, label]) => { const o = document.createElement('option'); o.value = id; o.textContent = label; o.title = ACCENT_TIPS[id]; pre.appendChild(o); });
    const custom = document.createElement('option'); custom.value = 'custom'; custom.textContent = 'Custom'; custom.hidden = true; pre.appendChild(custom);
    pre.addEventListener('change', () => { const pr = ACCENT_PRESETS.find((x) => x[0] === pre.value); if (pr) setBeatAccents(pr[2]); });
    state.accents = accentAny();
    const cb = $('accents'); if (cb) cb.checked = sameAccents([1, 3, 5, 7]);
    syncBeatAccentUi();
  }
  // extra click on the "and" of this beat, when that "and" is an accent (and the click is playing)
  // is this sax note on a chosen accent place? ev.start = position in beats from the start of the exercise
  function noteAccent(rk, ev, j) {
    const R = RHYTHMS[rk] || {};
    if (R.swing && j % 2 === 1) { const pl = accentPlace(Math.floor(ev.start + 1e-6) + 0.5); return pl >= 0 && state.beatAccents[pl]; }
    const pl = accentPlace(ev.start);
    return pl >= 0 && state.beatAccents[pl];
  }
  function andClick(clickFn, time, e, spb, swing) {
    if (!state.beatAccents[(e % 4) * 2 + 1]) return;
    const off = swing ? state.swing / 100 : 0.5;
    clickFn(time + off * spb, true);
  }
  function displayEvents(seqAll, rkOverride) {
    const [rk, R] = rkOverride ? [rkOverride, RHYTHMS[rkOverride]] : rhythmOf();
    const n = R.cell.length, reps = R.repeat || 1, span = R.span || 1;
    const offs = cellSlots(R).map((x) => x.off);
    const chromAuto = state.key && state.key.mode === 'chrom' && state.chromSpell === 'auto';
    const evs = []; let k = 0;
    const mk = (k) => { const c = Math.floor(k / n), j = k % n; const start = c * span + offs[j]; return { group: c * span, beat: c * span + Math.floor(offs[j] + 1e-9), start, j, vf: R.vf[j] }; };
    seqAll.forEach((midi, seqIndex) => {
      for (let rep = 0; rep < reps; rep++, k++) {
        const e = mk(k);
        const hint = chromAuto && seqAll.dirs ? (seqAll.dirs[seqIndex] > 0 ? 'sharp' : 'flat') : undefined;
        const grace = rep === 0 && seqAll.grace ? seqAll.grace[seqIndex] : null;
        const sp = seqAll.spell ? seqAll.spell[seqIndex] : null;
        evs.push({ seqIndex, rep, midi, ...e, hint, grace, sp, accent: state.accents && noteAccent(rk, e, e.j) });
      }
    });
    while (k % n) { evs.push({ rest: true, ...mk(k) }); k++; }
    return { evs: applyHoldLast(evs), R, rk };
  }
  const VF_BEATS = { w: 4, hd: 3, h: 2, qd: 1.5, q: 1, '8d': 0.75, '8': 0.5, '16d': 0.375, '16': 0.25 };
  const vfBeats = (vf) => VF_BEATS[vf] || 1;
  const FILL_VF = [['w', 4], ['hd', 3], ['h', 2], ['qd', 1.5], ['q', 1], ['8d', 0.75], ['8', 0.5], ['16', 0.25]];
  function partsToFill(remain) {
    const parts = [];
    let left = remain;
    for (const [vf, b] of FILL_VF) {
      while (left >= b - 1e-6) { parts.push({ vf, beats: b }); left -= b; }
    }
    return parts.length ? parts : [{ vf: 'q', beats: 1 }];
  }
  function shouldHoldLast() {
    // The stave always shows the final root held to the barline (a section loop keeps its own ending).
    // Playback holds that note only when the run actually ends, not while a key is repeating.
    return !!(state.thruHoldLast !== false && !loopRange());
  }
  // Steps along the scale from fromMidi to the nearest root (exclusive of fromMidi, inclusive of the root).
  function stepsToNearestRoot(fromMidi, u, rootPc) {
    if (fromMidi == null || !u || !u.length) return [];
    if (mod(fromMidi, 12) === rootPc) return [];
    let li = u.indexOf(fromMidi);
    if (li < 0) li = u.findIndex((m) => m >= fromMidi);
    if (li < 0) li = u.length - 1;
    let up = li, dn = li;
    while (up < u.length && mod(u[up], 12) !== rootPc) up++;
    while (dn >= 0 && mod(u[dn], 12) !== rootPc) dn--;
    const target = dn < 0 || (up < u.length && up - li <= li - dn) ? up : dn;
    const out = [];
    if (target >= 0 && target < u.length && target !== li) {
      const step = Math.sign(target - li);
      for (let j = li + step; ; j += step) {
        if (u[j] !== (out.length ? out[out.length - 1] : fromMidi)) out.push(u[j]);
        if (j === target) break;
      }
    }
    return out;
  }
  // A copy of the exercise with a short climb or descent to the root if it does not already end there.
  // Used for the stave (so every key is written ending on a held root) and when a run actually finishes.
  function endingSequence(sq) {
    if (!sq || !sq.all || !sq.all.length || !state.key) return sq;
    const rootPc = startOnPc();
    const last = sq.all[sq.all.length - 1];
    const u = sq.notes || notesFromStart(exerciseNotes());
    const tail = stepsToNearestRoot(last, u, rootPc);
    if (!tail.length) return sq;
    const all = sq.all.slice();
    const dirs = (sq.all.dirs && sq.all.dirs.slice()) || all.map((_, i) => (i < (sq.up ? sq.up.length : all.length) ? 1 : -1));
    const grace = sq.all.grace ? sq.all.grace.slice() : null;
    const spell = sq.all.spell ? sq.all.spell.slice() : null;
    tail.forEach((m) => {
      const prev = all[all.length - 1];
      all.push(m);
      dirs.push(m >= prev ? 1 : -1);
      if (grace) grace.push(null);
      if (spell) spell.push(null);
    });
    all.dirs = dirs; all.grace = grace; all.spell = spell;
    return { ...sq, all, endingTail: tail.length };
  }
  // Lengthen the last note of a scale to the barline (a semibreve if it starts on beat 1).
  // Extra length is written as one or more tied notes so the rhythms and bar lines stay correct.
  function applyHoldLast(evs) {
    if (!shouldHoldLast() || !evs.length) return evs;
    let lastI = -1;
    for (let i = evs.length - 1; i >= 0; i--) if (!evs[i].rest) { lastI = i; break; }
    if (lastI < 0) return evs;
    const last = evs[lastI];
    const start = last.start != null ? last.start : last.beat;
    const pos = ((start % 4) + 4) % 4;
    const remain = 4 - pos;
    const already = vfBeats(last.vf);
    if (remain <= already + 1e-6) return evs;
    const parts = partsToFill(remain);
    const out = evs.slice(0, lastI);
    let at = start;
    parts.forEach((part, i) => {
      out.push({
        ...last,
        vf: part.vf,
        start: at,
        beat: Math.floor(at + 1e-9),
        j: 0,
        hold: true,
        tie: parts.length > 1 ? (i === 0 ? 'start' : i === parts.length - 1 ? 'stop' : 'mid') : null,
        accent: i === 0 ? last.accent : false,
        grace: i === 0 ? last.grace : null,
      });
      at += part.beats;
    });
    const barEnd = Math.floor(start / 4) * 4 + 4;
    for (let k = lastI + 1; k < evs.length; k++) {
      if (evs[k].rest && evs[k].beat < barEnd - 1e-9) continue;
      out.push(evs[k]);
    }
    return out;
  }

  function drawScale(el) {
    drawStats.tuplets = 0; drawStats.accents = 0; drawStats.graces = 0;
    const k = state.key;
    const concert = state.view === 'concert';
    const thirds = state.pattern === 'thirds';
    const dispKey = concert ? concertKey(k) : k;
    const sigAccs = keySigAccs(dispKey);
    const ov = patternOverlay();
    const seq = ov ? ov.pl : scaleSequence();
    const shown = endingSequence(seq);
    const { evs, R, rk } = displayEvents(shown.all, ov ? 'crotchets' : null);
    const lastEv = evs.length ? evs[evs.length - 1] : null;
    const totalBeats = lastEv ? Math.max(lastEv.beat + 1, Math.ceil(((lastEv.start != null ? lastEv.start : lastEv.beat) + vfBeats(lastEv.vf) - 1e-9) / 4) * 4) : 0;
    const bars = Math.max(1, Math.ceil(totalBeats / 4));
    // In the square-sleeve layout the score is scaled to fit the stave window: choose the layout width
    // (and so the number of systems) that makes it as large as possible in the space available.
    const fitLayout = window.matchMedia && window.matchMedia('(min-width: 861px) and (min-height: 540px)').matches;
    const minGap = rk === 'crotchets' ? 28 : rk === 'semis' ? 17 : 20;  // narrowest comfortable space per note
    const alterPad = (state.modeEvery && state.key && alterList(state.key.mode).length) ? 10 : 0;
    const topPad = (concert ? 0 : (state.altissimo ? 40 : 20)) + (state.accents ? 8 : 0) + alterPad;
    const sysH = concert ? 245 : 155 + topPad;
    const linesFor = (w) => { let n = Math.min(2, bars); while (n < bars && (w - 140) / Math.ceil(evs.length / n) < minGap) n++; const bpl = Math.ceil(bars / n); return Math.ceil(bars / bpl); };
    const scaleFor = (w) => (w >= 1000 && rk === 'crotchets' ? 1.2 : 1);
    let cssW = Math.max(320, el.clientWidth);
    const boxH = el.clientHeight;
    if (fitLayout && boxH > 30) {   // v35: also on short windows (e.g. 1366×657), where the stave box can be under 80 px
      // pick the drawing width that lets the score appear largest once scaled into the stave window
      let best = -1;
      for (let w = Math.max(320, el.clientWidth); w <= 1600; w += 20) {
        const sc = scaleFor(w), fit = Math.min(el.clientWidth / w, boxH / ((linesFor(w / sc) * sysH + 30) * sc));
        if (fit > best + 0.005) { best = fit; cssW = w; }
      }
    }
    const S = scaleFor(cssW);
    const W = cssW / S;                                   // logical drawing width
    // two systems when they fit; more for dense rhythms. Lines always break at a barline.
    let lines = Math.min(2, bars);
    while (lines < bars && (W - 140) / Math.ceil(evs.length / lines) < minGap) lines++;
    const barsPerLine = Math.ceil(bars / lines);
    lines = Math.ceil(bars / barsPerLine);
    const chunks = [];
    for (let li = 0; li < lines; li++) {
      const b0 = li * barsPerLine * 4, b1 = (li + 1) * barsPerLine * 4;
      chunks.push(evs.filter((e) => e.beat >= b0 && e.beat < b1));
    }
    const renderer = new VF.Renderer(el, VF.Renderer.Backends.SVG);
    renderer.resize(cssW, (chunks.length * sysH + 30) * S);
    const ctx = renderer.getContext();
    ctx.scale(S, S);
    const x = 10, staveW = W - 20;
    const marking = R.swing ? `Swing (${state.swing}% ♪ ♪)` : '';

    chunks.forEach((chunk, li) => {
      const y = 20 + li * sysH + topPad;
      const last = li === chunks.length - 1;
      const endType = seq.cyclic ? VF.Barline.type.REPEAT_END : VF.Barline.type.END;
      const prep = (st, clef) => {
        st.addClef(clef).addKeySignature(vfKeySpec(dispKey));
        if (li === 0) st.addTimeSignature('4/4');
        if (seq.cyclic && li === 0) st.setBegBarType(VF.Barline.type.REPEAT_BEGIN);
        if (last) st.setEndBarType(endType);
      };
      if (!concert) {
        const stave = new VF.Stave(x, y, staveW);
        prep(stave, 'treble');
        stave.setContext(ctx).draw();
        lineBoxes[li] = { y1: stave.getYForLine(0) - (state.altissimo ? 58 : 38), y2: stave.getYForLine(4) + 38 };
        const v = buildVoiceNotes(chunk, () => 'treble', sigAccs, false, null, R);
        const voice = new VF.Voice({ num_beats: 4, beat_value: 4 }).setMode(VF.Voice.Mode.SOFT).addTickables(v.tickables);
        new VF.Formatter().joinVoices([voice]).format([voice], stave.getNoteEndX() - stave.getNoteStartX() - 12);
        voice.draw(ctx, stave);
        v.beams.forEach((b) => b.setContext(ctx).draw());
        v.tuplets.forEach((t) => t.setContext(ctx).draw());
        (v.ties || []).forEach((ti) => ti.setContext(ctx).draw());
        collect(v.refs, li);
        if (li === 0 && marking) { ctx.save(); ctx.setFont('EB Garamond, Georgia', 15, 'italic'); ctx.fillText(marking, stave.getNoteStartX(), stave.getYForLine(0) - 22); ctx.restore(); }
      } else {
        const treble = new VF.Stave(x + 25, y + 10, staveW - 25);
        const bass = new VF.Stave(x + 25, y + 115, staveW - 25);
        prep(treble, 'treble'); prep(bass, 'bass');
        const sx = Math.max(treble.getNoteStartX(), bass.getNoteStartX());
        treble.setNoteStartX(sx); bass.setNoteStartX(sx);
        treble.setContext(ctx).draw(); bass.setContext(ctx).draw();
        connect(ctx, treble, bass);
        new VF.StaveConnector(treble, bass).setType(last && !seq.cyclic ? 'boldDoubleRight' : 'singleRight').setContext(ctx).draw();
        lineBoxes[li] = { y1: treble.getYForLine(0) - 30, y2: bass.getYForLine(4) + 30 };
        const clefOf = (w) => (w + TRANSPOSE >= 60 ? 'treble' : 'bass');
        const tN = buildVoiceNotes(chunk, clefOf, sigAccs, true, 'treble', R);
        const bN = buildVoiceNotes(chunk, clefOf, sigAccs, true, 'bass', R);
        const vT = new VF.Voice({ num_beats: 4, beat_value: 4 }).setMode(VF.Voice.Mode.SOFT).addTickables(tN.tickables);
        const vB = new VF.Voice({ num_beats: 4, beat_value: 4 }).setMode(VF.Voice.Mode.SOFT).addTickables(bN.tickables);
        const f = new VF.Formatter();
        f.joinVoices([vT]); f.joinVoices([vB]);
        f.format([vT, vB], treble.getNoteEndX() - sx - 12);
        vT.draw(ctx, treble); vB.draw(ctx, bass);
        tN.beams.concat(bN.beams).forEach((b) => b.setContext(ctx).draw());
        tN.tuplets.concat(bN.tuplets).forEach((t) => t.setContext(ctx).draw());
        (tN.ties || []).concat(bN.ties || []).forEach((ti) => ti.setContext(ctx).draw());
        collect(tN.refs, li); collect(bN.refs, li);
        if (li === 0 && marking) { ctx.save(); ctx.setFont('EB Garamond, Georgia', 15, 'italic'); ctx.fillText(marking, sx, treble.getYForLine(0) - 16); ctx.restore(); }
      }
    });
    const ck = concertKey(k);
    const pat = (state.pattern !== 'straight' ? ` · ${curPattern().label}${ov ? ' (coloured group on the plain scale)' : ''}` : '') + (ov ? '' : ` · ${R.label.toLowerCase()}`) + (seq.cyclic ? ` · Continuous loop · ${seq.all.length} notes` : '');
    $('staveCaption').textContent = (concert
      ? `Concert pitch · ${keyLabel(ck)} (${sigText(ck)})${pat} · grand stave`
      : `Written pitch for tenor sax · ${keyLabel(k)} (${sigText(k)}) = concert ${keyLabel(ck)}${pat}`)
      + loopHintText();
  }

  // Build the tickables for one system: 4/4 bars, rhythm cells beamed per beat, triplet brackets,
  // accents, and accidentals by the usual rule (shown when they differ from the key signature or earlier in the bar).
  // boxOf(ev), if given, treats each pattern box like a new bar: accidentals are restated, and a
  // natural is shown when it cancels an accidental from an earlier box in the same bar.
  const drawStats = { tuplets: 0, accents: 0, graces: 0 };   // for the tests
  function buildVoiceNotes(chunk, clefOf, sigAccs, concert, onlyClef, R, boxOf) {
    const tickables = [], refs = [], beams = [], tuplets = [], arts = [];
    const groups = new Map();            // beat -> { all: [], notes: [], ghosts: 0, rests: 0 }
    let inBar = {}, barAltered = {}, lastBar = null, boxId = null;
    const dotted = (n, vf) => { if (vf.includes('d')) VF.Dot.buildAndAttach([n], { all: true }); return n; };
    chunk.forEach((ev) => {
      const bar = Math.floor(ev.beat / 4);
      if (lastBar !== null && bar !== lastBar) { tickables.push(new VF.BarNote()); inBar = {}; barAltered = {}; boxId = null; }
      lastBar = bar;
      if (boxOf) {
        const b = boxOf(ev);
        if (boxId !== null && b !== boxId) inBar = {};
        boxId = b;
      }
      const gk = ev.hold ? ('hold:' + ev.start) : (ev.group ?? ev.beat);
      const g = groups.get(gk) || { all: [], notes: [], ghosts: 0, rests: 0, runs: [[]], hold: !!ev.hold };
      groups.set(gk, g);
      let t;
      if (ev.rest) {
        const clef = onlyClef || 'treble';
        t = dotted(new VF.StaveNote({ clef, keys: [clef === 'bass' ? 'd/3' : 'b/4'], duration: ev.vf + 'r' }), ev.vf);
        g.rests++;
      } else {
        const clef = clefOf(ev.midi);
        if (onlyClef && clef !== onlyClef) { t = new VF.GhostNote({ duration: ev.vf }); g.ghosts++; }
        else {
          const sp = ev.sp ? (concert ? transposeSp({ ...ev.sp, midi: ev.midi }, concertSteps, TRANSPOSE) : { ...ev.sp, midi: ev.midi })
            : concert ? concertSpell(ev.midi, ev.hint) : writtenSpell(ev.midi, ev.hint);
          const id = `${sp.letter}/${spellOct(sp)}`;
          const current = id in inBar ? inBar[id] : sigAccs[sp.letter];
          let show = sp.acc !== current ? sp.acc : null;
          // First note of this box: if an earlier box in the same bar left this pitch altered,
          // show a cancelling natural (or restated accidental) even when it matches the key signature.
          if (show === null && boxOf && !(id in inBar) && (id in barAltered) && barAltered[id] !== sp.acc) show = sp.acc;
          inBar[id] = sp.acc;
          barAltered[id] = sp.acc;
          t = dotted(makeNote(sp, clef, ev.vf, show), ev.vf);
          if (ev.accent) { const a = new VF.Articulation('a>'); t.addModifier(a, 0); arts.push([t, a]); }
          if (ev.grace !== null && ev.grace !== undefined) {
            const gs = concert ? concertSpell(ev.grace, ev.hint) : writtenSpell(ev.grace, ev.hint);
            const gid = `${gs.letter}/${spellOct(gs)}`;
            const gcur = gid in inBar ? inBar[gid] : sigAccs[gs.letter];
            const gn = new VF.GraceNote({ keys: [`${LETTERS[gs.letter].toLowerCase()}/${spellOct(gs)}`], duration: '8', slash: true, clef });
            let gshow = gs.acc !== gcur;
            if (!gshow && boxOf && !(gid in inBar) && (gid in barAltered) && barAltered[gid] !== gs.acc) gshow = true;
            if (gshow) gn.addModifier(new VF.Accidental(ACC_VF[gs.acc]), 0);
            inBar[gid] = gs.acc;
            barAltered[gid] = gs.acc;
            t.addModifier(new VF.GraceNoteGroup([gn], true), 0);
            drawStats.graces++;
          }
          g.notes.push(t);
          if (ev.hold || /^(q|h|w)/.test(ev.vf)) g.runs.push([]); else g.runs[g.runs.length - 1].push(t);
          refs.push({ note: t, seqIndex: ev.seqIndex, rep: ev.rep, midi: ev.midi, tie: ev.tie || null });
        }
      }
      if (ev.rest || (onlyClef && clefOf(ev.midi) !== onlyClef)) g.runs.push([]);
      g.all.push(t);
      tickables.push(t);
    });
    const ties = [];
    let tieStart = null;
    refs.forEach((r) => {
      if (!r.tie || !r.note) return;
      if (r.tie === 'start') tieStart = r.note;
      else if ((r.tie === 'stop' || r.tie === 'mid') && tieStart) {
        ties.push(new VF.StaveTie({ first_note: tieStart, last_note: r.note, first_indices: [0], last_indices: [0] }));
        tieStart = r.tie === 'mid' ? r.note : null;
      }
    });
    groups.forEach((g) => {
      if (R.tuplet && g.all.length && !g.hold) {
        // the tuplet sets the timing for notes and invisible ghosts alike; draw its bracket only when it is all on this staff
        const tp = new VF.Tuplet(g.all, { num_notes: 3, notes_occupied: 2, bracketed: true, ratioed: false });
        if (!g.ghosts && g.all.length === 3) tuplets.push(tp);
      }
      // beam each unbroken run of quavers/semiquavers inside the beat (or two-beat cell)
      g.runs.forEach((run) => { if (run.length >= 2) beams.push(new VF.Beam(run, true)); });
    });
    // accents go on the notehead side, i.e. opposite the stem (stems are final once the beams exist)
    arts.forEach(([n, a]) => a.setPosition(n.getStemDirection() === VF.Stem.UP ? VF.Modifier.Position.BELOW : VF.Modifier.Position.ABOVE));
    drawStats.tuplets += tuplets.length; drawStats.accents += arts.length;
    return { tickables, refs, beams, tuplets, ties };
  }
  function collect(refs, line) {
    refs.forEach((r) => staveNoteEls.push({ el: r.note.getSVGElement(), seqIndex: r.seqIndex, rep: r.rep, midi: r.midi, line }));
  }
  function markStave() {
    // exactly one red note: the event being played (by note index), never every copy of that pitch
    staveNoteEls.forEach((n) => {
      if (!n.el) {
        if (n.lazy && n.lazy.getSVGElement) n.el = n.lazy.getSVGElement();
        else if (n.block && n.block.getSVGElement) n.el = n.block.getSVGElement();
      }
    });
    const svg = $('stave') && $('stave').querySelector('svg');
    if (svg) svg.querySelectorAll('.vf-stavenote.playing').forEach((el) => el.classList.remove('playing'));
    let lit = null;
    if (state.playKey !== null) {
      let pk = state.playKey;
      const ov = state.mode === 'scales' && state.key ? patternOverlay() : null;
      if (ov) { const di = ov.map[parseInt(pk, 10)]; pk = di == null ? null : `${di}:0`; }
      lit = pk === null ? null : staveNoteEls.find((n) => n.el && n.seqIndex != null && `${n.seqIndex}:${n.rep || 0}` === pk);
    } else if (state.sounding !== null) {
      lit = staveNoteEls.find((n) => n.el && n.midi === state.sounding);
    }
    if (lit && lit.el) lit.el.classList.add('playing');
    if (state.mode === 'scales') drawPatternGroup();
    if (state.mode === 'scales') drawModeAlters();
  }
  function drawModeAlters() {
    // Amber outline + degree label on notes that differ from the root's major scale.
    // Fill is left alone, so the teal pattern group and the red sounding note still read clearly.
    const svg = $('stave') && $('stave').querySelector('svg'); if (!svg) return;
    // the rings depend on the stave and the key only, not on which note is sounding: draw them once per redraw
    const sigA = [staveGen, JSON.stringify(state.key), state.modeEvery, state.modeEveryId, state.minorForm, state.startDeg].join('|');
    if (sigA === alterSig && svg === alterSvg) return;
    alterSig = sigA; alterSvg = svg;
    svg.querySelectorAll('.mode-alter-ring, .mode-alter-lab').forEach((n) => n.remove());
    staveNoteEls.forEach((n) => { if (n.el) n.el.classList.remove('mode-alter'); });
    const showAlters = !!(state.key && (state.modeEvery || state.key.mode === 'minor'));
    if (!showAlters) return;
    const map = degreeAlterations(state.key);
    if (!Object.keys(map).length) return;
    const NS = 'http://www.w3.org/2000/svg';
    staveNoteEls.forEach((n) => {
      if (!n.el || n.midi == null) return;
      const lab = map[mod(n.midi, 12)];
      if (!lab) return;
      n.el.classList.add('mode-alter');
      const head = n.el.querySelector('.vf-notehead') || n.el;
      let bb; try { bb = head.getBBox(); } catch (e) { return; }
      const cx = bb.x + bb.width / 2, cy = bb.y + bb.height / 2;
      const ring = document.createElementNS(NS, 'ellipse');
      ring.setAttribute('class', 'mode-alter-ring');
      ring.setAttribute('cx', cx); ring.setAttribute('cy', cy);
      ring.setAttribute('rx', Math.max(5.5, bb.width / 2 + 2.2));
      ring.setAttribute('ry', Math.max(4.2, bb.height / 2 + 2.2));
      svg.appendChild(ring);
      const tx = document.createElementNS(NS, 'text');
      tx.setAttribute('class', 'mode-alter-lab');
      tx.setAttribute('x', cx);
      tx.setAttribute('y', bb.y - 7);
      tx.setAttribute('text-anchor', 'middle');
      tx.setAttribute('font-size', '10');
      tx.textContent = lab;
      svg.appendChild(tx);
    });
  }

  // ---------- loop region ----------
  // ---------- v28: preset "tricky bit" loops (Bottom end, The break, Top end) ----------
  // Zones are written tenor pitch (B♭3 = 58 … F♯6 = 90). Each is mapped to the notes the exercise really plays,
  // so it follows the key, the pattern and the range. One ticked zone loops up and down; several are played in turn, low to high.
  const ZONES = [
    { id: 'bottom', label: 'Bottom end', test: (p) => p <= 69, from: 'the lowest note', to: 'A4',
      hint: 'Loops the bottom of the scale, from the lowest note up to A4: up through it, then down through it and back, as the pattern turns at the bottom.' },
    { id: 'brk', label: 'The break', test: (p) => p >= 65 && p <= 77, from: 'F4', to: 'F5',
      hint: 'Loops the scale notes from F4 to F5, up and then down, as the pattern plays them. This is where the sax changes register.' },
    { id: 'top', label: 'Top end', test: (p) => p >= 81, from: 'A5', to: 'the top of the scale',
      hint: 'Loops the top of the scale, from A5 up to the top and back down, with the pattern\'s own top turnaround.' },
  ];
  const ZONE_KEY = 'saxStudio.loopZones';
  state.zones = { bottom: false, brk: false, top: false };
  try { const z = JSON.parse(localStorage.getItem(ZONE_KEY) || 'null'); if (z && typeof z === 'object') ZONES.forEach((o) => { state.zones[o.id] = z[o.id] === true; }); } catch (e) { /* storage blocked */ }
  const saveZones = () => { try { localStorage.setItem(ZONE_KEY, JSON.stringify(state.zones)); } catch (e) { /* storage blocked */ } };
  // v30: wider zones. Bottom end: the lowest note up to A4. The break: F4 to F5. Top end: A5 up to the top.
  // Each zone is a cycle of one or two stretches of the exercise, played in the exercise's own order: the way up
  // through the zone, then the way down through it (with the pattern's own top or bottom turnaround), so the loop
  // turns the way the pattern does. Stretches start and end on pattern-group boundaries, and the joins (between the
  // stretches and back to the start) follow the note the exercise would play next, so no note is doubled.
  const ZONE_PITCH = { bottom: { lo: -Infinity, hi: 69 }, brk: { lo: 65, hi: 77 }, top: { lo: 81, hi: Infinity } };
  // v44: the three presets are one musical chunk each, normally 2 bars (3 or 4 if 2 will not do), in whole pattern groups,
  // starting on a group start. Every loop is checked against the exercise itself, note by note:
  //  • the loop holds the true lowest (Bottom end) or highest (Top end) note anywhere in the rendered exercise;
  //  • every step inside it is two neighbouring notes of the exercise;
  //  • every seam (the end of one stretch into the start of the next, and the last note back into the first) is a step the
  //    exercise itself plays at that point: the same place in the group, the same direction, the same number of scale
  //    steps (a scale step for Straight, the pattern's own interval for 3rds, 4ths …), and never the same pitch twice.
  // A wrap from the end of the exercise to its start is only built where the two truly connect (Continuous, or where the
  // closing note after the lowest note repeats the first note).
  function noteBeatLength() {
    const [, R] = rhythmOf();
    const slots = cellSlots(R);
    const per = slots.reduce((t, s) => t + s.dur, 0) / Math.max(1, slots.length);
    return per * (R.repeat || 1);            // beats per note of the exercise
  }
  function chunkNotes(bars) {                 // notes in `bars` bars, rounded to whole pattern groups (at least one group)
    const L = Math.max(1, (scaleSequence().all.zL) || 1);
    const beats = bars * 4;
    const k = Math.max(1, Math.round(beats / (noteBeatLength() * L)));
    return k * L;
  }
  // What the exercise itself plays between neighbouring notes: (place in the group, direction, scale steps moved).
  const seqInfoMemo = new WeakMap();
  function seqInfo(seq) {
    let m = seqInfoMemo.get(seq); if (m) return m;
    const n = seq.length, L = Math.max(1, seq.zL || 1), off = (((seq.zOff || 0) % L) + L) % L, up = Math.max(1, Math.min(n, seq.zUp || n));
    const uniq = [...new Set(Array.from(seq))].sort((x, y) => x - y), rank = new Map(uniq.map((v, i) => [v, i]));
    const pos = (i) => (((i - off) % L) + L) % L;
    const dir = (i) => (seq.dirs && seq.dirs[i] ? Math.sign(seq.dirs[i]) : (i < up ? 1 : -1));
    const sig = (e, s) => pos(e) + '|' + dir(e) + '|' + (rank.get(seq[s]) - rank.get(seq[e]));
    const set = new Set();
    for (let i = 0; i + 1 < n; i++) set.add(sig(i, i + 1));
    if (seq.zCyc && n > 1) set.add(sig(n - 1, 0));
    m = { n, L, off, up, pos, dir, sig, set, cyc: !!seq.zCyc };
    // may the loop go from note e straight to note s? (a natural neighbour, or a step the exercise itself plays here)
    m.seamOK = (e, s) => {
      if (e < 0 || s < 0 || e >= n || s >= n) return false;
      if (seq[e] === seq[s]) return false;
      if (pos(e) !== L - 1 || pos(s) !== 0) return false;
      if (s === e + 1 || (m.cyc && e === n - 1 && s === 0)) return true;
      return set.has(sig(e, s));
    };
    seqInfoMemo.set(seq, m); return m;
  }
  // every stretch starts on a group start and ends on a group end, and every seam (including the wrap round to the start) is a step the exercise plays
  function loopSeamsOK(seq, segs) {
    if (!segs || !segs.length) return false;
    const I = seqInfo(seq);
    for (let k = 0; k < segs.length; k++) {
      const [a, b] = segs[k]; if (b < a || I.pos(a) !== 0 || I.pos(b) !== I.L - 1) return false;
      const [a2] = segs[(k + 1) % segs.length], e = b;
      if (segs.length === 1 && a === 0 && e === I.n - 1 && I.cyc) continue;
      if (!I.seamOK(e, a2)) return false;
    }
    return true;
  }
  function zonePlan(seq, L, off, Z) {
    const n = seq.length; if (!n) return null;
    const I = seqInfo(seq); L = I.L; off = I.off;
    const up = I.up;
    const bar = chunkNotes(1);                            // notes in one bar (whole groups)
    const mn = Math.min(...seq), mx = Math.max(...seq);
    const isEx = (i) => seq[i] === (Z.kind === 'bottom' ? mn : mx);
    // series of the first pitch of each group, round the loop: how many times it turns (a clean round trip turns twice)
    const turns = (segs) => {
      const cyc = []; segs.forEach(([a, b]) => { for (let i = a; i <= b; i++) if (I.pos(i) === 0) cyc.push(seq[i]); });
      let t = 0; const m = cyc.length;
      for (let q = 0; q < m; q++) { const d1 = cyc[q] - cyc[(q + m - 1) % m], d2 = cyc[(q + 1) % m] - cyc[q]; if (d1 * d2 < 0) t++; }
      return t;
    };
    const pathLen = (segs) => segs.reduce((t, [a, b]) => t + b - a + 1, 0);
    const holds = (segs) => segs.some(([a, b]) => { for (let i = a; i <= b; i++) if (isEx(i)) return true; return false; });
    const centre = (segs) => {                            // how far the extreme note is from the middle of the loop, in notes
      const m = pathLen(segs); let best = Infinity, q = 0;
      segs.forEach(([a, b]) => { for (let i = a; i <= b; i++) { if (isEx(i)) best = Math.min(best, Math.abs(q - (m - 1) / 2)); q++; } });
      return best;
    };
    // loop lengths to try, in notes: 2 bars, then 3, then 4; only if none of those has a seamless loop, any whole number of beats
    // (6 to 16 beats, nearest 8 first) so that the loop still starts on a beat and holds whole groups
    const nb = noteBeatLength();
    const sizesFor = (min1) => {
      const out = [2 * bar, 3 * bar, 4 * bar];
      const extra = []; for (let g = 1; g * L < n; g++) { const T = g * L, beats = T * nb; if (Math.abs(beats - Math.round(beats)) < 1e-6 && beats >= (min1 || 6) - 1e-6 && beats <= 16 + 1e-6 && !out.includes(T)) extra.push(T); }
      extra.sort((x, y) => Math.abs(x * nb - 8) - Math.abs(y * nb - 8) || x - y);
      return out.concat(extra);
    };
    if (Z.kind === 'bottom' || Z.kind === 'top') {
      for (const T of sizesFor()) {
        if (T >= n) continue;
        const found = [];
        // one stretch of the exercise
        for (let a = (off % L); a + T - 1 <= n - 1; a += L) {
          const segs = [[a, a + T - 1]];
          if (holds(segs) && loopSeamsOK(seq, segs)) found.push(segs);
        }
        // Bottom end only: the way down ends and the way up begins again at a step the exercise itself plays there
        // (Continuous: the last note into the first; Repeat off: the lowest note, then the climb from the start, skipping a closing note that repeats the first)
        if (Z.kind === 'bottom') for (let e = (off + L - 1) % L; e <= n - 1; e += L) {
          if (e < up) continue;
          for (let s0 = off % L; s0 < up; s0 += L) {
            if (!I.seamOK(e, s0)) continue;
            for (let t1 = L; t1 <= T - L; t1 += L) {
              const a1 = e - t1 + 1, b2 = s0 + (T - t1) - 1; if (a1 < up || b2 >= up || b2 >= n) continue;
              const segs = [[a1, e], [s0, b2]];
              if (holds(segs) && loopSeamsOK(seq, segs)) found.push(segs);
            }
          }
        }
        if (found.length) {
          const skipped = (g) => (g.length === 2 ? g[1][0] + (n - 1 - g[0][1]) : 0);
          found.sort((x, y) => (turns(x) - turns(y)) || (centre(x) - centre(y)) || (skipped(x) - skipped(y)) || (Math.abs(x[0][1] - x[0][0] + 1 - T / 2) - Math.abs(y[0][1] - y[0][0] + 1 - T / 2)) || (y[0][0] - x[0][0]));
          return found[0];
        }
      }
      return null;
    }
    // the break: way up through F4–F5 and the matching way down, each 2 bars (whole groups, holding as many of the F4–F5 notes as possible)
    const inB = (i) => seq[i] >= Z.lo && seq[i] <= Z.hi;
    let best = null, half = 2 * bar;
    for (const H of sizesFor()) {
      half = H;
      for (let a = (off % L); a + half - 1 < up; a += L) {
        for (let c = up + ((((off - up) % L) + L) % L); c + half - 1 <= n - 1; c += L) {
          const b = a + half - 1, d = c + half - 1;
          if (!I.seamOK(b, c) || !I.seamOK(d, a)) continue;
          let cnt = 0; for (let i = a; i <= b; i++) if (inB(i)) cnt++; for (let i = c; i <= d; i++) if (inB(i)) cnt++;
          const segs = [[a, b], [c, d]];
          const sc = [-cnt, turns(segs), a];
          if (!best || sc[0] < best.sc[0] || (sc[0] === best.sc[0] && (sc[1] < best.sc[1] || (sc[1] === best.sc[1] && sc[2] < best.sc[2])))) best = { segs, sc };
        }
      }
      if (best) return best.segs;
    }
    half = 2 * bar;
    // v44: no matching way up and way down: one stretch of the exercise whose end leads back into its start by a step the exercise plays
    // (it may run over a turn of the exercise), with at least two break notes in it
    for (const T of sizesFor()) {
      if (T >= n) continue;
      let pick = null, pc = 0;
      for (let a = (off % L); a + T - 1 <= n - 1; a += L) {
        let cnt = 0; for (let i = a; i <= a + T - 1; i++) if (inB(i)) cnt++;
        if (cnt >= 2 && cnt > pc && I.seamOK(a + T - 1, a)) { pc = cnt; pick = [[a, a + T - 1]]; }
      }
      if (pick) return pick;
    }
    if (up < n) return null;                              // an exercise that goes up and down has no loop here that comes back seamlessly
    // no way down to pair it with (an up-only exercise): the way up alone
    let a0 = null, cb = -1;
    for (let a = (off % L); a + half - 1 < up; a += L) { let cnt = 0; for (let i = a; i <= a + half - 1; i++) if (inB(i)) cnt++; if (cnt > cb) { cb = cnt; a0 = a; } }
    return a0 !== null ? [[a0, a0 + half - 1]] : null;
  }
  // For each zone: the stretches [[a, b], …] of seq it loops (null when the zone has no notes in this exercise).
  function zoneSlices(seq) {
    const out = { bottom: null, brk: null, top: null };
    if (!seq || !seq.length) return out;
    const L = Math.max(1, seq.zL || 1), off = (seq.zOff || 0) % L;
    ZONES.forEach((z) => { out[z.id] = zonePlan(seq, L, off, { kind: z.id, ...ZONE_PITCH[z.id] }); });
    return out;
  }
  const zoneMemo = new WeakMap();
  const zonesTicked = () => ZONES.some((z) => state.zones[z.id]);
  // The ticked zones that have notes in this sequence, low to high.
  // v42: a custom loop of up to 2 segments (in playing order), made by click-editing a preset or a set loop.
  // segs [[a, b], [c, d]]: a wrap-around loop is [[tail, n-1], [0, head]].
  let customSegs = null;       // screen copy
  let customFrom = null;       // the preset it was edited from ('Bottom end' …) or null
  // custom segments belong to the exercise they were made on; another key / pattern / Repeat mode drops them
  let customKey = null;
  const seqSig = () => JSON.stringify([state.key, formOf(state.key), state.pattern, state.loopMode, state.altissimo, state.startRoot, state.startDeg, state.upDown]);
  function validCustom() {
    if (!customSegs) return null;
    if (customKey !== seqSig()) { customSegs = null; customFrom = null; return null; }
    return customSegs;
  }
  function customZoneList(seq, segs, from) {
    return [{ id: 'custom:' + segs.map((x) => x.join('-')).join('+'), label: from ? from + ' (edited)' : 'Set loop', custom: true, from: from || null,
      segs: segs.map((x) => x.slice()), seq, r: [Math.min(...segs.map((x) => x[0])), Math.max(...segs.map((x) => x[1]))] }];
  }
  function zoneRangesFor(seq) {
    if (seq && validCustom() && customSegs.length) return customZoneList(seq, customSegs, customFrom);
    if (!seq || !zonesTicked()) return [];
    let m = zoneMemo.get(seq); if (!m) { m = { sl: zoneSlices(seq), k: '', list: [] }; zoneMemo.set(seq, m); }
    const k = ZONES.map((z) => (state.zones[z.id] ? 1 : 0)).join('');
    if (m.k !== k) {
      m.k = k; m.list = ZONES.filter((z) => state.zones[z.id] && m.sl[z.id] && m.sl[z.id].length).map((z) => {
        const segs = m.sl[z.id];
        return { id: z.id, label: z.label, segs, seq, r: [Math.min(...segs.map((x) => x[0])), Math.max(...segs.map((x) => x[1]))] };
      });   // v30: ZONES order (bottom, break, top): a zone can sit on the way down, so index order is not pitch order
    }
    return m.list;
  }
  // v41: the loop the running engine plays. While playing it can lag the screen: a nudge waits for the next pass boundary.
  let engPending = null;
  let engLoop = null;   // null = follow the screen; else { manual: [a,b] | null, zones: { id: bool } }
  const engZones = () => (engLoop ? engLoop.zones : state.zones);
  const engManual = () => (engLoop ? engLoop.manual : manualRange());
  function zoneRangesForEngine(seq) {
    if (!engLoop) return zoneRangesFor(seq);
    if (seq && engLoop.custom && engLoop.custom.length) return customZoneList(seq, engLoop.custom, engLoop.customFrom);
    if (!seq || !ZONES.some((z) => engLoop.zones[z.id])) return [];
    let m = zoneMemo.get(seq); if (!m) { m = { sl: zoneSlices(seq), k: '', list: [] }; zoneMemo.set(seq, m); }
    const k = 'E' + ZONES.map((z) => (engLoop.zones[z.id] ? 1 : 0)).join('');
    if (m.kE !== k) {
      m.kE = k; m.listE = ZONES.filter((z) => engLoop.zones[z.id] && m.sl[z.id] && m.sl[z.id].length).map((z) => {
        const segs = m.sl[z.id];
        return { id: z.id, label: z.label, segs, seq, r: [Math.min(...segs.map((x) => x[0])), Math.max(...segs.map((x) => x[1]))] };
      });
    }
    return m.listE || [];
  }
  const zonesNow = () => (state.mode === 'scales' && state.key && state.scaleKind !== 'patterns' ? zoneRangesFor(scaleSequence().all) : []);
  const manualRange = () => (state.loopA !== null && state.loopB !== null
    ? [Math.min(state.loopA, state.loopB), Math.max(state.loopA, state.loopB)] : null);
  const loopRange = () => {
    const m = manualRange(); if (m) return m;
    if (!zonesTicked() && !(validCustom() && customSegs.length)) return null;
    const z = zonesNow(); return z.length ? [z[0].r[0], z[z.length - 1].r[1]] : null;
  };
  function loopCycle(S, segs) {
    const p = []; segs.forEach(([a, b]) => { for (let i = a; i <= b; i++) p.push(i); });
    if (p.length < 2) return p;
    const out = [];
    for (let q = 0; q < p.length; q++) if (S[p[q]] !== S[p[(q + 1) % p.length]]) out.push(p[q]);
    return out.length ? out : [p[0]];
  }
  // v30: each zone is played forwards through its stretches, in the exercise's own order, and starts again from
  // its first note: the stretches already contain the way up and the way down. Several ticked zones are played in
  // turn, low to high. A zone loop keeps going until Stop, also in a playlist pass (once).
  function makeZoneIterator(once) {
    let zi = 0, off = 0, cnt = 0, curZ = null;
    const seqOfZ = (Z) => Z[0].seq;
    // v43: the cycle of a loop with no doubled pitch at any join (including the one back to the start). When a stretch ends
    // on the pitch the next one starts on (a round trip F4 … B♭3 … F4), the closing note is left out: F4 … B♭3 … E♭4, F4 again.
    const pathOf = (z) => loopCycle(z.seq, z.segs);
    // Where a zone starts when it follows another zone (or itself, next time round): its own first note, unless
    // that repeats the note just played; then a later pattern-group start, chosen so the note after one cycle
    // of the zone does not repeat either.
    const entry = (z, prev) => {
      const path = pathOf(z), n = path.length, S = z.seq, L = Math.max(1, S.zL || 1);
      if (prev === null || n < 2) return 0;
      for (let o = 0; o < n; o += L) {
        if (S[path[o % n]] !== prev && S[path[o % n]] !== S[path[(o + n - 1) % n]]) return o;
      }
      for (let o = 0; o < n; o += L) if (S[path[o % n]] !== prev) return o;
      return 0;
    };
    return (Z) => {
      const zkey = Z.map((z) => z.id).join(',');
      if (curZ !== zkey) { if (curZ !== null) notePass++; curZ = zkey; zi = 0; off = 0; cnt = 0; }   // v40 (v41: compare zone ids, not array identity)
      if (zi >= Z.length) zi = 0;
      let path = pathOf(Z[zi]);
      if (cnt >= path.length) {
        notePass++;                                    // v40                       // one cycle of this zone done: on to the next zone
        if (engPending) { engApplyPending(); const Z2 = zoneRangesForEngine(seqOfZ(Z)); if (!Z2.length) return null; Z = Z2; curZ = Z.map((z) => z.id).join(','); }   // v41: a nudged zone becomes a set loop at the boundary (v42: play the new segments; same pass counted once)
        const prev = Z[zi].seq[path[(off + path.length - 1) % path.length]];
        zi = (zi + 1) % Z.length; cnt = 0;
        path = pathOf(Z[zi]);
        off = entry(Z[zi], Z.length > 1 ? prev : null);
      }
      const idx = path[(off + cnt) % path.length]; cnt++;
      return idx;
    };
  }
  function engSnapshot() {
    const man = manualRange();
    const cust = validCustom() && customSegs.length ? { custom: customSegs.map((x) => x.slice()), customFrom } : {};
    if (!man && zonesTicked()) {
      const zn = zonesNow();
      if (zn.length) {
        const segs = zn.flatMap((z) => z.segs.map((x) => x.slice()));
        const runs = [];
        segs.forEach(([x, y]) => { const last = runs[runs.length - 1]; if (last && x <= last[1] + 1) last[1] = Math.max(last[1], y); else runs.push([x, y]); });
        return { manual: null, zones: { ...state.zones }, zruns: runs, zi: 0, ...cust };
      }
    }
    return { manual: man ? man.slice() : null, zones: { ...state.zones }, ...cust };
  }
  // v41: the loop shown on screen / saved as a set loop after nudging a zone: one stretch if the zones make one, else null (split)
  function zoneSingleRun() {
    const zn = zonesNow(); if (!zn.length) return null;
    const segs = zn.flatMap((z) => z.segs.map((x) => x.slice())).sort((p, q) => p[0] - q[0]);
    const runs = [];
    segs.forEach(([x, y]) => { const last = runs[runs.length - 1]; if (last && x <= last[1] + 1) last[1] = Math.max(last[1], y); else runs.push([x, y]); });
    return runs.length === 1 ? runs[0] : null;
  }
  function engApplyPending() { if (engPending) { engLoop = engPending; engPending = null; } }
  // v41: nudge the current set loop (or a ticked zone, which becomes a set loop) by one note
  // what: 'before' add a note before the start, 'cutStart' drop the first note, 'cutEnd' drop the last note, 'after' add a note after the end
  // the loop as shown on screen: the set loop, or the outer bounds of the ticked zones
  function shownLoopBounds() {
    const man = manualRange();
    if (man) return man.slice();
    const zn = zonesNow(); if (!zn.length) return null;
    const one = zoneSingleRun();
    if (one) return one.slice();
    // a zone in two stretches (e.g. Bottom end: the low notes on the way up and again on the way down): use the first stretch
    const segs = zn.flatMap((z) => z.segs.map((x) => x.slice())).sort((p, q) => p[0] - q[0]);
    return segs[0].slice();
  }
  function nudgeLoop(what) {
    if (state.mode !== 'scales' || !state.key) return false;
    const cur = shownLoopBounds(); if (!cur) return false;
    let [a, b] = cur;
    const n = scaleSequence().all.length;
    if (what === 'before') a = Math.max(0, a - 1);
    else if (what === 'after') b = Math.min(n - 1, b + 1);
    else if (what === 'cutStart') { if (b - a >= 1) a += 1; }
    else if (what === 'cutEnd') { if (b - a >= 1) b -= 1; }
    return setLoopBounds(a, b);
  }
  // ---------- v42: click a note to edit the loop ----------
  // The loop on screen as segments in playing order: the custom loop, a set loop, or the ticked preset(s).
  function currentLoopSegs() {
    if (state.mode !== 'scales' || !state.key) return null;
    if (validCustom() && customSegs.length) return { segs: customSegs.map((x) => x.slice()), from: customFrom, custom: true };
    const man = manualRange();
    if (man) return { segs: [man.slice()], from: null, custom: false };
    const zn = zonesNow();
    if (zn.length) return { segs: zn.flatMap((z) => z.segs.map((x) => x.slice())), from: zn.length === 1 ? zn[0].label : null, custom: false, zones: zn.map((z) => z.label) };
    return null;
  }
  const isWrapSegs = (segs, n) => segs.length === 2 && segs[1][1] < segs[0][0];   // v44: the way down, then round to the (earlier) way up: the head lies before the tail
  // positions along the loop, 0 .. total-1 in playing order
  function segPath(segs) { const p = []; segs.forEach(([a, b], k) => { for (let i = a; i <= b; i++) p.push({ i, k }); }); return p; }
  function pathToSegs(path) {
    const out = []; let cur = null, prevK = null;
    path.forEach(({ i, k }) => {
      if (cur && k === prevK && i === cur[1] + 1) cur[1] = i;
      else { cur = [i, i]; out.push(cur); }
      prevK = k;
    });
    return out;
  }
  // merge segments that meet or overlap (index order), keeping playing order; a wrap stays a wrap unless it closes
  function mergeSegs(segs, n) {
    if (segs.length < 2) return segs;
    if (isWrapSegs(segs, n) && segs[1][1] + 1 < segs[0][0]) return segs;   // still a gap in the middle: stays a wrap-around loop
    const sorted = segs.map((x) => x.slice()).sort((p, q) => p[0] - q[0]);
    const runs = [];
    sorted.forEach(([a, b]) => { const l = runs[runs.length - 1]; if (l && a <= l[1] + 1) l[1] = Math.max(l[1], b); else runs.push([a, b]); });
    return runs;
  }
  function setCustomSegs(segs, from) {
    if (state.mode !== 'scales' || !state.key) return false;
    const n = scaleSequence().all.length;
    segs = segs.map(([a, b]) => [Math.max(0, Math.min(n - 1, a)), Math.max(0, Math.min(n - 1, b))]).filter(([a, b]) => b >= a);
    if (!segs.length) return false;
    segs = mergeSegs(segs, n);
    const playing = isPlaying();
    if (playing && !engLoop) engLoop = engSnapshot();
    clearZones();
    state.loopA = state.loopB = null; state.arm = null; prevLoop = null;
    customSegs = segs; customFrom = from || null; customKey = seqSig();
    if (playing) engPending = engSnapshot(); else { engLoop = null; engPending = null; }
    updateArmButtons(); updateLoopReadout(); drawLoopOverlay(); updateNudgeButtons();
    return true;
  }
  function clearCustomSegs() { customSegs = null; customFrom = null; }
  // Exercise indices shown at a clicked stave note (a pattern drawn on the plain scale can map several to one note).
  function exerciseCandidatesOfDisplay(j) {
    const ov = patternOverlay();
    if (!ov) return [j];
    const out = []; ov.map.forEach((d, i) => { if (d === j) out.push(i); });
    return out.length ? out : [];
  }
  // v44: a loop counts as a round trip when every stretch is whole groups, every seam is a step the exercise itself plays
  // (see zonePlan) and it is at least three groups long. Editing such a loop mirrors every change at the other end.
  function isRoundTrip(S, segs, L) {
    const m = segs.reduce((t, [a, b]) => t + b - a + 1, 0);
    return m >= 3 * L && loopSeamsOK(S, segs);
  }
  // Returns true if the click edited the loop; false = let the normal "hear it" behaviour happen.
  function loopClickEdit(displayIdx) {
    const cur = currentLoopSegs(); if (!cur) return false;
    const seq = scaleSequence().all, n = seq.length;
    const segs = cur.segs;
    const cands = exerciseCandidatesOfDisplay(displayIdx);
    if (!cands.length) return false;
    const path = segPath(segs);
    const posOf = (x) => path.findIndex((q) => q.i === x);
    const inLoop = (x) => posOf(x) >= 0;
    // v44: a round trip stays a round trip. Every edit at one end is mirrored at the other, by the number of whole groups that
    // keeps every seam a step the exercise itself plays (usually the same number), so a seam never doubles a note or jumps.
    const fromLbl = cur.from || (cur.zones && cur.zones.length === 1 ? cur.zones[0] : null);
    const L = Math.max(1, seq.zL || 1), offG = ((seq.zOff || 0) % L + L) % L;
    const gS = (i) => i - ((((i - offG) % L) + L) % L), gE = (i) => gS(i) + L - 1;
    if (isRoundTrip(seq, segs, L)) {
      const m = path.length, first = segs[0][0], last = segs[segs.length - 1][1];
      const wrapRT = isWrapSegs(segs, n), twoRT = segs.length === 2 && !wrapRT;
      const lenOf = (sg) => sg.reduce((t, [a, b]) => t + b - a + 1, 0);
      const finish = (sg) => { const mg = mergeSegs(sg.map((q) => q.slice()), n); return lenOf(mg) >= 3 * L && loopSeamsOK(seq, mg) ? setCustomSegs(mg, fromLbl) : false; };
      // amounts (in groups) to try at the other end: the same as at the clicked end, then one more, one less, two more …
      const order = (g, max) => { const out = [g]; for (let d = 1; d <= max; d++) { out.push(g + d); out.push(g - d); } return out.filter((x) => x >= 1 && x <= max); };
      const l0 = twoRT ? segs[0][1] - segs[0][0] + 1 : 0, l1 = twoRT ? segs[1][1] - segs[1][0] + 1 : 0;
      // 1) click an end group: drop it here and one at the other end
      for (const x of cands) {
        const p = posOf(x); if (p < 0) continue;
        const maxG = Math.floor((m - L) / L);
        if (p < L) { for (const kb of order(1, maxG)) if (finish(pathToSegs(path.slice(L, m - kb * L)))) return true; return false; }
        if (p >= m - L) { for (const ka of order(1, maxG)) if (finish(pathToSegs(path.slice(ka * L, m - L)))) return true; return false; }
        if (twoRT && l0 > L && l1 > L) {
          if (p >= l0 - L && p < l0) { for (const kb of order(1, Math.floor((l1 - 1) / L))) if (finish(pathToSegs(path.slice(0, l0 - L).concat(path.slice(l0 + kb * L))))) return true; return false; }
          if (p >= l0 && p < l0 + L) { for (const ka of order(1, Math.floor((l0 - 1) / L))) if (finish(pathToSegs(path.slice(0, l0 - ka * L).concat(path.slice(l0 + L))))) return true; return false; }
        }
      }
      if (cands.some(inLoop)) return false;                 // middle: just hear it
      // 2) click a note outside: take it in at this end, and the matching number of groups at the other end
      let best = null;
      for (const x of cands) {
        if (wrapRT) { if (x > last && x < first) { const d1 = first - x, d2 = x - last; const c = d1 <= d2 ? { d: d1, side: 'before', x } : { d: d2, side: 'after', x }; if (!best || c.d < best.d) best = c; } continue; }
        if (twoRT && x > segs[0][1] && x < segs[1][0]) {   // in the gap at the turn: the way up and the way down grow towards each other
          const d1 = x - segs[0][1], d2 = segs[1][0] - x; const c = d1 <= d2 ? { d: d1, side: 'turnUp', x } : { d: d2, side: 'turnDown', x }; if (!best || c.d < best.d) best = c; continue;
        }
        if (x < first) { const c = { d: first - x, side: 'before', x }; if (!best || c.d < best.d) best = c; }
        if (x > last) { const c = { d: x - last, side: 'after', x }; if (!best || c.d < best.d) best = c; }
      }
      if (!best) return false;
      const ns0 = segs.map((q) => q.slice());
      if (best.side === 'before') {
        const kc = Math.min(Math.ceil((first - gS(best.x)) / L), Math.floor(first / L)); if (kc < 1) return false;
        for (const ke of order(kc, Math.floor((n - 1 - last) / L))) { const ns = ns0.map((q) => q.slice()); ns[0][0] -= kc * L; ns[ns.length - 1][1] += ke * L; if (finish(ns)) return true; }
      } else if (best.side === 'after') {
        const kc = Math.min(Math.ceil((gE(best.x) - last) / L), Math.floor((n - 1 - last) / L)); if (kc < 1) return false;
        for (const ka of order(kc, Math.floor(first / L))) { const ns = ns0.map((q) => q.slice()); ns[ns.length - 1][1] += kc * L; ns[0][0] -= ka * L; if (finish(ns)) return true; }
      } else {
        const gap = segs[1][0] - segs[0][1] - 1;
        const kc = Math.min(best.side === 'turnUp' ? Math.ceil((gE(best.x) - segs[0][1]) / L) : Math.ceil((segs[1][0] - gS(best.x)) / L), Math.floor(gap / L)); if (kc < 1) return false;
        for (const ko of order(kc, Math.floor(gap / L))) {
          const ns = ns0.map((q) => q.slice());
          if (best.side === 'turnUp') { ns[0][1] += kc * L; ns[1][0] -= ko * L; } else { ns[1][0] -= kc * L; ns[0][1] += ko * L; }
          if (finish(ns)) return true;
        }
      }
      return false;                                         // no matching pair of notes: leave the loop as it is
    }
    // 1) an end note of a stretch: remove it (keep at least 1 note)
    for (const x of cands) {
      const p = posOf(x); if (p < 0) continue;
      const k = path[p].k, [a, b] = segs[k];
      const isEnd = x === a || x === b;
      if (!isEnd) continue;
      if (path.length <= 1) return false;                 // minimum of 1 note: nothing to remove, just hear it
      const np = path.slice(0, p).concat(path.slice(p + 1));
      return setCustomSegs(pathToSegs(np), cur.from || (cur.zones && cur.zones.length === 1 ? cur.zones[0] : null));
    }
    // 2) inside the loop (middle): hear it
    if (cands.some(inLoop)) return false;
    // 3) outside: extend the nearer stretch, with everything between, along the exercise
    const wrap = isWrapSegs(segs, n);
    let best = null;
    for (const x of cands) {
      segs.forEach(([a, b], k) => {
        let d, side;
        if (x < a) { d = a - x; side = 'before'; } else if (x > b) { d = x - b; side = 'after'; } else return;
        if (!best || d < best.d) best = { d, side, k, x };
      });
    }
    if (!best) return false;
    const ns = segs.map((s) => s.slice());
    if (best.side === 'before') ns[best.k][0] = best.x; else ns[best.k][1] = best.x;
    return setCustomSegs(ns, cur.from || (cur.zones && cur.zones.length === 1 ? cur.zones[0] : null));
  }
  // v41: set the loop to [a, b] (exercise indices), as a normal set loop. While playing, the engine keeps the old loop until the next pass boundary.
  function setLoopBounds(a, b) {
    if (state.mode !== 'scales' || !state.key) return false;
    const n = scaleSequence().all.length;
    a = Math.max(0, Math.min(n - 1, a)); b = Math.max(0, Math.min(n - 1, b));
    if (b < a) return false;
    const playing = isPlaying();
    if (playing && !engLoop) engLoop = engSnapshot();      // the engine keeps what it was playing until the boundary
    clearZones(); clearCustomSegs();                       // a zone becomes a set loop with these bounds
    state.loopA = a; state.loopB = b; state.arm = null; prevLoop = null;
    if (playing) engPending = engSnapshot(); else { engLoop = null; engPending = null; }
    updateArmButtons(); updateLoopReadout(); drawLoopOverlay(); updateNudgeButtons();
    return true;
  }
  function updateNudgeButtons() {
    const has = !!(state.mode === 'scales' && state.key && (manualRange() || zonesNow().length));
    ['loopAddBeforeBtn', 'loopCutStartBtn', 'loopCutEndBtn', 'loopAddAfterBtn'].forEach((id) => { const el = $(id); if (el) el.disabled = !has; });
  }
  function clearZones() {
    if (!zonesTicked()) return;
    ZONES.forEach((z) => { state.zones[z.id] = false; }); saveZones(); updateZoneUI();
  }
  function setZone(id, on) {
    if (!(id in state.zones)) return;
    state.zones[id] = !!on; saveZones();
    if (on) { state.loopA = state.loopB = null; state.arm = null; prevLoop = null; clearCustomSegs(); updateArmButtons(); }   // a manual loop and a preset zone never both apply
    updateZoneUI(); updateLoopReadout(); drawLoopOverlay();
  }
  function updateZoneUI() {
    const seq = state.mode === 'scales' && state.key && state.scaleKind !== 'patterns' ? scaleSequence().all : null;
    const sl = seq ? zoneSlices(seq) : { bottom: null, brk: null, top: null };
    ZONES.forEach((z) => {
      const cb = $('zone_' + z.id), lbl = $('zoneLbl_' + z.id); if (!cb) return;
      const has = !!sl[z.id];
      cb.disabled = !has; cb.checked = has && !!state.zones[z.id];
      lbl.classList.toggle('off', !has);
      const inRange = !!seq && Array.from(seq).some((m) => m >= ZONE_PITCH[z.id].lo && m <= ZONE_PITCH[z.id].hi);
      lbl.title = has ? z.hint : (seq && inRange ? z.label + ': this exercise has no seamless way round it (every loop through it would need a jump or a repeated note), so there is nothing to loop here. Try Continuous, or untick Start on root note.' : seq ? z.label + ': this key has no notes ' + (z.id === 'bottom' ? 'up to A4' : z.id === 'top' ? 'from A5 up' : 'between F4 and F5') + ' in the range, so there is nothing to loop here. Your tick is kept for other keys.'
        : z.label + ': choose a key first, then this loops part of its scale.');
    });
  }
  // v41: drag handles on the left and right edges of the loop highlight. They snap to whole notes.
  const loopDrag = { edge: null, id: null };
  function displayIndexOfExercise(i, which) {
    const ov = patternOverlay();
    if (!ov) return i;
    const d = ov.map[i];
    return d == null ? i : d;
  }
  function exerciseIndexOfDisplay(j, which) {
    const ov = patternOverlay();
    if (!ov) return j;
    return ovLoopIndex(ov, j, which) ?? j;
  }
  function noteBoxFor(displayIdx) {
    const cands = staveNoteEls.filter((n) => n.seqIndex === displayIdx);
    for (const n of cands) {
      if (!n.el && n.lazy && n.lazy.getSVGElement) n.el = n.lazy.getSVGElement();
      if (n.el) return n;
    }
    return null;
  }
  function drawLoopHandles(svg) {
    svg.querySelectorAll('.loop-handle').forEach((n) => n.remove());
    if (state.mode !== 'scales' || !state.key) return;
    const bnd = shownLoopBounds(); if (!bnd) return;
    const NS = 'http://www.w3.org/2000/svg';
    const ctm = svg.getScreenCTM(); const k = ctm && ctm.a ? 1 / ctm.a : 1;   // svg units per screen px
    const hit = Math.max(24 * k, 10), grip = Math.max(5 * k, 3);
    [['start', bnd[0]], ['end', bnd[1]]].forEach(([edge, ex]) => {
      const n = noteBoxFor(displayIndexOfExercise(ex, edge)); if (!n) return;
      const bb = n.el.getBBox(), box = lineBoxes[n.line] || { y1: bb.y - 20, y2: bb.y + bb.height + 20 };
      const x = edge === 'start' ? bb.x - 6 : bb.x + bb.width + 6;
      const g = document.createElementNS(NS, 'g');
      g.setAttribute('class', 'loop-handle'); g.dataset.edge = edge;
      const h = document.createElementNS(NS, 'rect');   // invisible touch target, at least 24 screen px wide
      h.setAttribute('class', 'loop-handle-hit');
      h.setAttribute('x', x - hit / 2); h.setAttribute('y', box.y1); h.setAttribute('width', hit); h.setAttribute('height', Math.max(box.y2 - box.y1, 24 * k));
      const v = document.createElementNS(NS, 'rect');   // the visible grip
      v.setAttribute('class', 'loop-handle-grip');
      const gh = Math.min(box.y2 - box.y1, Math.max(26 * k, 14));
      v.setAttribute('x', x - grip / 2); v.setAttribute('y', (box.y1 + box.y2) / 2 - gh / 2); v.setAttribute('width', grip); v.setAttribute('height', gh); v.setAttribute('rx', grip / 2);
      const tip = document.createElementNS(NS, 'title'); tip.textContent = edge === 'start' ? 'Drag to move the start of the loop (snaps to a note)' : 'Drag to move the end of the loop (snaps to a note)';
      g.append(h, v, tip);
      svg.appendChild(g);
    });
  }
  // nearest displayed note to a pointer position (same system preferred)
  function nearestNoteToPointer(e) {
    const svg = $('stave').querySelector('svg'); if (!svg || !staveNoteEls.length) return null;
    const pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY;
    const p = pt.matrixTransform(svg.getScreenCTM().inverse());
    let best = null, bestD = Infinity;
    staveNoteEls.forEach((n) => {
      if (!n.el && n.lazy && n.lazy.getSVGElement) n.el = n.lazy.getSVGElement();
      if (!n.el || n.seqIndex === null) return;
      const bb = n.el.getBBox(), box = lineBoxes[n.line];
      const dy = box ? (p.y < box.y1 ? box.y1 - p.y : p.y > box.y2 ? p.y - box.y2 : 0) : 0;
      const d = Math.abs(p.x - (bb.x + bb.width / 2)) + dy * 4;
      if (d < bestD) { bestD = d; best = n; }
    });
    return best;
  }
  function loopDragMove(e) {
    if (loopDrag.edge === null || e.pointerId !== loopDrag.id) return;
   
    const n = nearestNoteToPointer(e); if (!n) return;
    const cur = shownLoopBounds(); if (!cur) return;
    let [a, b] = cur;
    const ex = exerciseIndexOfDisplay(n.seqIndex, loopDrag.edge);
    if (loopDrag.edge === 'start') a = Math.min(ex, b); else b = Math.max(ex, a);
    if (a !== cur[0] || b !== cur[1]) setLoopBounds(a, b);
  }
  function loopDragEnd(e) {
    if (loopDrag.edge === null || (e && e.pointerId !== loopDrag.id)) return;
    loopDrag.edge = null; loopDrag.id = null;
    document.body.classList.remove('loop-dragging');
  }
  function bindLoopHandles() {
    const st = $('stave');
    st.addEventListener('pointerdown', (e) => {
      const g = e.target.closest && e.target.closest('.loop-handle'); if (!g) return;
      e.preventDefault(); e.stopPropagation();
      loopDrag.edge = g.dataset.edge; loopDrag.id = e.pointerId;
      try { st.setPointerCapture(e.pointerId); } catch (err) { /* no capture */ }
      document.body.classList.add('loop-dragging');
    }, true);
    st.addEventListener('pointermove', loopDragMove);
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((t) => st.addEventListener(t, loopDragEnd));
  }
  // v42: bounding box of a note's notehead in the svg viewport's user units (screen rect mapped back through the CTM,
  // so CSS scaling, viewBox and fit-shrink are all accounted for).
  function noteheadUserBox(svg, el) {
    const head = el.querySelector('.vf-notehead') || el;
    const r = head.getBoundingClientRect();
    const m = svg.getScreenCTM();
    if (!m || !m.a || !r.width) { const bb = head.getBBox(); return { x1: bb.x, x2: bb.x + bb.width, y1: bb.y, y2: bb.y + bb.height }; }
    const inv = m.inverse();
    const p1 = svg.createSVGPoint(); p1.x = r.left; p1.y = r.top;
    const p2 = svg.createSVGPoint(); p2.x = r.right; p2.y = r.bottom;
    const a = p1.matrixTransform(inv), b = p2.matrixTransform(inv);
    return { x1: Math.min(a.x, b.x), x2: Math.max(a.x, b.x), y1: Math.min(a.y, b.y), y2: Math.max(a.y, b.y) };
  }
  function loopPadUnits(svg) {
    const m = svg.getScreenCTM();
    const k = m && m.a ? 1 / Math.abs(m.a) : 1;
    return 5 * k;
  }
  // v42: hint under the stave
  function loopHintText() {
    const has = state.mode === 'scales' && state.key && !!currentLoopSegsSafe();
    return has ? ' · Loop set: click a note outside it to add notes, click an end note to remove it.'
      : ' · click a note to hear it · to loop: Shift-click the first note, then click the last';
  }
  function currentLoopSegsSafe() { try { return currentLoopSegs(); } catch (e) { return null; } }
  function updateLoopHint() {
    const c = $('staveCaption'); if (!c || state.mode !== 'scales' || !state.key) return;
    const base = c.textContent.replace(/ · Loop set: click a note outside it to add notes, click an end note to remove it\.$/, '')
      .replace(/ · click a note to hear it · to loop: Shift-click the first note, then click the last$/, '');
    c.textContent = base + loopHintText();
  }
  function drawLoopOverlay() {
    updateZoneUI();
    updateLoopHint();
    if (state.mode !== 'scales') return;
    const svg = $('stave').querySelector('svg');
    if (!svg) return;
    svg.querySelectorAll('.loop-region').forEach((n) => n.remove());
    staveNoteEls.forEach((n) => n.el && n.el.classList.remove('loop-edge'));
    if (!state.key) return;
    const man = manualRange() || (state.loopA !== null ? [state.loopA, state.loopA] : null);
    const ovl = patternOverlay();
    // what to outline: the manual loop, or each ticked zone
    const todo = man ? [{ r: man, label: manualRange() ? '⟲ loop' : '⟲ loop start' }] : zonesNow().flatMap((z) => z.segs.map((sg, q) => ({ r: sg, label: (q === 0 || z.segs.length > 1) ? (z.segs.length > 1 ? '↺ ' : '⟲ ') + z.label.toLowerCase() : '' })));   // v42: a wrap-around preset is tagged on both parts
    const ranges = todo.map((t) => {
      let range = t.r;
      if (range && ovl) { const ds = []; for (let i = range[0]; i <= range[1] && i < ovl.map.length; i++) ds.push(ovl.map[i]); range = ds.length ? [Math.min(...ds), Math.max(...ds)] : null; }
      return range ? { r: range, label: t.label } : null;
    }).filter(Boolean);
    if (!ranges.length) {
      if (state.loopMode === 'cont' && lineBoxes[0]) {
        const t = document.createElementNS('http://www.w3.org/2000/svg', 'text');
        t.setAttribute('class', 'loop-region loop-label cont-label');
        t.setAttribute('x', 14); t.setAttribute('y', lineBoxes[0].y1 + 12);
        t.textContent = `⟲ Continuous loop · ${scaleSequence().all.length} notes`;
        svg.appendChild(t);
      }
      return;
    }
    const NS = 'http://www.w3.org/2000/svg';
    ranges.forEach(({ r: range, label }) => {
      const byLine = new Map();
      staveNoteEls.forEach((n) => {
        if (!n.el || n.seqIndex === null || n.seqIndex < range[0] || n.seqIndex > range[1]) return;
        if (n.seqIndex === range[0] || n.seqIndex === range[1]) n.el.classList.add('loop-edge');
        const bb = noteheadUserBox(svg, n.el);          // v42: the notehead itself, in the svg's own units
        const cur = byLine.get(n.line) || { x1: Infinity, x2: -Infinity, y1: Infinity, y2: -Infinity };
        cur.x1 = Math.min(cur.x1, bb.x1); cur.x2 = Math.max(cur.x2, bb.x2);
        cur.y1 = Math.min(cur.y1, bb.y1); cur.y2 = Math.max(cur.y2, bb.y2);   // v44: the box always reaches the highest and lowest lit notehead
        byLine.set(n.line, cur);
      });
      if (!byLine.size) return;
      const firstLine = Math.min(...byLine.keys());
      const pad = loopPadUnits(svg);                     // v42: about 5 screen px, at any stave scale
      byLine.forEach((b, line) => {
        const box = lineBoxes[line];
        const rect = document.createElementNS(NS, 'rect');
        rect.setAttribute('class', 'loop-region');
        // v44: the padding never reaches a neighbouring notehead that is not in the loop (it stops half way across the gap)
        let lx = b.x1 - pad, rx = b.x2 + pad;
        staveNoteEls.forEach((n) => {
          if (!n.el || n.line !== line || n.seqIndex === null || (n.seqIndex >= range[0] && n.seqIndex <= range[1])) return;
          const nb = noteheadUserBox(svg, n.el);
          if (nb.x2 <= b.x1 + 0.5) lx = Math.max(lx, Math.min(b.x1, (nb.x2 + b.x1) / 2));
          else if (nb.x1 >= b.x2 - 0.5) rx = Math.min(rx, Math.max(b.x2, (nb.x1 + b.x2) / 2));
        });
        const ry1 = Math.min(box.y1, b.y1 - 6), ry2 = Math.max(box.y2, b.y2 + 6);
        rect.setAttribute('x', lx); rect.setAttribute('y', ry1);
        rect.setAttribute('width', rx - lx); rect.setAttribute('height', ry2 - ry1);
        rect.setAttribute('rx', 8);
        svg.insertBefore(rect, svg.firstChild);
        if (line === firstLine) {
          const t = document.createElementNS(NS, 'text');
          t.setAttribute('class', 'loop-region loop-label');
          t.setAttribute('x', b.x1 - 2); t.setAttribute('y', box.y1 + 13);
          t.textContent = label;
          svg.appendChild(t);
        }
      });
    });
    // v42: drag handles hidden (click a note to edit the loop)
  }
  let prevLoop = null;
  function setLoopPoint(which, idx) {
    clearZones(); clearCustomSegs();   // v28: a manual loop and a preset zone never both apply
    if (which === 'start') {
      // choosing the start always begins a new selection and goes straight into "pick the end" mode
      if (state.loopB !== null) prevLoop = [state.loopA, state.loopB];   // so Esc can put it back
      state.loopA = idx; state.loopB = null; state.arm = 'end';
    } else {
      if (state.loopA === null) state.loopA = 0;
      state.loopB = idx;
      if (state.loopB < state.loopA) [state.loopA, state.loopB] = [state.loopB, state.loopA];
      state.arm = null; prevLoop = null;
    }
    updateArmButtons(); updateLoopReadout(); drawLoopOverlay();
  }
  function cancelLoopSelection() {
    // Esc: abandon a half-made loop (start chosen, no end yet) or just disarm the button
    if (state.loopA !== null && state.loopB === null) {
      if (prevLoop) [state.loopA, state.loopB] = prevLoop; else state.loopA = null;
    }
    prevLoop = null; state.arm = null;
    updateArmButtons(); updateLoopReadout(); drawLoopOverlay();
  }
  function clearLoop() {
    state.loopA = state.loopB = null; state.arm = null; prevLoop = null; clearCustomSegs();
    updateLoopReadout(); drawLoopOverlay(); updateArmButtons();
  }
  function updateArmButtons() {
    $('loopStartBtn').classList.toggle('armed', state.arm === 'start');
    $('loopEndBtn').classList.toggle('armed', state.arm === 'end');
    $('loopStartBtn').textContent = state.arm === 'start' ? 'Click the first note…' : 'Set loop start';
    $('loopEndBtn').textContent = state.arm === 'end' ? 'Click the last note…' : 'Set loop end';
    const pr = $('loopPrompt');
    pr.hidden = !state.arm;
    pr.textContent = state.arm === 'start' ? 'Click the first note of the loop · Esc to cancel'
      : state.arm === 'end' ? 'Now click the last note of the loop · Esc to cancel' : '';
    $('stave').classList.toggle('picking', !!state.arm);
  }
  function updateLoopReadout() {
    const r = $('loopReadout');
    if (!state.key) { r.textContent = ''; return; }
    const seq = scaleSequence().all;
    const nm = (i) => `${spelledName(writtenSpell(seq[i]))} (note ${i + 1})`;
    const range = loopRange();
    const dirTxt = { fwd: '', rev: ' · reversed', pingpong: ' · back & forth (up & down)' }[state.direction];
    const zn = !manualRange() ? zonesNow() : [];
    if (zn.length) r.textContent = 'Looping ' + zn.map((z) => { const ps = []; z.segs.forEach(([a, b]) => { for (let i = a; i <= b; i++) ps.push(seq[i]); });
        const lo = ps.indexOf(Math.min(...ps)), hi = ps.indexOf(Math.max(...ps));
        // v42: "Looping Bottom end · B♭3–B♭4 up and down · 16 notes"; edited: "Looping Bottom end (edited) · … · n notes"
        const played = loopCycle(seq, z.segs).length;   // v43: a closing note that repeats the first one is played once
        return `${z.label} · ${spelledName(writtenSpell(ps[lo]))}–${spelledName(writtenSpell(ps[hi]))} up and down · ${ps.length} note${ps.length === 1 ? '' : 's'}${played < ps.length ? ` · plays as ${/^(8|11|18)\b/.test(String(played)) ? 'an' : 'a'} ${played}-note round trip` : ''}`; }).join(', then ');
    else if (range) { const cnt = range[1] - range[0] + 1, played = state.direction !== 'pingpong' ? loopCycle(seq, [range]).length : cnt;   // v43
      r.textContent = `Looping ${nm(range[0])} → ${nm(range[1])} · ${cnt} notes${played < cnt ? ` · plays as ${/^(8|11|18)\b/.test(String(played)) ? 'an' : 'a'} ${played}-note round trip` : ''}${dirTxt}`; }
    else if (state.loopA !== null) r.textContent = `Loop start: ${nm(state.loopA)} – now click the last note`;
    else r.textContent = state.loopMode === 'whole' ? 'Looping the whole exercise'
      : state.loopMode === 'cont' ? `Continuous loop · ${seq.length} notes` : 'No section loop set';
    if (!range && state.loopA === null && dirTxt) r.textContent += dirTxt;
    updateNudgeButtons();   // v41
  }

  // stave clicks: press and hold a note to sustain it; Shift-click (or an armed button) sets loop points
  const staveEl = $('stave');
  // find the note under (or nearest to) the pointer, so stems, beams and near-misses still count
  function noteAtPointer(e) {
    const g = e.target.closest && e.target.closest('.vf-stavenote');
    if (g) { const h = staveNoteEls.find((n) => n.el === g); if (h) return h; }
    const svg = staveEl.querySelector('svg');
    if (!svg || !staveNoteEls.length) return null;
    const pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY;
    const p = pt.matrixTransform(svg.getScreenCTM().inverse());
    let best = null, bestD = 16;
    staveNoteEls.forEach((n) => {
      if (!n.el) return;
      const box = lineBoxes[n.line];
      if (box && (p.y < box.y1 || p.y > box.y2)) return;
      const bb = n.el.getBBox();
      const d = Math.abs(p.x - (bb.x + bb.width / 2));
      if (d < bestD) { bestD = d; best = n; }
    });
    return best;
  }
  staveEl.addEventListener('pointerdown', (e) => {
    const hit = noteAtPointer(e);
    if (!hit) return;
    e.preventDefault();
    if (hit.block) {      // chords mode: clicking the chord plays it on the piano
      e.preventDefault();
      loadBank('piano').then(async (bk) => { await ensureAudio(); bk.sampler.triggerAttackRelease(hit.blockNotes || [], 1.5, Tone.immediate(), 0.7); });
      return;
    }
    if (state.mode === 'scales' && hit.seqIndex !== null && (state.arm || e.shiftKey)) {
      // armed button, or Shift-click: the first pick sets the start, and the next click (no Shift needed) sets the end
      const ovc = patternOverlay(), which = state.arm || 'start';
      setLoopPoint(which, ovc ? (ovLoopIndex(ovc, hit.seqIndex, which) ?? hit.seqIndex) : hit.seqIndex);
      return;
    }
    if (state.mode === 'scales' && hit.seqIndex !== null && !state.arm && loopClickEdit(hit.seqIndex)) { e.preventDefault(); return; }   // v42
    stopPlayback();
    staveEl.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, hit.midi);
    noteOn(hit.midi);
  });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((t) => staveEl.addEventListener(t, (e) => endPointer(e)));

  // redraw when the stave area changes size
  let resizeTimer = null;
  new ResizeObserver(() => {
    const fit = window.matchMedia && window.matchMedia('(min-width: 861px) and (min-height: 540px)').matches;
    const dw = Math.abs(staveEl.clientWidth - lastWidth), dh = Math.abs(staveEl.clientHeight - lastHeight);
    if (dw < 4 && !(((state.mode === 'prog' || (state.mode === 'chords' && scoreCache && scoreCache.windowed)) && dh >= 4) || (fit && state.mode === 'scales' && state.key && dh >= 12))) return;
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(drawStave, 80);
  }).observe(staveEl);
  if ($('chordList')) {
    let lastCardW = 0, lastCardH = 0;
    new ResizeObserver(() => {
      if (state.mode !== 'chords' || state.drill) return;
      const el = $('chordList'); if (!el) return;
      const w = el.clientWidth, h = el.clientHeight;
      if (Math.abs(w - lastCardW) < 4 && Math.abs(h - lastCardH) < 4) return;
      lastCardW = w; lastCardH = h;
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => { if (state.mode === 'chords' && !state.drill) renderChordBoard(true); }, 80);
    }).observe($('chordList'));
  }

  // ---------- read-outs ----------
  const setTxt = (id, v) => { const e = $(id); if (e && e.textContent !== v) e.textContent = v; };   // (a same-text write still restyles the page)
  function updateText() {
    const w = state.current;
    setTxt('writtenName', spelledName(writtenSpell(w, state.curHint)));
    setTxt('concertName', spelledName(concertSpell(w, state.curHint)));
    setTxt('freq', freq(w + TRANSPOSE).toFixed(1) + ' Hz');
    setTxt('register', register(w));
    setTxt('midiNums', `${w} / ${w + TRANSPOSE}`);
  }
  function updateInfo() { updateText(); if (state.key) markStave(); else drawStave(); }

  function updateKeyReadout() {
    const r = $('keyReadout');
    if (!state.key) { r.innerHTML = 'Single-note mode: press any key or note. Choose a key above to see its scale across the whole range.'; return; }
    const k = state.key, ck = concertKey(k);
    const form = k.mode === 'minor' ? ` · ${state.minorForm} minor` + (state.minorForm === 'melodic' ? ' (jazz melodic minor: same up and down)' : '') : '';
    const seq = scaleSequence();
    const ends = spelledName(writtenSpell(seq.all[seq.all.length - 1]));
    r.innerHTML = `Written <strong>${keyLabel(k)}</strong> (${sigText(k)}) sounds as concert <strong>${keyLabel(ck)}</strong> (${sigText(ck)})${form} · `
      + `range ${spelledName(writtenSpell(seq.notes[0]))} to ${spelledName(writtenSpell(seq.notes[seq.notes.length - 1]))} (written)`
      + `${state.pattern !== 'straight' ? ' · ' + curPattern().label : ''} · `
      + (seq.cyclic ? `<strong>Continuous loop · ${seq.all.length} notes</strong> (wraps ${spelledName(writtenSpell(seq.all[seq.all.length - 1]))} → ${spelledName(writtenSpell(seq.all[0]))})`
        : `${seq.all.length} notes, ending on ${ends}`);
  }

  // ---------- audio ----------
  // 'interactive' latency for live playing; scheduled playback uses Tone's look-ahead on the audio clock
  // "Smoother sound on tablets": saved as saxStudio.smoothAudio ('1' on, '0' off, missing = automatic: touch screen and
  // 8 or fewer processor cores). It needs a bigger audio buffer, so it is read once when Practice opens.
  const SM = window.__smoothAudio || null;
  const SMOOTH = !!(SM && SM.on());
  document.documentElement.classList.toggle('smooth-audio', SMOOTH);
  Tone.setContext(new Tone.Context(SMOOTH
    ? { latencyHint: 'playback', lookAhead: 0.2, updateInterval: 0.05 }    // bigger buffer, more room before each note is due
    : { latencyHint: 'interactive', lookAhead: 0.1 }));                    // desktop: unchanged (5 ms timing rule)
  const mainCtx = Tone.getContext();
  // the sound reaches the speaker outputLatency after the audio clock says so: when smoothing, draw highlights then
  const visualLag = () => { const r = mainCtx.rawContext; return Math.min(0.25, Math.max(0, (r.outputLatency || 0) || (r.baseLatency || 0))); };
  if (SMOOTH) { const dr = Tone.getDraw(), sched = dr.schedule.bind(dr); dr.schedule = (fn, time) => sched(fn, time + visualLag()); }
  const volume = new Tone.Volume(-6).toDestination();
  // Tone.Offline swaps the global context while rendering (and doesn't restore it if the render throws):
  // make sure the live context is always the global one again
  const restoreCtx = () => { if (Tone.getContext() !== mainCtx) Tone.setContext(mainCtx); };
  async function safeOffline(fn, dur, ch) { try { return await Tone.Offline(fn, dur, ch); } finally { restoreCtx(); } }
  function showAudioState() {
    const st = mainCtx.state, on = st === 'running';
    const b = $('audioState');
    // (written only when it changes: a needless write every second restyled the page, which made an open
    // drop-down list jump back to its selected item)
    if (b) { const tx = on ? '🔊 Sound: on' : st === 'closed' ? '⛔ Sound: closed' : '🔇 Sound: off – click', cl = 'audio-state ' + (on ? 'on' : 'off'); if (b.textContent !== tx) b.textContent = tx; if (b.className !== cl) b.className = cl; }
    const ban = $('soundBanner'); if (ban && ban.hidden !== on) ban.hidden = on;
  }
  mainCtx.rawContext.addEventListener('statechange', showAudioState);
  showAudioState();
  setInterval(showAudioState, 1000);      // (some browsers don't fire statechange for every change)
  // clicking the indicator / banner is itself a gesture (the early unlock in index.html resumes the context)
  ['audioState', 'soundBanner'].forEach((id) => $(id) && $(id).addEventListener('click', async () => {
    await ensureAudio(); showAudioState();
    // a short test tone through the main output, so it is easy to check the sound really works
    if (id === 'audioState' && mainCtx.state === 'running') {
      const beep = new Tone.Synth({ oscillator: { type: 'sine' }, envelope: { attack: 0.01, decay: 0.2, sustain: 0.3, release: 0.2 } }).connect(volume);
      beep.triggerAttackRelease('A4', 0.25, Tone.now() + 0.02, 0.6); setTimeout(() => beep.dispose(), 1500);
    }
  }));
  const reverb = new Tone.Reverb({ decay: SMOOTH ? 1.0 : 1.8, preDelay: 0.005, wet: 0.14 }).connect(volume);   // (a shorter tail is cheaper to compute)
  const trimmed = {};            // tone -> { note: AudioBuffer } (onset-aligned)
  const sampleOnsets = {};       // tone -> { note: onset (s) measured in the untrimmed sample }
  const sampleInfo = {};         // tone -> Map(concert midi -> { note, peak })
  // Tone.Sampler plays the nearest sample (preferring the one above) at a changed rate, which also
  // speeds up or slows down the 10 ms pre-roll; this returns the real-time pre-roll for a written note
  function prerollFor(w, tone = state.tone) {
    const info = sampleInfo[tone], c = w + TRANSPOSE;
    if (!info) return { pre: PREROLL, s: null };
    for (let e = 0; e < 96; e++) {
      if (info.has(c + e)) return { pre: PREROLL / Math.pow(2, -e / 12), s: info.get(c + e) };
      if (info.has(c - e)) return { pre: PREROLL / Math.pow(2, e / 12), s: info.get(c - e) };
    }
    return { pre: PREROLL, s: null };
  }
  const rawBufs = {};            // tone -> { note: AudioBuffer } as decoded (only for the timing comparison)

  function loadScript(src) {
    return new Promise((res, rej) => {
      const s = document.createElement('script');
      s.src = src; s.onload = res; s.onerror = () => rej(new Error('Could not load ' + src));
      document.head.appendChild(s);
    });
  }
  // Smooth mode keeps only what the view needs in memory (a tablet may have 3 GB in all). Idle only: never while playing.
  const audioBusy = () => { try { return Tone.getTransport().state === 'started'; } catch (e) { return false; } };
  // Decode a few samples at a time when smoothing (each decoded file is several MB, and all at once is the memory peak)
  async function eachPool(entries, fn, width = 3) {
    if (!SMOOTH) { await Promise.all(entries.map(fn)); return; }
    let i = 0;
    await Promise.all(Array.from({ length: width }, async () => { while (i < entries.length) await fn(entries[i++]); }));
  }
  // Smooth mode, piano only: the recordings are long stereo (6–23 s). Keep the first 8 s (more than any chord is held) with a
  // short fade-out, as one channel. Halves the memory twice over; on a tablet speaker the stereo width is hardly audible.
  function leanPiano(buf) {
    const sr = buf.sampleRate, len = Math.min(buf.length, Math.round(sr * 8)), out = new AudioBuffer({ length: len, numberOfChannels: 1, sampleRate: sr });
    const dst = out.getChannelData(0), a = buf.getChannelData(0), b = buf.numberOfChannels > 1 ? buf.getChannelData(1) : a;
    for (let i = 0; i < len; i++) dst[i] = (a[i] + b[i]) * 0.5;
    const fade = Math.min(len, Math.round(sr * 0.5));
    if (len < buf.length) for (let i = 0; i < fade; i++) dst[len - 1 - i] *= i / fade;
    return out;
  }
  function releaseTone(name) {
    const s = samplers[name];
    if (s) { try { s.releaseAll(); s.disconnect(); s.dispose(); } catch (e) { /* already gone */ } }
    delete samplers[name]; delete trimmed[name]; delete rawBufs[name]; delete sampleInfo[name]; delete sampleOnsets[name]; delete loading[name];
    if (window.SAX_SAMPLES) delete window.SAX_SAMPLES[name];
  }
  function pruneTones(keep) {
    if (!SMOOTH || audioBusy()) return;
    Object.keys(samplers).forEach((n) => { if (n !== keep) releaseTone(n); });
  }
  function dataUrlToArrayBuffer(url) {
    const bin = atob(url.slice(url.indexOf(',') + 1));
    const buf = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i);
    return buf.buffer;
  }
  async function loadTone(name) {
    if (samplers[name]) return samplers[name];
    if (loading[name]) return loading[name];
    loading[name] = (async () => {
      if (!(window.SAX_SAMPLES && window.SAX_SAMPLES[name])) await loadScript(TONE_FILES[name]);
      const data = window.SAX_SAMPLES[name];
      const urls = {}, bufs = {}, ons = {}, raws = {};
      const failed = [];
      await eachPool(Object.entries(data), async ([note, url]) => {
        let audio;
        try { audio = await mainCtx.rawContext.decodeAudioData(dataUrlToArrayBuffer(url)); }
        catch (err) { failed.push(note); console.error(`Could not decode sax sample ${name} ${note}`, err); return; }
        // measure where the note really starts (decoders also add different amounts of padding) and trim to it
        ons[note] = onsetOf(audio); raws[note] = audio;
        bufs[note] = trimTo(audio, ons[note] - PREROLL);
        urls[note] = new Tone.ToneAudioBuffer(bufs[note]);
      });
      if (!Object.keys(urls).length) throw new Error(`None of the ${name} sax samples could be decoded`);
      if (failed.length) setStatus(`${failed.length} sax samples failed to decode (see console)`, 'error');
      trimmed[name] = bufs; sampleOnsets[name] = ons; rawBufs[name] = SMOOTH ? {} : raws;   // (smooth: do not keep a second, untrimmed copy)
      // level reference and pitch of each trimmed sample (used for pitch-shift compensation and the timing test)
      sampleInfo[name] = new Map(Object.entries(bufs).map(([note, b]) => [Tone.Frequency(note).toMidi(),
        { note, peak: envOnset(raws[note].getChannelData(0), b.sampleRate, 0, b.sampleRate, null, true) }]));   // the peak the onset was measured against
      const sampler = new Tone.Sampler({ urls, attack: SAMPLER_ATTACK, release: SMOOTH ? 0.25 : 0.35, curve: 'exponential' });
      sampler.connect(reverb);
      samplers[name] = sampler;
      if (SMOOTH) { if (window.SAX_SAMPLES) delete window.SAX_SAMPLES[name]; pruneTones(name); }   // drop the encoded text and the other tones
      return sampler;
    })();
    loading[name].catch(() => { delete loading[name]; });     // allow a retry after a failure
    return loading[name];
  }
  // onset = first point where a sliding 2 ms RMS envelope reaches 20 % (-14 dB) of its peak within the window.
  // Used both to trim the samples and (in timingTest) to measure the rendered audio, so the two agree.
  function envOnset(d, sr, a, z, absThr = null, wantPeak = false) {
    const W = Math.round(sr * 0.002), H = Math.max(1, Math.round(sr * 0.00025));
    a = Math.max(0, a); z = Math.min(d.length, z);
    if (z - a <= W) return null;
    const env = [];
    let s = 0; for (let j = a; j < a + W; j++) s += d[j] * d[j];
    for (let i = a; i + W <= z; i += H) {
      env.push(Math.sqrt(Math.max(0, s) / W));
      for (let j = i; j < i + H && j + W < z; j++) s += d[j + W] * d[j + W] - d[j] * d[j];
    }
    const peak = Math.max(...env);
    if (wantPeak) return peak;
    if (!(peak > 1e-5)) return null;
    const k = env.findIndex((v) => v >= (absThr ?? 0.2 * peak));
    if (k < 0) return null;
    return (a + k * H + W / 2) / sr;      // centre of the first qualifying window
  }
  function onsetOf(buf) { const d = buf.getChannelData(0); return envOnset(d, buf.sampleRate, 0, buf.sampleRate) || 0; }
  // returns the buffer starting at `start` seconds; a negative start pads with silence (for notes that begin
  // less than PREROLL into their file, so every trimmed sample has the same 10 ms lead-in)
  function trimTo(buf, start) {
    const sr = buf.sampleRate, s0 = Math.round(start * sr), pad = Math.max(0, -s0), from = Math.max(0, s0);
    const len = buf.length - from + pad;
    const out = new AudioBuffer({ length: len, numberOfChannels: buf.numberOfChannels, sampleRate: sr });
    for (let c = 0; c < buf.numberOfChannels; c++) {
      const dst = out.getChannelData(c);
      dst.set(buf.getChannelData(c).subarray(from), pad);
      if (!pad) {
        const fade = Math.min(len, Math.round(sr * 0.002));   // 2 ms fade-in so the cut never clicks
        for (let i = 0; i < fade; i++) dst[i] *= i / fade;
      }
    }
    return out;
  }
  // resume the audio context (call from a gesture); never blocks for more than 0.5 s, so a stuck
  // resume can't stop playback starting, and never leaves an offline context as the global one
  async function ensureAudio(maxWait = 500) {
    restoreCtx();
    if (mainCtx.state === 'running') return;
    try { await Promise.race([mainCtx.resume(), new Promise((r) => setTimeout(r, maxWait))]); }
    catch (err) { console.warn('Audio resume failed', err); }
    showAudioState();
  }
  const toneNote = (w) => Tone.Frequency(w + TRANSPOSE, 'midi').toNote();

  async function noteOn(w, velocity = 0.85) {
    if (!inRange(w)) return;
    const sampler = samplers[state.tone];
    state.current = w;
    if (state.sounding !== null && sampler) sampler.triggerRelease(toneNote(state.sounding), Tone.immediate());
    state.sounding = w;
    highlight();
    updateInfo();
    // first touch: the context may take a moment to start (Firefox can take ~1 s); wait for it, and if the
    // key was already released meanwhile still play a short note so the first press is never silent
    const resumed = mainCtx.state === 'running' ? null : ensureAudio(3000);
    if (!sampler) return;
    if (resumed) {
      await resumed;
      if (state.sounding !== w) { if (state.sounding === null) sampler.triggerAttackRelease(toneNote(w), 0.5, Tone.immediate(), velocity); return; }
    }
    sampler.triggerAttack(toneNote(w), Tone.immediate(), velocity);   // live: play now, not after the look-ahead
  }
  function noteOff(w) {
    if (state.sounding !== w) return;
    const sampler = samplers[state.tone];
    if (sampler) sampler.triggerRelease(toneNote(w), Tone.immediate());
    state.sounding = null;
    highlight();
    markStave();
  }
  function allOff() {
    Object.values(samplers).forEach((s) => s.releaseAll());
    state.sounding = null; highlight(); markStave();
  }

  // ---------- playback engine ----------
  // Everything is scheduled on the audio clock. One Tone.Loop ticks once per crotchet beat on the Transport;
  // each tick is called ~100 ms ahead with the exact AudioContext time of that beat, and every note, click and
  // UI update inside the beat is scheduled at an exact time from it (Tone.Draw keeps the UI in step with the audio).
  // Settings (tempo, rhythm, loop, direction, metronome) are read once per beat, so changes land on the next beat.
  let naturalEnd = false;
  let loop = null, metroLoop = null, playState = 'idle', grooveOpts = { click: true, drums: false };   // idle | starting | counting | playing | metro
  const transport = Tone.getTransport();
  const clickVol = new Tone.Volume(state.clickVol).toDestination();
  const makeClick = () => new Tone.Synth({ oscillator: { type: 'triangle' }, envelope: { attack: 0.001, decay: 0.05, sustain: 0, release: 0.02 } });
  const click = makeClick().connect(clickVol);
  const clickOn = (c, time, accent) => c.triggerAttackRelease(accent ? 'A6' : 'D6', 0.03, time, accent ? 1 : 0.55);
  const isPlaying = () => playState !== 'idle' && playState !== 'metro';
  function showCount(n) {
    const el = $('countdown');
    if (n === null) { el.hidden = true; return; }
    el.hidden = false; el.textContent = n;
    el.classList.remove('beat'); void el.offsetWidth; el.classList.add('beat');
  }
  let lightTimer = null;
  function flashBeat(accent, n) {
    const el = $('beatLight');
    el.classList.remove('on', 'accent'); if (!SMOOTH) void el.offsetWidth;   // (the forced layout is skipped when smoothing)
    el.classList.add('on'); if (accent) el.classList.add('accent');
    el.textContent = n;
    clearTimeout(lightTimer); lightTimer = setTimeout(() => el.classList.remove('on', 'accent'), 110);
  }

  // Pitch iterator: walks the exercise (or the section loop) forwards, backwards or up-and-down.
  function makeIterator(seq, once = false) {
    const base = makeBaseIterator(seq, once), zit = makeZoneIterator(once);
    return () => { const Z = zoneRangesForEngine(seq); if (Z.length) { const i = zit(Z); if (i !== null) return i; } return base(); };
  }
  function makeBaseIterator(seq, once = false) {
    let pos = null, step = 1, prev = null, ended = false;
    const bounds = () => {
      const m = engManual();
      if (m) {   // v30: a set loop is played as a loop even in a playlist pass (it repeats until Stop)
        const a = Math.max(0, Math.min(m[0], seq.length - 1)), b = Math.max(0, Math.min(m[1], seq.length - 1));
        return { a, b, loop: true };
      }
      if (once) return { a: 0, b: seq.length - 1, loop: false };    // play-through-keys: one pass per key
      const r = engLoop ? null : loopRange();   // v41: with an engine copy, its zones are handled by the zone iterator
      return r ? { a: r[0], b: r[1], loop: true } : { a: 0, b: seq.length - 1, loop: state.loopMode !== 'off' };
    };
    return () => {
      if (ended) return null;
      let { a, b, loop: looping } = bounds();
      const dir = state.direction;
      let cand;
      if (pos === null || pos < a || pos > b) { step = dir === 'rev' ? -1 : 1; cand = dir === 'rev' ? b : a; }
      else {
        if (dir === 'fwd') step = 1; else if (dir === 'rev') step = -1;
        cand = pos + step;
        if (cand < a || cand > b) {
          if (dir === 'pingpong' && b > a) {
            if (step === -1 && looping) notePass++;             // v40: the way back down is a cycle of its own
            if (step === -1 && looping && engPending) { engApplyPending(); ({ a, b } = bounds()); }   // v41
            if (step === -1 && !looping) { ended = true; return null; }   // one up-and-down pass done
            step = -step; cand = pos + step;                              // turn round without repeating the end note
          } else if (looping) {
            notePass++;                                    // v40: the loop starts again
            if (engPending) { engApplyPending(); ({ a, b } = bounds()); }   // v41: a nudge takes effect here, at the pass boundary
            cand = step > 0 ? a : b;
            if (seq[cand] === prev && b > a) cand += step;                // never the same pitch twice at the wrap
          } else { ended = true; return null; }
        }
      }
      pos = cand; prev = seq[pos];
      return pos;
    };
  }

  // v40: counts cycles (a set loop, a zone, a looped scale starting again). The intonation monitor shows its
  // results after each completed cycle. It does not affect what is played or when.
  let notePass = 0;
  // One run of the exercise. play(midi, durSec, time, velocity) and clickFn(time, accent) do the sound,
  // so the same code drives live playback and the offline timing test.
  // segs (optional, "Play through keys"): [{ key, value, seq }] played one pass each, back to back; each new key
  // starts on the next barline (the beats in between keep the metronome and drums going), and with Repeat on the
  // whole chain starts again from the first key.
  // Random order: each pass through the range is shuffled afresh (segs arrive already shuffled for the first
  // pass), never starting a pass on the key that ended the last one. Pause: whole bars of rest before the next key,
  // counted from the barline after a key ends; the metronome and drums keep going and "Next: …" is shown.
  function peekable(iter) {
    let buf, has = false;
    return {
      next() { if (has) { has = false; return buf; } return iter(); },
      peek() { if (!has) { buf = iter(); has = true; } return buf; },
    };
  }
  // Identify a playlist / thru row by its unique id or row index, not by key value alone.
  // Modes of a key all share the parent key as `value`, so matching on value would always
  // land on the first row (Ionian) and then stall, looping the second (Dorian).
  function segIndex(list, ref) {
    if (!list || !ref) return -1;
    if (ref.id) {
      const i = list.findIndex((s) => s.id === ref.id);
      if (i >= 0) return i;
    }
    if (ref.ki != null) {
      const i = list.findIndex((s) => s.ki === ref.ki);
      if (i >= 0) return i;
    }
    if (ref.rowKey) {
      const hits = [];
      list.forEach((s, i) => { if (s.rowKey === ref.rowKey || s.value === ref.rowKey) hits.push(i); });
      if (hits.length === 1) return hits[0];
    }
    if (ref.value) {
      const hits = [];
      list.forEach((s, i) => { if (s.value === ref.value) hits.push(i); });
      if (hits.length === 1) return hits[0];
    }
    return -1;
  }
  function sameSeg(a, b) {
    if (!a || !b) return false;
    if (a.id || b.id) return !!(a.id && b.id && a.id === b.id);
    if (a.ki != null || b.ki != null) return a.ki != null && a.ki === b.ki;
    if (a.rowKey || b.rowKey) return !!(a.rowKey && b.rowKey && a.rowKey === b.rowKey);
    return !!(a.value && b.value && a.value === b.value);
  }

  function createRun({ tr, seq, scale, countIn, play, clickFn, draw, getTempo, log, drum, segs = null, getSegs = null, random = false, pauseBars = 0, holdLast = false, startI = 0 }) {
    let segI = (segs && segs[startI]) ? startI : 0, nextI = null, waitUntil = null, passLeft = 0;
    const live = typeof getSegs === 'function';
    const pull = () => {
      if (!live) return segs;
      const list = getSegs() || [];
      segs = list;
      return list;
    };
    if (segs && segs[segI]) seq = segs[segI].seq;
    if (segs && segs[segI] && segs[segI].reps) passLeft = Math.max(1, segs[segI].reps) - 1;
    // v34: the row being played, kept by identity. The live list can change under the run (a row is unticked), and
    // then an index alone would point at a different row.
    let curSeg = (segs && segs[segI]) ? segs[segI] : null;
    let queuedJump = null;   // v34: a row chosen in the play list; played from the next barline
    let queuedStop = false;  // v34: every row unticked while playing; stop at the next barline
    let next = peekable(makeIterator(seq, !!segs));
    let lastMidi = seq && seq.length ? seq[seq.length - 1] : null;
    const holdingNow = () => {
      if (loopRange()) return false;
      if (state.thruHoldLast === false) return false;
      if (holdLast === false) return false;
      if (state.finishing) return true;
      // v37: hold the last tonic of each key (to the barline) before the pause and the next key, in every Repeat mode.
      // Only a same-key continuation (x2 repeats, or a single key looping in Continuous/Whole) carries straight on.
      if (segs) return !moreSegs() || nextRowDiffers();
      if (state.loopMode !== 'off') return false;  // a single Continuous/Whole loop is still going
      return true;
    };
    // v37: is the row that comes after this key a different row? (does not change anything)
    const nextRowDiffers = () => {
      const list = pull();
      if (!list || !list.length) return false;
      if (passLeft > 0 && segIndex(list, curRef()) >= 0) return false;
      const ni = nextAfter(list, listWrap());
      if (ni == null || !list[ni]) return false;
      return !sameSeg(curRef(), list[ni]);
    };
    // v37: a playlist run starts again from its first ticked row only when Repeat is Continuous / Whole exercise,
    // or when "Loop this scale" is ticked. Otherwise the last ticked row ends the run.
    const listWrap = () => state.loopMode !== 'off'
      || !!(live && window.__spl && window.__spl.loopList && window.__spl.loopList());
    let b = 0, curTempo = null, pendingRep = null, done = false, stopAfterRoot = false;
    let rootPc = scale ? rootPcOf(segs && segs[segI] ? segs[segI].key : state.key) : null;
    const curRef = () => curSeg || ((segs && segs[segI]) ? segs[segI] : null);
    // v34: a chosen row is due and this is a clean point (a barline, or the end of the pattern): switch to it now.
    const takeJump = (time) => {
      if (queuedStop) { queuedStop = false; queuedJump = null; done = true; return false; }
      if (!queuedJump) return false;
      const q = queuedJump; queuedJump = null;
      const list = pull();
      const qi = list && list.length ? segIndex(list, q) : -1;
      if (qi < 0) return false;          // the chosen row is no longer ticked: carry on as before
      const same = sameSeg(curRef(), list[qi]);
      segI = qi; nextI = null; waitUntil = null;
      curSeg = list[qi];
      seq = curSeg.seq; next = peekable(makeIterator(seq, true));
      notePass++;   // v40
      passLeft = curSeg.reps ? Math.max(1, curSeg.reps) - 1 : 0;
      rootPc = scale ? rootPcOf(curSeg.key) : null;
      if (log) log.keyLog = (log.keyLog || []).concat([{ beat: b - 1 - countIn, label: curSeg.label, jump: true }]);
      if (draw && !same) { const sg = curSeg; Tone.getDraw().schedule(() => showPlayKey(sg), time); }
      else if (draw && window.__spl && window.__spl.onPlayKey) { const sg = curSeg; Tone.getDraw().schedule(() => window.__spl.onPlayKey(sg), time); }
      return true;
    };
    const nextAfter = (list, wrap) => {
      if (!list || !list.length) return null;
      const cur = curRef();
      const idx = segIndex(list, cur);
      if (idx >= 0) {
        if (idx < list.length - 1) return idx + 1;
        return wrap ? 0 : null;
      }
      // Current row was unticked: next ticked after it in list order (playlist hook), else first if wrapping.
      if (window.__spl && window.__spl.nextTickedAfter && cur && (cur.id || cur.rowKey || cur.value || cur.ki != null)) {
        const n = window.__spl.nextTickedAfter(cur.rowKey || cur.value, cur.id, cur.ki);
        if (n && n.k) {
          const ni = segIndex(list, { id: n.k.id, ki: n.ki, rowKey: n.k.key, value: n.k.key });
          if (ni >= 0) return ni;
        }
      }
      return wrap ? 0 : null;
    };
    const moreSegs = () => {
      if (state.finishing) return false;               // Finish on root: do not start the next key
      const list = pull();
      if (!list || !list.length) return false;          // every key unticked: finish this pass and stop
      if (passLeft > 0) return true;                    // this key still has repeats
      if (listWrap()) return true;
      return nextAfter(list, false) !== null;
    };
    const peekNext = () => {
      const list = pull();
      if (!list || !list.length) return null;
      if (passLeft > 0) {
        const idx = segIndex(list, curRef());
        if (idx >= 0) return idx;                       // same row, next repeat
        // this row was unticked mid-repeats: move on
        passLeft = 0;
      }
      const wrap = listWrap();
      if (random && wrap && list.length > 1) {
        const last = curRef();
        do { shuffleInPlace(list); } while (list[0] === last);
        segs = list;
        return 0;
      }
      return nextAfter(list, wrap);
    };
    const finishKey = (time, e, atBar) => {
      const staying = passLeft > 0;
      nextI = peekNext();
      if (nextI === null || nextI === undefined) { done = true; nextI = null; waitUntil = null; return false; }
      const nxt = segs[nextI];
      const sameKey = staying || sameSeg(curRef(), nxt);
      // Continuous, or another pass of the same row: go straight on, no pause and no wait for a barline.
      // Different modes of the same parent key are different rows, so Repeat Off / Whole use the pause setting.
      // v37: Continuous is seamless only when the same key carries on; between two different playlist keys
      // there is the long tonic and the pause, as with Repeat Off.
      const seamless = sameKey;
      if (staying) passLeft -= 1;
      else passLeft = nxt && nxt.reps ? Math.max(1, nxt.reps) - 1 : 0;
      if (seamless) {
        waitUntil = e;
        return true;
      }
      waitUntil = (atBar ? e : e - (e % 4) + 4) + 4 * pauseBars;
      if (draw && pauseBars > 0 && !staying) { if (nxt) Tone.getDraw().schedule(() => showNextKey(nxt), time); }
      return false;
    };
    const advance = (time) => {
      const same = sameSeg(curRef(), segs && nextI != null ? segs[nextI] : null);
      segI = nextI; nextI = null; waitUntil = null;
      if (!segs || !segs[segI]) { done = true; return; }
      curSeg = segs[segI];   // v34
      seq = segs[segI].seq; next = peekable(makeIterator(seq, true));
      notePass++;   // v40
      rootPc = rootPcOf(segs[segI].key);
      if (log) log.keyLog = (log.keyLog || []).concat([{ beat: b - 1 - countIn, label: segs[segI].label }]);
      if (draw && !same) { const sg = segs[segI]; Tone.getDraw().schedule(() => showPlayKey(sg), time); }
    };
    const lp = new Tone.Loop((time) => {
      const tempo = getTempo(b);
      if (tempo !== curTempo) { tr.bpm.setValueAtTime(tempo, time); curTempo = tempo; }   // tempo changes on the beat
      const spb = 60 / tempo;
      const beat = b++;
      if (beat < countIn) {
        clickFn(time, beat % 4 === 0);
        if (log) log.push({ kind: 'click', t: time, beat: beat - countIn });
        if (draw) Tone.getDraw().schedule(() => { showCount(countIn - beat); flashBeat(beat % 4 === 0, (beat % 4) + 1); }, time);
        return;
      }
      const e = beat - countIn;
      if (done) {
        lp.stop();
        if (draw) Tone.getDraw().schedule(() => { naturalEnd = true; stopPlayback(); }, time);   // reached the end by itself (the scale play list moves on)
        return;
      }
      if (e === 0 && draw) Tone.getDraw().schedule(() => { showCount(null); if (playState === 'counting') { playState = 'playing'; setPlayLabel(); } }, time);
      if (state.metroOn) {
        const bi = e % 4;
        if (!state.twoFour || bi % 2 === 1) {
          clickFn(time, accentAny() ? state.beatAccents[bi * 2] : (!state.twoFour && bi === 0));   // v36: chosen beat accents
          if (log) log.push({ kind: 'click', t: time, beat: e });
        }
        if (accentAny()) andClick((t, a) => { clickFn(t, a); if (log) log.push({ kind: 'click', t, beat: e + (t - time) / spb, and: true }); }, time, e, spb, swungRhythm());
      }
      if (drum && state.drumsOn) drum(time, e, spb);
      if (draw) Tone.getDraw().schedule(() => flashBeat(e % 4 === 0, (e % 4) + 1), time);
      const [rk, R] = rhythmOf();
      const span = R.span || 1, cp = e % span;            // two-beat cells: which half of the cell this beat is
      // v34: switch to a row chosen in the play list at the next barline (on the beat grid, so timing is unchanged).
      // A pause between keys is cut short by it.
      if ((queuedJump || queuedStop) && !pendingRep && e % 4 === 0) takeJump(time);
      if (done) {
        lp.stop();
        if (draw) Tone.getDraw().schedule(() => { naturalEnd = true; stopPlayback(); }, time);
        return;
      }
      if (waitUntil !== null) { if (e < waitUntil || pendingRep) return; advance(time); }
      const slots = cellSlots(R);
      for (let j = 0; j < slots.length; j++) {
        if (Math.floor(slots[j].off + 1e-9) !== cp) continue;
        let idx, rep;
        let lastOfKey = false;
        if (pendingRep) { ({ idx, rep } = pendingRep); pendingRep = null; lastOfKey = holdingNow() && next.peek() === null && (!moreSegs() || (segs && nextRowDiffers())); }
        else {
          if (stopAfterRoot) { done = true; break; }
          idx = next.next(); rep = 0;
          if (idx === null && scale && lastMidi != null && rootPc != null && mod(lastMidi, 12) !== rootPc && (state.finishing || !moreSegs() || (segs && nextRowDiffers()))) {   // v37: also before the next playlist key
            // The cycle ran out short of the root (common on F♯ and B, where the range starts mid-scale): walk to it, then hold.
            // v37: use the key of the row being played (the engine's rootPc), not whatever key the screen shows
            let extra;
            const rowKey = segs && curRef() && curRef().key;
            if (rowKey && state.key && rowKey !== state.key) {
              const savedKey = state.key; state.key = rowKey;
              try { extra = stepsToNearestRoot(lastMidi, notesFromStart(exerciseNotes()), rootPc); } finally { state.key = savedKey; }
            } else extra = stepsToNearestRoot(lastMidi, notesFromStart(exerciseNotes()), rootPc);
            if (extra.length) {
              seq = extra;
              next = peekable(makeIterator(seq, true));
              idx = next.next();
            }
          }
          if (idx === null && (queuedJump || queuedStop)) { takeJump(time); if (done) break; idx = next.next(); }   // v34: end of the pattern is a clean point
          if (idx === null && moreSegs()) {
            // this key is finished: the next pass starts on the very next beat when the join is seamless
            const atBar = e % 4 === 0 && cp === 0 && j === 0;
            const seamless = finishKey(time, e, atBar);
            if (seamless) { advance(time); idx = next.next(); }
            else break;
          }
          if (idx === null) { done = true; break; }
          if ((R.repeat || 1) > 1) pendingRep = { idx, rep: 1 };
          const midiNow = seq[idx];
          const finishingRoot = !!(state.finishing && scale && midiNow != null && rootPc != null && mod(midiNow, 12) === rootPc && !pendingRep);
          lastOfKey = (finishingRoot || (holdingNow() && next.peek() === null && (!moreSegs() || (segs && nextRowDiffers())))) && !pendingRep;
        }
        const t = time + (slots[j].off - cp) * spb;
        const startBeat = e - cp + slots[j].off;
        const remain = 4 - (((startBeat % 4) + 4) % 4);
        const d = (lastOfKey && remain > slots[j].dur + 1e-9 ? remain : slots[j].dur) * spb;
        const midi = seq[idx];
        const vel = state.accents ? (noteAccent(rk, { start: startBeat }, j) ? 1 : 0.55) : 0.8;
        // a grace note is crushed in just before the beat, so the main note still lands exactly on it
        const passAt = notePass, idxAt = idx;   // v40: captured now (peek() below may look ahead into the next cycle)
        const gr = rep === 0 && seq.grace ? seq.grace[idx] : null;
        if (gr !== null && gr !== undefined) { const gd = Math.min(0.06, d * 0.3); play(gr, gd, t - gd, vel * 0.7); if (log) log.push({ kind: 'grace', t: t - gd, beat: e - cp + slots[j].off, midi: gr, idx }); }
        play(midi, d * 0.95, t, vel);
        lastMidi = midi;
        if (log) log.push({ kind: 'note', t, beat: e - cp + slots[j].off, midi, idx, seg: segI, durBeats: d / spb, lastOfKey: !!lastOfKey });
        if (state.finishing && scale && mod(midi, 12) === rootPc && !pendingRep) stopAfterRoot = true;
        if (draw) {
          const key = `${idx}:${rep}`;
          const hint = seq.dirs ? (seq.dirs[idx] > 0 ? 'sharp' : 'flat') : undefined;
          Tone.getDraw().schedule(() => {
            state.current = midi; state.sounding = midi; state.curHint = hint;
            state.playKey = scale ? key : null;
            highlight(); updateText();
            if (scale) markStave(); else drawStave();
            // the key wheel's chromatic "tuner" view follows the same scheduled note time
            document.dispatchEvent(new CustomEvent('sax:note', { detail: { midi, written: spelledName(writtenSpell(midi, hint)), concert: spelledName(concertSpell(midi, hint)), dur: d * 0.95, key: scale ? key : null, at: t, pass: passAt, idx: idxAt } }));
          }, t);
        }
      }
    }, '4n');
    // v34: the play list asks for another row; it starts at the next barline or when this pattern ends
    lp.queueSegJump = (ref) => { queuedJump = ref || null; queuedStop = false; };
    lp.queueStop = () => { queuedStop = true; queuedJump = null; };
    lp.currentSeg = () => curRef();
    return lp;
  }

  async function startPlayback() {
    if (state.mode === 'longtones') return;
    stopPlayback(); stopMetronome();
    playState = 'starting';
    engLoop = null; engPending = null;   // v41
    setPlayLabel();
    const resumed = ensureAudio();        // started synchronously inside the click/Space gesture
    let sampler = null;
    try { sampler = await loadTone(state.tone); } catch (err) { console.error(err); setStatus('Could not load sax samples', 'error'); }
    if (state.drumsOn) await tryBank('drums');
    if (state.mode !== 'scales') await tryBank('piano');
    await resumed;
    if (playState !== 'starting') return;            // stopped while loading
    if (state.mode !== 'scales') return startScore();
    const seq = state.key ? scaleSequence().all : chromaticSequence();
    const home = state.key ? { key: state.key, value: $('keySel').value } : null;
    const listRun = !!(window.__spl && window.__spl.isListRun && window.__spl.isListRun());
    const segs = listRun && window.__spl.playSegs ? (window.__spl.playSegs() || null) : thruSegs();
    const getSegs = (listRun && window.__spl.playSegs) ? (() => window.__spl.playSegs() || []) : null;
    if (segs && !listRun && state.thruRandom) shuffleInPlace(segs);
    thruHome = (segs && !listRun) ? home : null;
    let startI = 0;
    if (listRun && segs && segs.length && window.__spl && window.__spl.state) {
      const stt = window.__spl.state();
      const byId = (stt && (stt.curId || stt.curKi != null || stt.curValue)) ? segIndex(segs, { id: stt.curId, ki: stt.curKi, rowKey: stt.curValue }) : -1;
      if (byId >= 0) startI = byId;
      else if (stt && stt.qi >= 0 && segs[stt.qi]) startI = stt.qi;
    }
    const startSg = segs && segs[startI] ? segs[startI] : (segs && segs[0]);
    if (startSg && home && startSg.value !== home.value) showPlayKey(startSg, true);
    else if (startSg && listRun && window.__spl.onPlayKey) window.__spl.onPlayKey(startSg);
    transport.stop(); transport.cancel(); transport.position = 0;
    transport.bpm.value = state.tempo;
    state.finishing = false;
    const pauseBars = segs ? state.thruPause : 0;   // v37: the pause between keys applies in every Repeat mode
    loop = createRun({
      tr: transport, seq, scale: !!state.key, segs, getSegs, startI, random: !listRun && state.thruRandom, pauseBars, holdLast: state.thruHoldLast !== false, countIn: state.countIn, draw: true, getTempo: () => state.tempo,
      play: (midi, d, t, v) => sampler && sampler.triggerAttackRelease(toneNote(midi), d, t - prerollFor(midi).pre, v),
      clickFn: (t, accent) => clickOn(click, t, accent),
      drum: (time, e, spb) => drumBeat(time, e, spb, liveEmit),
    }).start(0);
    playState = state.countIn ? 'counting' : 'playing';
    transport.start('+0.1');     // (room for a grace note before the first beat)
    setPlayLabel();
    document.dispatchEvent(new CustomEvent('sax:play', { detail: wheelScaleInfo() }));
  }
  // ---- Play through keys ----
  // The keys after the selected one, following the key wheel's Order and direction
  // (fifths + sharps: C G D …; fourths / adding flats: C F B♭ …; chromatic: C D♭ D …),
  // same scale type; for enharmonic pairs the spelling with fewer sharps or flats (a tie goes to sharps).
  let thruHome = null;
  const LETTER_FIFTHS = [0, 2, 4, -1, 1, 3, 5];
  // Musical step: adding sharps is +7 (or +1 chromatic); adding flats is the other way.
  // Clockwise on the wheel matches sharps in Fifths/Chromatic, and flats in Fourths.
  const wheelStep = () => ((window.__keyWheel && window.__keyWheel.order() === 'chrom') ? 1 : 7) * (state.thruDir === 'flats' ? -1 : 1);
  const thruPosPc = (n) => mod(wheelStep() * (n - 1), 12);           // the major key at wheel position n (1 = C at the top)
  // the Key-menu entry for a scale type and root; enharmonic pairs take the spelling with fewer sharps or flats (tie: sharps)
  function keyChoice(mode, pc) {
    const sigOf = (k) => { const f = openKey(k) ? (k.acc < 0 ? -1 : k.acc) : sigCount(k); return Math.abs(f) * 2 + (f < 0 ? 1 : 0); };
    return [...$('keySel').querySelectorAll('option')].filter((o) => o.value.startsWith(mode + ':'))
      .map((o) => { const [m, l, a] = o.value.split(':'); return { key: { mode: m, letter: +l, acc: +a }, value: o.value }; })
      .filter((x) => rootPcOf(x.key) === pc).sort((x, y) => sigOf(x.key) - sigOf(y.key))[0] || null;
  }
  // the selected key's number round the wheel (minor keys sit inside their relative major)
  function keyWheelPos(k) {
    const majPc = mod(rootPcOf(k) + (modeInfo(k).ring === 'minor' ? 3 : 0), 12);
    for (let n = 1; n <= 12; n++) if (thruPosPc(n) === majPc) return n;
    return 1;
  }
  function syncThru(how) {
    const f = $('thruFrom'), t = $('thruTo'); if (!f) return;
    const k = state.key || { mode: 'major', letter: 0, acc: 0 };
    const opts = [];
    for (let n = 1; n <= 12; n++) {
      const pc = mod(thruPosPc(n) + (modeInfo(k).ring === 'minor' ? 9 : 0), 12), c = keyChoice(k.mode, pc);
      const nm = c ? tonicLabel(c.key, k.mode === 'minor') : '';
      opts.push(`<option value="${n}">${n} · ${nm}</option>`);
    }
    const html = opts.join('');
    if (f.dataset.html !== html) { f.innerHTML = html; t.innerHTML = html; f.dataset.html = html; }
    const from = state.key ? keyWheelPos(state.key) : 1, to = mod(from - 1 + state.thruKeys - 1, 12) + 1;
    if (f.value !== String(from)) f.value = String(from);
    if (t.value !== String(to)) t.value = String(to);
    // the direction list reads in the wheel's order: sharps/flats round the circle of fifths, or up/down in semitones
    const d = $('thruDir'), chromO = window.__keyWheel && window.__keyWheel.order() === 'chrom';
    const dt = chromO ? ['Up in semitones (C D♭ D…)', 'Down in semitones (C B B♭…)'] : ['Adding sharps (C G D A…)', 'Adding flats (C F B♭ E♭…)'];
    if (d.options[0].textContent !== dt[0]) { d.options[0].textContent = dt[0]; d.options[1].textContent = dt[1]; }
    if (d.value !== state.thruDir) d.value = state.thruDir;
    f.closest('.thru-ctl').classList.toggle('thru-on', state.thruKeys > 1);
    if (window.__keyWheel) window.__keyWheel.render();
    if (how && how.jump && state.mode === 'scales' && state.thruKeys > 1 && window.__spl && window.__spl.applyThruRange) {
      window.__spl.applyThruRange({ jump: true });
    }
  }
  function thruKeyList(n) {
    const k0 = state.key, step = wheelStep();
    const out = [];
    for (let i = 0; i < n; i++) {
      if (i === 0) { out.push({ key: k0, value: $('keySel').value }); continue; }
      const c = keyChoice(k0.mode, mod(rootPcOf(k0) + step * i, 12));
      if (c) out.push(c);
    }
    return out;
  }
  function thruSegs() {
    if (!state.key || state.mode !== 'scales' || state.thruKeys < 2) return null;
    const home = state.key, list = thruKeyList(state.thruKeys);
    list.forEach((sg) => { state.key = sg.key; sg.seq = scaleSequence().all; sg.label = keyOptionLabel(sg.value); });
    state.key = home;
    return list;
  }
  const keyOptionLabel = (v) => { const o = [...$('keySel').options].find((x) => x.value === v); return o ? o.textContent.split(' · ')[0] : ''; };
  // at the barline where a new key starts: the stave, Key menu, keyboard and both wheels switch to it
  function showPlayKey(sg, quiet = false) {
    if (sg && typeof sg.apply === 'function') sg.apply();
    else {
      state.key = sg.key; $('keySel').value = sg.value;
      refreshAll();
    }
    if (window.__keyWheel) window.__keyWheel.render();
    showNextKey(null);
    if (window.__spl && window.__spl.onPlayKey) window.__spl.onPlayKey(sg);
    if (!quiet) document.dispatchEvent(new CustomEvent('sax:play', { detail: wheelScaleInfo() }));
  }
  // during a pause between keys: "Next: E♭ major" over the stave and in the middle of the note wheel
  function showNextKey(sg) {
    const nb = $('nextKey');
    if (nb) { nb.hidden = !sg; nb.innerHTML = sg ? `Next: <strong>${sg.label}</strong>` : ''; }
    const nx = sg ? scaleTitle(sg.key) : null;
    if (nx !== titleNext) { titleNext = nx; updateStaveTitle(); }
    document.dispatchEvent(new CustomEvent('sax:next', { detail: { label: sg ? sg.label : null } }));
  }
  function shuffleInPlace(a) {
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }
  // The scale's pitch classes in order from the root, spelled as on the stave (for the chromatic note wheel).
  function wheelScaleInfo() {
    if (!state.key) return { notes: ROOT_NAMES.map((_, pc) => ({ pc, name: spelledName(defaultSpell(60 + pc), false) })), root: null, label: 'Chromatic range' };
    const u = exerciseNotes(), root = rootPcOf(state.key);
    const r = Math.max(0, u.findIndex((m) => mod(m, 12) === root));
    const notes = [];
    for (let i = 0; i < u.length; i++) {
      const m = u[(r + i) % u.length], pc = mod(m, 12);
      if (!notes.some((o) => o.pc === pc)) notes.push({ pc, name: spelledName(writtenSpell(m), false) });
    }
    const o = $('keySel').options[$('keySel').selectedIndex];
    return { notes, root, label: o ? o.textContent.split(' · ')[0] : '' };
  }
  function startScore() {
    if (state.mode === 'chords' && !state.drill && chordPlayTarget == null) chordPlayTarget = 'all';
    if (state.mode === 'prog' && progPlayTarget == null) progPlayTarget = 'all';
    const sc = (state.mode === 'chords' && !state.drill) ? buildCardPlayScore() : state.mode === 'prog' ? buildProgPlayScore() : buildScore();
    if (!sc || !sc.len) { playState = 'idle'; chordPlayTarget = null; setPlayLabel(); return; }
    transport.stop(); transport.cancel(); transport.position = 0;
    transport.bpm.value = state.tempo;
    const ci = sc.bpb === 3 ? Math.round(state.countIn * 3 / 4) : state.countIn;
    dialChord = null;
    loop = createScoreRun({ tr: transport, sc, countIn: ci, emit: liveEmit, draw: true, getTempo: () => state.tempo }).start(0);
    // Chords mode: switch the wheel to the note dial straight away (as Scales does), showing the first chord
    const c0 = state.mode === 'chords' && sc.bars[0] && sc.bars[0].chords[0];
    if (c0) document.dispatchEvent(new CustomEvent('sax:chord', { detail: chordDialInfo(c0) }));
    playState = ci ? 'counting' : 'playing';
    transport.start('+0.1');
    setPlayLabel();
  }
  function stopPlayback() {
    if (!isPlaying()) return;
    engLoop = null; engPending = null;   // v41
    if (banks.piano) banks.piano.sampler.releaseAll(Tone.immediate());
    markBar(-1);
    playState = 'idle'; state.finishing = false;
    if (loop) { loop.dispose(); loop = null; }
    transport.stop(); transport.cancel();
    Object.values(samplers).forEach((s) => s.releaseAll(Tone.immediate()));
    state.playKey = null; state.sounding = null;
    showCount(null);
    showNextKey(null);
    if (titleChord) { titleChord = null; updateStaveTitle(); }
    if (titleMark) { titleMark = null; }
    if (state.mode === 'chords' && !state.drill) { chordPlayTarget = null; markChordPlaying(-1, -1); }
    if (state.mode === 'prog') { progPlayTarget = null; markProgPlaying(-1); }
    if (state.drillPage) { state.drillPage = 0; drawStave(); }
    if (thruHome) {           // play-through-keys: back to the key you started from
      const h = thruHome; thruHome = null;
      if ($('keySel').value !== h.value) { state.key = h.key; $('keySel').value = h.value; refreshAll(); if (window.__keyWheel) window.__keyWheel.render(); }
    }
    highlight(); markStave();
    setPlayLabel();
    schedulePrune();
    const nat = naturalEnd; naturalEnd = false;
    document.dispatchEvent(new CustomEvent('sax:stop', { detail: { natural: nat } }));
  }
  function togglePlayback() {
    if (window.__tgToggle && window.__tgToggle()) return;   // v39: the Tempo game takes the Play button when it is ticked
    if (state.mode === 'scales' && state.scaleKind === 'patterns') return;   // the Patterns door has nothing to play yet
    if (state.mode === 'scales' && window.__spl && window.__spl.mainPlay && window.__spl.mainPlay()) return;   // the main Play plays the playlist
    if (state.mode === 'longtones') { if (window.__lt) window.__lt.toggle(); return; }
    if (!isPlaying()) return startPlayback();   // (also replaces a running standalone metronome)
    // Continuous + "finish on root": the first Stop finishes on the next root; a second Stop is immediate
    if (playState === 'playing' && state.loopMode === 'cont' && state.finishRoot && !state.finishing && !loopRange()) {
      state.finishing = true; setPlayLabel(); return;
    }
    stopPlayback();
  }

  // ---------- standalone metronome (same clock) ----------
  async function startMetronome(opts = { click: true, drums: state.drumsOn }) {
    stopPlayback();
    await ensureAudio();
    if (opts.drums) await tryBank('drums');
    grooveOpts = opts;
    transport.stop(); transport.cancel(); transport.position = 0;
    transport.bpm.value = state.tempo;
    let b = 0, cur = null;
    metroLoop = new Tone.Loop((time) => {
      if (state.tempo !== cur) { transport.bpm.setValueAtTime(state.tempo, time); cur = state.tempo; }
      const e = b++;
      const bpb = grooveOpts.drums ? DRUMS[state.drumStyle].bpb : 4, bi = e % bpb;
      if (grooveOpts.click && (!state.twoFour || bi % 2 === 1)) clickOn(click, time, accentAny() ? state.beatAccents[(bi % 4) * 2] : (!state.twoFour && bi === 0));
      if (grooveOpts.click && accentAny()) andClick(clickOn.bind(null, click), time, e, 60 / state.tempo, swungRhythm());
      if (grooveOpts.drums) drumBeat(time, e, 60 / state.tempo, liveEmit);
      Tone.getDraw().schedule(() => flashBeat(bi === 0, bi + 1), time);
    }, '4n').start(0);
    playState = 'metro';
    transport.start('+0.05');
    const btn = opts.click ? 'metroBtn' : 'drumsBtn';
    $(btn).textContent = opts.click ? '■ Stop metronome' : '■ Stop drums';
    $(btn).classList.add('on');
  }
  function stopMetronome() {
    if (playState !== 'metro') return;
    if (metroLoop) { metroLoop.dispose(); metroLoop = null; }
    transport.stop(); transport.cancel();
    playState = 'idle';
    $('metroBtn').textContent = '▶ Metronome only';
    $('drumsBtn').textContent = '▶ Drums only';
    $('metroBtn').classList.remove('on'); $('drumsBtn').classList.remove('on');
  }

  // ---------- offline timing test (renders the real engine faster than real time) ----------
  async function timingTest({ legacy = false, tempo, tempo2 = null, changeBeat = null, seconds = 8, countIn = 4, metro = true, alternate = true, thru = 0, random = false, pause = 0, segs: segsIn = undefined, getSegs: getSegsIn = null }) {
    await loadTone(state.tone);
    const seq = state.key ? scaleSequence().all : chromaticSequence();
    const thruWas = state.thruKeys; if (thru) state.thruKeys = thru;
    const segs = segsIn !== undefined ? segsIn : (thru ? thruSegs() : null); state.thruKeys = thruWas;
    if (segs && random) shuffleInPlace(segs);
    // legacy = the round-5 sound path (untrimmed samples, 25 ms linear attack, triggered 5 ms after the beat) for comparison
    const bufs = legacy ? rawBufs[state.tone] : trimmed[state.tone];
    const getTempo = (b) => (changeBeat !== null && b >= changeBeat ? tempo2 : tempo);
    const metroWas = state.metroOn; state.metroOn = metro;
    const log = [], vels = [];
    const CH = 8;
    const render = (which) => safeOffline((context) => {
      const tr = context.transport;
      tr.bpm.value = tempo;
      // notes rotate over 8 output channels so every onset can be measured without the previous note's tail
      const merger = context.rawContext.createChannelMerger(CH);
      merger.connect(context.rawContext.destination);
      let play = () => {}, clickFn = () => {};
      if (which === 'sax') {
        const voices = [];
        for (let ch = 0; ch < CH; ch++) {
          const urls = {}; Object.entries(bufs).forEach(([k, v]) => { urls[k] = new Tone.ToneAudioBuffer(v); });
          const smp = new Tone.Sampler({ urls, attack: legacy ? 0.025 : SAMPLER_ATTACK, release: 0.03, curve: legacy ? 'linear' : 'exponential' });
          smp.connect(merger, 0, ch); voices.push(smp);
        }
        let n = 0;
        play = (midi, d, t, v) => { voices[n++ % CH].triggerAttackRelease(toneNote(midi), d, legacy ? t + 0.005 : t - prerollFor(midi).pre, v); vels.push(v); };
      } else {
        const c = makeClick(); c.connect(merger, 0, 0);
        clickFn = (t, accent) => clickOn(c, t, accent);
      }
      createRun({ tr, seq, scale: !!state.key, countIn, play, clickFn, draw: false, getTempo, log: which === 'sax' ? log : null, segs: segs ? segs.slice() : null, getSegs: getSegsIn || null, random, pauseBars: segs ? pause : 0, holdLast: state.thruHoldLast !== false }).start(0);
      tr.start(0.05);
    }, seconds, CH);
    const sax = (await render('sax')).get();
    const clk = (await render('click')).get();
    state.metroOn = metroWas;
    // expected time of a position on the beat grid, worked out independently of the scheduler
    const spb1 = 60 / tempo, spb2 = 60 / (tempo2 || tempo);
    const grid = (pos) => {     // pos in beats from the first beat (count-in included)
      if (changeBeat === null || pos <= changeBeat) return 0.05 + pos * spb1;
      return 0.05 + changeBeat * spb1 + (pos - changeBeat) * spb2;
    };
    const sr = sax.sampleRate;
    // onset = first 1 ms window reaching 20 % of the sound's own peak (same rule used to trim the samples)
    const onsetNear = (data, t0, span) => envOnset(data, sr, Math.floor((t0 - 0.04) * sr), Math.floor((t0 + span) * sr));
    const chans = []; for (let c = 0; c < CH; c++) chans.push(sax.getChannelData(c));
    const C = clk.getChannelData(0);
    let n = 0; const noteErr = [], clickErr = [], noteDetail = [];
    const noteExp = log.filter((e) => e.kind === 'note' || e.kind === 'grace').map((e) => (e.kind === 'grace' ? e.t : grid(e.beat + countIn)));
    log.forEach((ev) => {
      const exp = grid(ev.beat + countIn);
      if (ev.kind === 'grace') { n++; return; }      // grace notes are deliberately just before the beat
      if (ev.kind === 'note') {
        const k = n++, ch = chans[k % CH];
        // threshold = 20 % of this sample's own peak level x velocity: the same point the trim lined up
        // (an absolute level, so a short note's lower peak can't move the measured onset)
        const ref = prerollFor(ev.midi).s;
        const span = Math.min(legacy ? 0.3 : 0.15, (noteExp[k + CH] ?? Infinity) - exp - 0.03);
        if (exp + span > seconds - 0.05) return;
        const on = envOnset(ch, sr, Math.floor((exp - 0.04) * sr), Math.floor((exp + span) * sr), 0.2 * ref.peak * vels[k]);
        if (on !== null) { noteErr.push((on - exp) * 1000); noteDetail.push([ev.midi, +((on - exp) * 1000).toFixed(2), +span.toFixed(3)]); }
      } else {
        if (exp > seconds - 0.2) return;
        const on = onsetNear(C, exp, 0.05);
        if (on !== null) clickErr.push((on - exp) * 1000);
      }
    });
    const stats = (arr) => arr.length ? {
      n: arr.length, meanAbs: +(arr.reduce((a, v) => a + Math.abs(v), 0) / arr.length).toFixed(2),
      maxAbs: +Math.max(...arr.map(Math.abs)).toFixed(2), mean: +(arr.reduce((a, v) => a + v, 0) / arr.length).toFixed(2) } : null;
    // scheduling error: the times the engine asked for vs the grid
    const sched = log.filter((ev) => ev.kind !== 'grace').map((ev) => (ev.t - grid(ev.beat + countIn)) * 1000);
    return { noteDetail, notes: stats(noteErr), clicks: stats(clickErr), scheduling: stats(sched), loggedNotes: log.filter((e) => e.kind === 'note').map((e) => e.midi), loggedIdx: log.filter((e) => e.kind === 'note').map((e) => e.idx), loggedNotesFull: log.filter((e) => e.kind === 'note').map((e) => ({ midi: e.midi, beat: e.beat, seg: e.seg, idx: e.idx, t: e.t, durBeats: e.durBeats, lastOfKey: e.lastOfKey, err: +((e.t - grid(e.beat + countIn)) * 1000).toFixed(2) })), segKeys: segs ? segs.map((x) => x.label) : null, keyChanges: log.keyLog || [] };
  }

  const setPlayLabel = () => {
    if (playState === 'metro') return;
    const chordOne = state.mode === 'chords' && !state.drill;
    const nList = (state.mode === 'scales' && state.key && window.__spl && window.__spl.queue) ? window.__spl.queue().length : 0;
    $('playBtn').dataset.label = state.mode === 'chords' ? 'Play chord' : state.mode === 'prog' ? 'Play progression' : state.mode === 'scales' ? (nList > 0 ? `Play · ${nList} key${nList === 1 ? '' : 's'}` : (state.pattern && state.pattern !== 'straight' ? 'Play pattern' : 'Play scale')) : 'Play stave';
    $('playBtn').title = nList > 0 ? 'Plays every ticked key in the Playlist, in order, with each key’s repeats, the pause between keys and hold-last setting. The ▶ beside a key plays just that key. Space does the same.' : 'Play or stop what is on the stave (Space)';
    const playingOne = isPlaying() && !chordOne;
    $('playBtn').dataset.state = playingOne ? (state.finishing ? 'finishing' : 'stop') : 'play';
    if (playingOne) $('playBtn').textContent = state.finishing ? '■ Finishing on root… (Space = stop now)' : '■ Stop (Space)';
    else $('playBtn').textContent = state.mode === 'chords' ? '▶ Play chord (Space)' : state.mode === 'prog' ? `▶ Play ${PROGS[state.prog].label} (Space)` : state.key ? (nList > 0 ? `▶ Play playlist, ${nList} key${nList === 1 ? '' : 's'} (Space)` : `▶ Play ${keyLabel(state.key)}${openKey(state.key) ? '' : ' scale'} (Space)`) : '▶ Play chromatic range (Space)';
    [['playInvBtn', 'inversions'], ['playMtxBtn', 'matrix']].forEach(([id, kind]) => {
      const b = $(id); if (!b) return;
      b.dataset.state = 'play';
      b.classList.toggle('on', !!chordOne && state.chordPlay === kind);
    });
    if (typeof setPlayAllLabel === 'function') setPlayAllLabel();
  };
  function startChordKind(kind) {
    if (state.mode !== 'chords' || state.drill) return togglePlayback();
    if (kind === 'one') {
      if (state.chordPlay !== 'inversions') { if (isPlaying()) stopPlayback(); state.chordPlay = 'inversions'; titleMark = null; refreshAll(); }
      return playChordCard(0);
    }
    const view = kind === 'matrix' ? 'matrix' : 'inversions';
    if (state.chordPlay !== view) {
      if (isPlaying()) stopPlayback();
      state.chordPlay = view;
      chordSel = 0;
      titleMark = null;
      refreshAll();
      return;
    }
    if (isPlaying() && (chordPlayTarget === 'all' || chordPlayTarget == null)) return stopPlayback();
    if (isPlaying()) stopPlayback();
    return playChordAll();
  }
  $('playBtn').addEventListener('click', () => {
    if (state.mode === 'chords' && !state.drill) startChordKind('one');
    else togglePlayback();
  });
  if ($('playInvBtn')) $('playInvBtn').addEventListener('click', () => startChordKind('inversions'));
  if ($('playMtxBtn')) $('playMtxBtn').addEventListener('click', () => startChordKind('matrix'));
  $('countSel').addEventListener('change', (e) => { state.countIn = +e.target.value; });
  // tempo: the engine picks up the new value on the next beat (no mid-beat jumps)
  function setTempo(v, opts = {}) {
    state.tempo = Math.max(40, Math.min(240, Math.round(v)));
    $('tempo').value = state.tempo;
    $('tempoVal').textContent = `♩ = ${state.tempo}`;
    try { localStorage.setItem('saxStudio.tempo', String(state.tempo)); } catch (e) { /* storage blocked */ }   // v31: tempo survives a reload
    // v31: the slider and Tap tempo tell the scale play list, so its tempo boxes follow and Play does not reset it
    if (!opts.fromList) document.dispatchEvent(new CustomEvent('sax:tempo', { detail: { tempo: state.tempo } }));
  }
  try { const t0 = +localStorage.getItem('saxStudio.tempo'); if (t0 >= 40 && t0 <= 240) setTempo(t0, { fromList: true }); } catch (e) { /* storage blocked */ }
  $('tempo').addEventListener('input', (e) => setTempo(+e.target.value));
  let taps = [];
  $('tapBtn').addEventListener('click', () => {
    const now = performance.now();
    if (taps.length && now - taps[taps.length - 1] > 2000) taps = [];
    taps.push(now); taps = taps.slice(-5);
    if (taps.length >= 2) {
      const gaps = taps.slice(1).map((t, i) => t - taps[i]);
      setTempo(60000 / (gaps.reduce((a, b) => a + b, 0) / gaps.length));
    }
    flashBeat(taps.length === 1, '•');
  });
  $('metroBtn').addEventListener('click', () => (playState === 'metro' ? stopMetronome() : startMetronome({ click: true, drums: state.drumsOn })));
  $('drumsBtn').addEventListener('click', () => (playState === 'metro' ? stopMetronome() : startMetronome({ click: state.metroOn, drums: true })));
  $('metroOn').addEventListener('change', (e) => { state.metroOn = e.target.checked; });
  $('twoFour').addEventListener('change', (e) => { state.twoFour = e.target.checked; });
  $('clickVol').addEventListener('input', (e) => { state.clickVol = +e.target.value; clickVol.volume.rampTo(state.clickVol, 0.05); });
  $('rhythmSel').addEventListener('change', (e) => {
    state.rhythm = e.target.value;
    $('swingCtl').hidden = rhythmOf()[0] !== 'swing';
    refreshAll();
  });
  $('swing').addEventListener('input', (e) => { state.swing = +e.target.value; $('swingVal').textContent = `${state.swing}%`; if (rhythmOf()[0] === 'swing') drawStave(); });
  $('accents').addEventListener('change', (e) => { setBeatAccents(e.target.checked ? [1, 3, 5, 7] : []); });   // v36: the old tick = the Off-beats preset
  // Play through keys: From = the selected key's number round the wheel; To sets how many keys (saved as a count,
  // so a fresh load still opens on C major and the range follows whatever key you pick).
  // v16: the From/To range is no longer in the page; which keys play comes from the ticks in the Playlist
  state.thruKeys = 1;
  const saveThru = () => { try { localStorage.setItem('saxStudio.thruKeys', String(state.thruKeys)); } catch (err) { /* storage blocked */ } };
  $('thruFrom').addEventListener('change', (e) => {
    const n = +e.target.value, step = wheelStep();
    const k0 = state.key; if (!k0) return;
    const pc = mod(thruPosPc(n) + (modeInfo(k0).ring === 'minor' ? 9 : 0), 12);
    const c = keyChoice(k0.mode, pc);
    if (c && c.value !== $('keySel').value) { stopPlayback(); $('keySel').value = c.value; applyKeyValue(c.value); }
    syncThru({ jump: true });
  });
  $('thruTo').addEventListener('change', (e) => {
    stopPlayback(); clearLoop();
    state.thruKeys = mod(+e.target.value - +$('thruFrom').value, 12) + 1; saveThru();
    syncThru({ jump: true }); refreshAll();
  });
  $('kwOrderSeg').addEventListener('click', () => setTimeout(() => {
    // Clockwise on the newly chosen wheel is the natural play-through direction.
    const o = window.__keyWheel && window.__keyWheel.order();
    const dir = o === 'fourths' ? 'flats' : 'sharps';
    if (state.thruDir !== dir) {
      state.thruDir = dir;
      try { localStorage.setItem('saxStudio.thruDir', state.thruDir); } catch (err) { /* storage blocked */ }
    }
    syncThru({ jump: true });
  }, 0));
  try { if (localStorage.getItem('saxStudio.thruDir') === 'flats') state.thruDir = 'flats'; } catch (e) { /* storage blocked */ }
  $('thruDir').addEventListener('change', (e) => {
    stopPlayback();
    state.thruDir = e.target.value === 'flats' ? 'flats' : 'sharps';
    try { localStorage.setItem('saxStudio.thruDir', state.thruDir); } catch (err) { /* storage blocked */ }
    // keep the Order buttons under the wheel in step: sharps = Fifths, flats = Fourths (Chromatic stays Chromatic: up or down)
    const wo = window.__keyWheel && window.__keyWheel.order();
    if (wo && wo !== 'chrom') {
      const want = state.thruDir === 'flats' ? 'fourths' : 'fifths';
      if (wo !== want) { const b = $(want === 'fourths' ? 'kwOrderFourths' : 'kwOrderFifths'); if (b) b.click(); }
    }
    syncThru({ jump: true });
  });
  try {
    state.thruRandom = localStorage.getItem('saxStudio.thruRandom') === '1';
    const savedPause = localStorage.getItem('saxStudio.thruPause');
    state.thruPause = (savedPause == null || savedPause === '') ? 1 : Math.min(2, Math.max(0, +savedPause));
    const savedHold = localStorage.getItem('saxStudio.thruHoldLast');
    state.thruHoldLast = savedHold == null ? true : savedHold === '1';
  } catch (e) { /* storage blocked */ }
  $('thruRandom').checked = state.thruRandom; $('thruPause').value = String(state.thruPause);
  if ($('thruHoldLast')) $('thruHoldLast').checked = state.thruHoldLast;
  $('thruRandom').addEventListener('change', (e) => {
    stopPlayback();
    state.thruRandom = e.target.checked;
    if (state.thruRandom && state.thruPause === 0) { state.thruPause = 1; $('thruPause').value = '1'; }   // a bar to read the new key
    try { localStorage.setItem('saxStudio.thruRandom', state.thruRandom ? '1' : '0'); localStorage.setItem('saxStudio.thruPause', String(state.thruPause)); } catch (err) { /* storage blocked */ }
  });
  $('thruPause').addEventListener('change', (e) => {
    stopPlayback();
    state.thruPause = +e.target.value;
    try { localStorage.setItem('saxStudio.thruPause', String(state.thruPause)); } catch (err) { /* storage blocked */ }
  });
  if ($('thruHoldLast')) {
    $('thruHoldLast').addEventListener('change', (e) => {
      stopPlayback();
      state.thruHoldLast = e.target.checked;
      try { localStorage.setItem('saxStudio.thruHoldLast', state.thruHoldLast ? '1' : '0'); } catch (err) { /* storage blocked */ }
      if (state.mode === 'scales') refreshAll();
    });
  }
  syncThru();
  window.addEventListener('load', () => setTimeout(syncThru, 0));
  try { state.startRoot = localStorage.getItem('saxStudio.startRoot') === '1'; } catch (e) { /* storage blocked */ }
  $('startRoot').checked = state.startRoot;
  $('startRoot').addEventListener('change', (e) => {
    stopPlayback(); clearLoop();
    state.startRoot = e.target.checked;
    try { localStorage.setItem('saxStudio.startRoot', state.startRoot ? '1' : '0'); } catch (err) { /* storage blocked */ }
    refreshAll();
  });
  seg('dirSeg', (v) => { state.direction = v; updateLoopReadout(); });

  // ---------- on-screen keyboard ----------
  function buildKeyboard() {
    const kb = $('keyboard');
    kb.innerHTML = '';
    const start = LOW - 1;
    const end = state.altissimo ? ALT_HIGH : HIGH + 1;
    const whites = [];
    for (let m = start; m <= end; m++) if (!BLACK.has(m % 12)) whites.push(m);
    const scalePcs = state.key ? exSpelling(state.key) : null;
    const tonicPc = state.key ? mod(LETTER_PC[state.key.letter] + state.key.acc, 12) : null;
    let whiteIdx = 0;
    for (let m = start; m <= end; m++) {
      const isBlack = BLACK.has(m % 12);
      const k = document.createElement('div');
      k.className = 'key ' + (isBlack ? 'black' : 'white');
      k.dataset.midi = m;
      if (!inRange(m)) { k.classList.add('off'); k.style.opacity = '0.35'; k.style.cursor = 'default'; }
      if (m > HIGH && inRange(m)) k.classList.add('alt');
      if (m % 12 === 0) k.classList.add('c-mark');
      if (scalePcs && scalePcs.has(m % 12) && inRange(m)) k.classList.add('in-scale');
      if (tonicPc === m % 12 && inRange(m)) k.classList.add('tonic');
      const sp = writtenSpell(m);
      const nm = document.createElement('span');
      nm.className = 'nm';
      nm.textContent = isBlack ? spelledName(sp, false) : spelledName(sp);
      k.appendChild(nm);
      k.title = `Written ${spelledName(sp)} · sounds ${spelledName(concertSpell(m))}`;
      if (isBlack) k.style.left = `calc(${(whiteIdx / whites.length) * 100}% - 14px)`;
      else whiteIdx++;
      kb.appendChild(k);
    }
    $('rangeLabel').textContent = `written B♭3 – ${state.altissimo ? 'C7 (with altissimo)' : 'F♯6'} · sounds A♭2 – ${state.altissimo ? 'B♭5' : 'E5'}`;
    highlight();
  }
  function highlight() {
    document.querySelectorAll('.key.active').forEach((k) => k.classList.remove('active'));
    if (state.sounding !== null) {
      const k = document.querySelector(`.key[data-midi="${state.sounding}"]`);
      if (k) k.classList.add('active');
    }
  }

  const pointers = new Map(); // pointerId -> written midi
  const kb = $('keyboard');
  const keyAt = (x, y) => {
    const el = document.elementFromPoint(x, y);
    const k = el && el.closest('.key');
    return k && !k.classList.contains('off') ? +k.dataset.midi : null;
  };
  kb.addEventListener('pointerdown', (e) => {
    const m = keyAt(e.clientX, e.clientY);
    if (m === null) return;
    e.preventDefault();
    stopPlayback();
    kb.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, m);
    noteOn(m);
  });
  kb.addEventListener('pointermove', (e) => {
    if (!pointers.has(e.pointerId)) return;
    const m = keyAt(e.clientX, e.clientY);
    if (m !== null && m !== pointers.get(e.pointerId)) { pointers.set(e.pointerId, m); noteOn(m); }
  });
  function endPointer(e) {
    if (!pointers.has(e.pointerId)) return;
    noteOff(pointers.get(e.pointerId));
    pointers.delete(e.pointerId);
  }
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((t) => kb.addEventListener(t, endPointer));
  kb.addEventListener('contextmenu', (e) => e.preventDefault());

  // ---------- computer keyboard ----------
  const KEYMAP = { a:0, w:1, s:2, e:3, d:4, f:5, t:6, g:7, y:8, h:9, u:10, j:11, k:12, o:13, l:14, p:15, ';':16, "'":17 };
  const held = new Map();
  const isTyping = (t) => t && t.closest && (t.closest('textarea, [contenteditable="true"]')
    || (t.tagName === 'INPUT' && !['range', 'checkbox', 'radio', 'button'].includes(t.type)));
  // Space = play/stop everywhere (captured first so it never scrolls or presses a focused button/checkbox)
  window.addEventListener('keydown', (e) => {
    if (e.key === ' ' || e.code === 'Space') {
      if (isTyping(e.target) || e.metaKey || e.ctrlKey || e.altKey) return;
      e.preventDefault(); e.stopPropagation();
      if (!e.repeat) togglePlayback();
    } else if (e.key === 'Escape' && state.arm) {
      e.preventDefault(); cancelLoopSelection();
    }
  }, true);
  window.addEventListener('keyup', (e) => {
    if ((e.key === ' ' || e.code === 'Space') && !isTyping(e.target)) { e.preventDefault(); e.stopPropagation(); }
  }, true);
  window.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey || e.key === ' ') return;
    if (e.target.closest && e.target.closest('select')) return;
    if (isTyping(e.target)) return;
    const key = e.key.toLowerCase();
    if (e.repeat) { if (key in KEYMAP || key === 'r') e.preventDefault(); return; }
    if (key in KEYMAP) {
      const m = state.octBase + KEYMAP[key];
      stopPlayback(); held.set(key, m); noteOn(m); e.preventDefault();
    } else if (key === 'z' || key === 'x') {
      state.octBase = Math.min(84, Math.max(48, state.octBase + (key === 'z' ? -12 : 12)));
      $('octBase').textContent = fullName(state.octBase);
    } else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      const n = state.current + (e.key === 'ArrowRight' ? 1 : -1);
      if (inRange(n)) { stopPlayback(); held.set(e.key, n); noteOn(n); }
      e.preventDefault();
    } else if (key === 'r') {
      stopPlayback(); held.set('r', state.current); noteOn(state.current); e.preventDefault();
    }
  });
  window.addEventListener('keyup', (e) => {
    const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (held.has(key)) { noteOff(held.get(key)); held.delete(key); }
  });
  window.addEventListener('blur', () => { if (playState === 'idle') allOff(); });

  // ---------- Web MIDI ----------
  async function initMidi() {
    const el = $('midiStatus');
    if (!navigator.requestMIDIAccess) { el.textContent = 'Web MIDI: not supported in this browser (try Chrome or Edge).'; return; }
    try {
      const access = await navigator.requestMIDIAccess();
      const bind = () => {
        const names = [];
        access.inputs.forEach((inp) => { names.push(inp.name); inp.onmidimessage = onMidi; });
        el.textContent = names.length ? `Web MIDI: listening to ${names.join(', ')}` : 'Web MIDI: ready – plug in a keyboard or wind controller.';
      };
      access.onstatechange = bind; bind();
    } catch (err) { el.textContent = 'Web MIDI: permission not granted.'; }
  }
  function onMidi(msg) {
    const [st, d1, d2] = msg.data; const cmd = st & 0xf0;
    const w = state.midiIs === 'concert' ? d1 - TRANSPOSE : d1;
    if (cmd === 0x90 && d2 > 0) { stopPlayback(); noteOn(w, Math.max(0.25, d2 / 127)); }
    else if (cmd === 0x80 || (cmd === 0x90 && d2 === 0)) noteOff(w);
  }

  // ---------- controls ----------
  function seg(id, fn) {
    $(id).addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      $(id).querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b));
      fn(b.dataset.v);
    });
  }
  function refreshAll() {
    fillStartOn();
    buildKeyboard(); updateText(); drawStave(); updateKeyReadout(); setPlayLabel(); updateLoopReadout();
    if (state.mode !== 'scales') updateHarmonyReadouts();
    $('octBase').textContent = fullName(state.octBase);
  }

  // key dropdown
  // roots offered for each scale type: the major/minor lists for the pentatonics and blues; for the modes, one
  // spelling per pitch class, the one whose parent key has the fewest sharps or flats (a tie goes to flats)
  function modeRoots(mode) {
    const M = MODE_INFO[mode];
    if (mode === 'major' || M.sig === 'major') return MAJOR_KEYS;
    if (mode === 'minor' || M.sig === 'minor') return MINOR_KEYS;
    if (M.open) return ROOT_NAMES;
    const out = [];
    for (let pc = 0; pc < 12; pc++) {
      let best = null;
      for (let L = 0; L < 7; L++) {
        const acc = mod(pc - LETTER_PC[L] + 6, 12) - 6; if (Math.abs(acc) > 1) continue;
        const k = { letter: L, acc, mode }, sk = sigKey(k); if (Math.abs(sk.acc) > 1) continue;
        const n = Math.abs(sigCount(k)), score = n * 2 + (acc > 0 ? 1 : 0);
        if (!best || score < best.score) best = { score, la: [L, acc] };
      }
      if (best) out.push(best.la);
    }
    return out;
  }
  (function fillKeys() {
    const sel = $('keySel'), ss = $('scaleSel');
    const add = (parent, value, text) => { const o = document.createElement('option'); o.value = value; o.textContent = text; parent.appendChild(o); return o; };
    add(sel, '', 'Single note (no key)');
    Object.keys(MODE_INFO).forEach((mode) => {
      const g = document.createElement('optgroup'); g.label = MODE_INFO[mode].label + ' (written)'; g.dataset.mode = mode;
      modeRoots(mode).forEach(([letter, acc]) => {
        const k = { letter, acc, mode };
        const ck = concertKey(k);
        add(g, `${mode}:${letter}:${acc}`, mode === 'dim'
          ? `${tonicName(k)} diminished · open key · concert ${tonicName(ck)}`
          : mode === 'chrom' ? `Chromatic from ${tonicName(k)} · concert ${tonicName(ck)}`
          : openKey(k) ? `${keyLabel(k)} · open key · concert ${keyLabel(ck)}`
          : `${keyLabel(k)} · ${sigText(k)} · concert ${keyLabel(ck)}`);
      });
      sel.appendChild(g);
    });
    // the Scale list: every scale type in one place, grouped
    if (ss) {
      add(ss, '', 'Single note (no scale)');
      const scales = document.createElement('optgroup'); scales.label = 'Scales';
      ss.appendChild(scales);
      Object.entries(MODE_INFO).forEach(([mode, M]) => { add(scales, mode, M.label); });
      const modes = document.createElement('optgroup'); modes.label = 'Modes';
      ss.appendChild(modes);
      const o = add(modes, 'modesof', 'Modes of a key');
      o.title = 'Put the seven modes of one parent key in the playlist: C major, D Dorian, E Phrygian, F Lydian, G Mixolydian, A Aeolian, B Locrian, each tickable.';
      const o2 = add(modes, 'modevery', 'Mode on every root');
      o2.title = 'The same mode on every root (C Dorian, F Dorian, …). Each one is that root’s major scale with the mode’s altered degrees marked.';
    }
  })();
  // The Key list shows only the roots of the chosen scale type. Written only when something changes, so an
  // open list is never rebuilt under the pointer.
  function syncScaleUi() {
    const mode = state.modeEvery ? 'modevery' : (state.modesOfKey ? 'modesof' : (state.key ? state.key.mode : ''));
    const ss = $('scaleSel'); if (ss && ss.value !== mode) ss.value = mode;
    const sel = $('keySel');
    const shown = state.modeEvery ? 'modevery' : (state.modesOfKey ? 'modesof' : mode);
    if (sel.dataset.shown !== shown) {
      sel.dataset.shown = shown;
      const want = state.modeEvery ? (state.modeEveryId || 'dorian') : (state.modesOfKey ? 'major' : mode);
      sel.querySelectorAll('optgroup').forEach((g) => { g.hidden = g.dataset.mode !== want; });
      sel.options[0].hidden = !!want;
    }
  }
  function setPattern(id, opts) {
    opts = opts || {};
    if (!id || !PATTERNS[id]) return false;
    const changed = state.pattern !== id;
    state.pattern = id;
    if ($('patternSel') && $('patternSel').value !== id) $('patternSel').value = id;
    if (id !== 'straight') state.lastPattern = id;
    const P = curPattern();
    if (changed && P.drums && typeof setDrumStyle === 'function') setDrumStyle(P.drums);
    if ($('swingCtl')) $('swingCtl').hidden = rhythmOf()[0] !== 'swing';
    if (typeof syncPatternPick === 'function') syncPatternPick();
    if (typeof syncPatView === 'function') syncPatView();
    if (!opts.silent) refreshAll();
    return changed;
  }
  (function fillPatterns() {
    const sel = $('patternSel'); const groups = {};
    Object.entries(PATTERNS).forEach(([id, P]) => {
      if (!groups[P.group]) { groups[P.group] = document.createElement('optgroup'); groups[P.group].label = P.group; sel.appendChild(groups[P.group]); }
      const o = document.createElement('option'); o.value = id; o.textContent = P.label; if (P.title) o.title = P.title; groups[P.group].appendChild(o);
    });
    sel.value = state.pattern;
  })();
  function syncPatternOptions() {
    // chord-based patterns (arpeggios built in 3rds) need a 7-note scale: off for chromatic, whole tone,
    // pentatonics and blues; the pattern goes back to Straight if it can't be used
    const k = state.key, n = k ? scaleSpelling(k).size : 7;
    const noChords = !!(k && (k.mode === 'chrom' || n < 7));
    $('patternSel').querySelectorAll('option').forEach((o) => { const d = noChords && !!PATTERNS[o.value].chordal; if (o.disabled !== d) o.disabled = d; });
    if (noChords && curPattern().chordal) { state.pattern = 'straight'; $('patternSel').value = 'straight'; }
  }
  $('patternSel').addEventListener('change', (e) => {
    stopPlayback(); clearLoop(); state.pattern = e.target.value;
    const P = curPattern();
    // suggestions: the rhythm follows the pattern on Auto; the drum groove switches to the matching style
    if (P.drums && typeof setDrumStyle === 'function') setDrumStyle(P.drums);
    $('swingCtl').hidden = rhythmOf()[0] !== 'swing';
    if (state.pattern !== 'straight') state.lastPattern = state.pattern;
    syncPatternPick();
    refreshAll();
  });
  $('patternPick').addEventListener('change', (e) => {
    const sel = $('patternSel'); if (!sel) return;
    sel.value = e.target.value;
    sel.dispatchEvent(new Event('change', { bubbles: true }));
  });
  try {
    state.startDegUser = localStorage.getItem('saxStudio.startDegUser') === '1';
    const sd = Math.max(1, Math.min(7, +localStorage.getItem('saxStudio.startDeg') || 1));
    // A saved mode only comes back if the player chose it; otherwise start on the 1st (the major key).
    state.startDeg = state.startDegUser ? sd : 1;
  } catch (e) { state.startDeg = 1; state.startDegUser = false; }
  try {
    const mid = localStorage.getItem('saxStudio.modeEveryId');
    if (MAJOR_MODE_CYCLE.some((m) => m.id === mid)) state.modeEveryId = mid;
  } catch (e) { /* storage blocked */ }
  if ($('startOnPick')) {
    $('startOnPick').addEventListener('change', (e) => {
      if (state.modeEvery) {
        const mid = e.target.value;
        if (MAJOR_MODE_CYCLE.some((m) => m.id === mid)) {
          state.modeEveryId = mid;
          try { localStorage.setItem('saxStudio.modeEveryId', mid); } catch (err) { /* storage blocked */ }
        }
        if (window.__spl && window.__spl.fillModeEvery) window.__spl.fillModeEvery(state.modeEveryId);
        seqCache = null; seqCacheKey = ''; ovCache = null; ovCacheKey = '';
        fillStartOn();
        refreshAll();
        if (window.__keyWheel && window.__keyWheel.render) window.__keyWheel.render();
        return;
      }
      setStartDeg(+e.target.value || 1, { user: true });
      seqCache = null; seqCacheKey = ''; ovCache = null; ovCacheKey = '';
      refreshAll();
    });
  }
  try { state.patFull = localStorage.getItem('saxStudio.patFull') === '1'; } catch (e) { state.patFull = false; }
  function setPatFull(on) {
    state.patFull = !!on;
    try { localStorage.setItem('saxStudio.patFull', state.patFull ? '1' : '0'); } catch (err) { /* storage blocked */ }
    if ($('patShowFull') && $('patShowFull').checked !== state.patFull) $('patShowFull').checked = state.patFull;
    syncPatView();
    syncPatternPick();
    refreshAll();
  }
  function syncPatView() {
    const seg = $('patViewSeg'); if (!seg) return;
    const straight = !state.pattern || state.pattern === 'straight';
    seg.hidden = straight;
    seg.setAttribute('aria-hidden', straight ? 'true' : 'false');
    [...seg.querySelectorAll('button[data-v]')].forEach((b) => {
      const on = (b.dataset.v === 'full') === !!state.patFull;
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      b.disabled = straight;
    });
  }
  if ($('patShowFull')) {
    $('patShowFull').checked = !!state.patFull;
    $('patShowFull').addEventListener('change', (e) => setPatFull(e.target.checked));
  }
  if ($('patViewSeg')) {
    $('patViewSeg').addEventListener('click', (e) => {
      const b = e.target.closest('button[data-v]'); if (!b || b.disabled) return;
      setPatFull(b.dataset.v === 'full');
    });
    syncPatView();
  }
  seg('chromSpellSeg', (v) => { state.chromSpell = v; refreshAll(); });
  $('keySel').addEventListener('change', (e) => {
    stopPlayback();
    applyKeyValue(e.target.value);
    // Chords mode: the key wheel picks the chord root / drill key
    if (state.mode === 'chords' && state.key) { const pc = rootPcOf(state.key); if (pc !== state.chordRoot) { state.chordRoot = pc; $('chordRoot').value = pc; harmonyChanged(); } }
  });
  // and the other way: a new chord root / drill key turns the wheel to that major key
  function wheelToChordRoot() {
    const k = drillKeySp(state.chordRoot), v = `major:${k.letter}:${k.acc}`;
    if (!state.key || rootPcOf(state.key) !== state.chordRoot || state.key.mode !== 'major') {
      if ([...$('keySel').options].some((o) => o.value === v)) { $('keySel').value = v; applyKeyValue(v); if (window.__keyWheel) window.__keyWheel.render(); }
    }
  }
  $('scaleSel').addEventListener('change', (e) => {
    const mode = e.target.value;
    stopPlayback();
    if (mode === 'modesof') {
      state.modesOfKey = true;
      state.modeEvery = false;
      const pc = state.key ? rootPcOf(state.key) : 0;
      const c = keyChoice('major', pc) || keyChoice('major', 0);
      const v = c ? c.value : 'major:0:0';
      $('keySel').value = v; applyKeyValue(v);
      if (window.__spl && window.__spl.fillModesOfKey) window.__spl.fillModesOfKey(v);
      return;
    }
    if (mode === 'modevery') {
      state.modeEvery = true;
      state.modesOfKey = false;
      state.startDeg = 1;
      state.startDegUser = false;
      if (!state.modeEveryId) state.modeEveryId = 'dorian';
      if (window.__spl && window.__spl.fillModeEvery) window.__spl.fillModeEvery(state.modeEveryId);
      else {
        const pc = state.key ? rootPcOf(state.key) : 0;
        const c = keyChoice(state.modeEveryId, pc) || keyChoice(state.modeEveryId, 0);
        const v = c ? c.value : (state.modeEveryId + ':0:0');
        $('keySel').value = v; applyKeyValue(v);
      }
      fillStartOn();
      refreshAll();
      return;
    }
    state.modesOfKey = false;
    state.modeEvery = false;
    let v = '';
    if (mode) {
      const pc = state.key ? rootPcOf(state.key) : 0;
      // keep the root if this scale type has it, else the nearest one round the wheel
      const c = keyChoice(mode, pc) || keyChoice(mode, 0);
      v = c ? c.value : '';
    }
    $('keySel').value = v; applyKeyValue(v);
  });
  function applyKeyValue(v) {
    if (state.modeEvery && v && state.modeEveryId) {
      const bits = String(v).split(':');
      if (bits[0] && bits[0] !== state.modeEveryId) {
        const k0 = { mode: bits[0], letter: +bits[1], acc: +bits[2] };
        const c = keyChoice(state.modeEveryId, rootPcOf(k0));
        if (c && c.value) v = c.value;
      }
    }
    const prevKey = state.key;
    const prevVal = prevKey ? (prevKey.mode + ':' + prevKey.letter + ':' + prevKey.acc) : '';
    if (!v) state.key = null;
    else { const [mode, letter, acc] = v.split(':'); state.key = { mode, letter: +letter, acc: +acc }; }
    const nowVal = state.key ? (state.key.mode + ':' + state.key.letter + ':' + state.key.acc) : '';
    // Stay on the chosen mode when only the tonic changes (C major + Dorian → G major still Dorian).
    // If the user left Mode on the default, or the scale type itself changed, go back to the 1st degree.
    if (nowVal !== prevVal) {
      const typeChanged = !state.key || !prevKey || state.key.mode !== prevKey.mode;
      if (!state.startDegUser || typeChanged) {
        state.startDeg = 1;
        state.startDegUser = false;
        try {
          localStorage.setItem('saxStudio.startDeg', '1');
          localStorage.setItem('saxStudio.startDegUser', '0');
        } catch (e) { /* storage blocked */ }
      }
    }
    $('minorFormCtl').hidden = !(state.key && state.key.mode === 'minor');
    $('dimFormCtl').hidden = !(state.key && state.key.mode === 'dim');
    $('chromSpellCtl').hidden = !(state.key && state.key.mode === 'chrom');
    syncPatternOptions();
    syncScaleUi();
    fillStartOn();
    document.querySelectorAll('.scale-only').forEach((n) => { n.hidden = !state.key; });
    clearLoop();
    $('spellSeg').style.opacity = state.key ? 0.5 : 1;
    if (state.key) state.current = scaleSequence().up[0];
    refreshAll();
    if (window.__spl && typeof window.__spl.render === 'function') window.__spl.render();
    if (window.__keyWheel && typeof window.__keyWheel.render === 'function') window.__keyWheel.render();
    if (typeof syncThru === 'function' && !thruHome) syncThru();
  }
  seg('formSeg', (v) => { stopPlayback(); clearLoop(); state.minorForm = v; refreshAll(); });
  seg('dimSeg', (v) => { stopPlayback(); clearLoop(); state.dimForm = v; refreshAll(); });
  $('upDown').addEventListener('change', (e) => { stopPlayback(); clearLoop(); state.upDown = e.target.checked; refreshAll(); });
  seg('loopModeSeg', (v) => {
    const wasCont = state.loopMode === 'cont';
    state.loopMode = v;
    // v37: the play list puts back the Repeat it saved when it stops. A Repeat chosen by the user is the new value to
    // put back, otherwise choosing Off while the list plays was undone and the list kept looping continuously.
    if (window.__spl && window.__spl.rememberLoopMode) window.__spl.rememberLoopMode(v);
    $('finishRootCtl').hidden = v !== 'cont';
    $('upDown').disabled = v === 'cont';
    $('updownCtl').style.opacity = v === 'cont' ? 0.45 : 1;
    if (wasCont || v === 'cont') { stopPlayback(); clearLoop(); refreshAll(); }   // the exercise itself changes
    else updateLoopReadout();
  });
  $('finishRoot').addEventListener('change', (e) => { state.finishRoot = e.target.checked; });
  $('loopStartBtn').addEventListener('click', () => { state.arm = state.arm === 'start' ? null : 'start'; updateArmButtons(); });
  $('loopEndBtn').addEventListener('click', () => { state.arm = state.arm === 'end' ? null : 'end'; updateArmButtons(); });
  $('loopClearBtn').addEventListener('click', () => { clearLoop(); clearZones(); updateLoopReadout(); drawLoopOverlay(); });
  bindLoopHandles();
  // v41: nudge buttons
  [['loopAddBeforeBtn', 'before'], ['loopCutStartBtn', 'cutStart'], ['loopCutEndBtn', 'cutEnd'], ['loopAddAfterBtn', 'after']].forEach(([id, what]) => {
    const el = $(id); if (el) el.addEventListener('click', () => nudgeLoop(what));
  });
  updateNudgeButtons();
  ZONES.forEach((z) => { const cb = $('zone_' + z.id); if (cb) cb.addEventListener('change', () => setZone(z.id, cb.checked)); });
  updateZoneUI();
  seg('spellSeg', (v) => { state.spelling = v; refreshAll(); });
  seg('viewSeg', (v) => { state.view = v; drawStave(); });
  seg('midiSeg', (v) => { state.midiIs = v; });
  seg('toneSeg', async (v) => {
    stopPlayback(); allOff();
    state.tone = v;
    if (!samplers[v]) {
      setStatus('Loading ' + v.replace('nv_', '') + ' samples…', 'loading');
      try { await loadTone(v); setStatus('Ready – sax samples loaded', 'ready'); }
      catch (err) { setStatus('Could not load samples', 'error'); console.error(err); }
    }
  });
  $('altissimo').addEventListener('change', (e) => {
    stopPlayback();
    state.altissimo = e.target.checked;
    clearLoop();
    if (!inRange(state.current)) state.current = HIGH;
    refreshAll();
  });
  $('volume').addEventListener('input', (e) => {
    volume.volume.rampTo(+e.target.value, 0.05);
    $('volVal').textContent = `${e.target.value} dB`;
  });

  // ======================================================================================
  // ---------- chords, progressions, piano and drums (round 7) ----------
  // ======================================================================================
  // Chord qualities: [semitones, letter steps] from the root (letter steps give the correct spelling, e.g. B𝄫 in C°7)
  const T = (s, l) => [s, l];
  const QUAL = {
    maj:   { label: 'Major',            sym: '',       tones: [T(0,0), T(4,2), T(7,4)] },
    min:   { label: 'Minor',            sym: 'm',      tones: [T(0,0), T(3,2), T(7,4)] },
    dim:   { label: 'Diminished',       sym: '°',      tones: [T(0,0), T(3,2), T(6,4)] },
    aug:   { label: 'Augmented',        sym: '+',      tones: [T(0,0), T(4,2), T(8,4)] },
    sus4:  { label: 'Sus4',             sym: 'sus4',   tones: [T(0,0), T(5,3), T(7,4)] },
    maj7:  { label: 'Major 7th',        sym: 'maj7',   tones: [T(0,0), T(4,2), T(7,4), T(11,6)] },
    dom7:  { label: 'Dominant 7th',     sym: '7',      tones: [T(0,0), T(4,2), T(7,4), T(10,6)] },
    m7:    { label: 'Minor 7th',        sym: 'm7',     tones: [T(0,0), T(3,2), T(7,4), T(10,6)] },
    m7b5:  { label: 'Half-diminished (m7♭5)', sym: 'm7♭5', tones: [T(0,0), T(3,2), T(6,4), T(10,6)] },
    dim7:  { label: 'Diminished 7th',   sym: '°7',     tones: [T(0,0), T(3,2), T(6,4), T(9,6)] },
    mMaj7: { label: 'Minor-major 7th',  sym: 'm(maj7)', tones: [T(0,0), T(3,2), T(7,4), T(11,6)] },
    six:   { label: 'Major 6th',        sym: '6',      tones: [T(0,0), T(4,2), T(7,4), T(9,5)] },
    m6:    { label: 'Minor 6th',        sym: 'm6',     tones: [T(0,0), T(3,2), T(7,4), T(9,5)] },
    nine:  { label: 'Dominant 9th',     sym: '9',      tones: [T(0,0), T(4,2), T(7,4), T(10,6), T(14,1)] },
    maj9:  { label: 'Major 9th',        sym: 'maj9',   tones: [T(0,0), T(4,2), T(7,4), T(11,6), T(14,1)] },
    m9:    { label: 'Minor 9th',        sym: 'm9',     tones: [T(0,0), T(3,2), T(7,4), T(10,6), T(14,1)] },
    d7b9:  { label: '7♭9',              sym: '7♭9',    tones: [T(0,0), T(4,2), T(7,4), T(10,6), T(13,1)] },
    d7s9:  { label: '7♯9',              sym: '7♯9',    tones: [T(0,0), T(4,2), T(7,4), T(10,6), T(15,1)] },
    thirteen: { label: 'Dominant 13th (9, 13)', sym: '13', tones: [T(0,0), T(4,2), T(7,4), T(10,6), T(14,1), T(21,5)] },
  };
  // suggested scale for each quality (shown under the bar)
  const CHORD_SCALE = { maj: 'major', maj7: 'major', six: 'major', maj9: 'major / Lydian', min: 'Dorian', m7: 'Dorian', m9: 'Dorian',
    m6: 'melodic minor', mMaj7: 'melodic minor', dom7: 'Mixolydian', nine: 'Mixolydian', thirteen: 'Mixolydian', d7b9: 'half-whole dim.',
    d7s9: 'altered', m7b5: 'Locrian ♮2', dim7: 'whole-half dim.', dim: 'whole-half dim.', aug: 'whole tone', sus4: 'Mixolydian (sus)' };
  // Progressions: chords as [semitones from tonic, letter steps, quality, beats]; '|' bars are 4 beats
  const C = (s, l, q, b = 4) => ({ s, l, q, b });
  const PROGS = {
    iiVI:     { label: 'ii–V–I (major)', mode: 'major', chords: [C(2,1,'m7'), C(7,4,'dom7'), C(0,0,'maj7'), C(0,0,'maj7')] },
    iiVi:     { label: 'ii–V–i (minor)', mode: 'minor', chords: [C(2,1,'m7b5'), C(7,4,'d7b9'), C(0,0,'m6'), C(0,0,'m6')] },
    blues:    { label: '12-bar jazz blues', mode: 'major', chords: [C(0,0,'dom7'), C(5,3,'dom7'), C(0,0,'dom7'), C(7,4,'m7',2), C(0,0,'dom7',2),
      C(5,3,'dom7'), C(6,3,'dim7'), C(0,0,'dom7'), C(9,5,'dom7'), C(2,1,'m7'), C(7,4,'dom7'), C(0,0,'dom7',2), C(9,5,'dom7',2), C(2,1,'m7',2), C(7,4,'dom7',2)] },
    rhythm:   { label: 'Rhythm changes (A section)', mode: 'major', chords: [C(0,0,'six',2), C(9,5,'m7',2), C(2,1,'m7',2), C(7,4,'dom7',2), C(0,0,'six',2), C(9,5,'m7',2), C(2,1,'m7',2), C(7,4,'dom7',2),
      C(0,0,'six',2), C(0,0,'dom7',2), C(5,3,'maj7',2), C(6,3,'dim7',2), C(0,0,'six',2), C(7,4,'dom7',2), C(2,1,'m7',2), C(7,4,'dom7',2)] },
    turn:     { label: 'I–vi–ii–V turnaround', mode: 'major', chords: [C(0,0,'maj7'), C(9,5,'m7'), C(2,1,'m7'), C(7,4,'dom7')] },
    autumn:   { label: 'Autumn Leaves-style cycle (minor key)', mode: 'minor', chords: [C(5,3,'m7'), C(10,6,'dom7'), C(3,2,'maj7'), C(8,5,'maj7'), C(2,1,'m7b5'), C(7,4,'d7b9'), C(0,0,'m6'), C(0,0,'m6')] },
    mblues:   { label: '12-bar minor blues', mode: 'minor', chords: [C(0,0,'m7'), C(5,3,'m7'), C(0,0,'m7'), C(0,0,'m7'), C(5,3,'m7'), C(5,3,'m7'),
      C(0,0,'m7'), C(0,0,'m7'), C(8,5,'dom7'), C(7,4,'d7s9'), C(0,0,'m7'), C(2,1,'m7b5',2), C(7,4,'d7b9',2)] },
    custom:   { label: 'Custom (type your own)', mode: 'major', chords: [] },
  };
  // Drum grooves: [instrument, position in beats within the pattern, velocity]. In swung styles every "&" (x.5)
  // moves to the swing ratio; triplet positions (x/3) are exact.
  const eighths = (inst, n, on, off) => Array.from({ length: n * 2 }, (_, i) => [inst, i / 2, i % 2 ? off : on]);
  const DRUMS = {
    swing:    { label: 'Swing (ride, hi-hat 2 & 4, feathered kick)', bpb: 4, len: 4, swing: true, comp: 'charleston',
      hits: [['ride',0,.7],['ride',1,.85],['ride',1.5,.55],['ride',2,.7],['ride',3,.85],['ride',3.5,.55],['pedal',1,.75],['pedal',3,.75],['kick',0,.2],['kick',1,.18],['kick',2,.2],['kick',3,.18]] },
    waltz:    { label: 'Jazz waltz (3/4)', bpb: 3, len: 3, swing: true, comp: 'waltz',
      hits: [['ride',0,.8],['ride',1,.65],['ride',1.5,.5],['ride',2,.7],['pedal',1,.6],['pedal',2,.6],['kick',0,.3]] },
    bossa:    { label: 'Bossa nova', bpb: 4, len: 8, swing: false, comp: 'bossa',
      hits: [...eighths('hat', 8, .45, .3), ['kick',0,.6],['kick',1.5,.4],['kick',2,.6],['kick',3.5,.4],['kick',4,.6],['kick',5.5,.4],['kick',6,.6],['kick',7.5,.4],
        ['xstick',0,.7],['xstick',1.5,.7],['xstick',3,.7],['xstick',5,.7],['xstick',6,.7]] },
    samba:    { label: 'Samba', bpb: 4, len: 4, swing: false, comp: 'bossa',
      hits: [...Array.from({ length: 16 }, (_, i) => ['shaker', i / 4, i % 4 === 3 ? .6 : .3]), ['kick',0,.5],['kick',.75,.35],['kick',1,.85],['kick',2,.5],['kick',2.75,.35],['kick',3,.85],
        ['xstick',.5,.5],['xstick',1.75,.5],['xstick',2.5,.5],['xstick',3.25,.5]] },
    afro68:   { label: 'Afro-Cuban 6/8 (12/8 bell)', bpb: 4, len: 4, swing: false, comp: 'four',
      hits: [...[0, 2, 4, 5, 7, 9, 11].map((k) => ['cowbell', k / 3, k % 3 === 0 ? .75 : .55]), ['kick',0,.7],['kick',2,.6],['pedal',1,.55],['pedal',3,.55],
        ['conga',1 / 3,.5],['conga',7 / 3,.5],['tumba',10 / 3,.6],['tumba',11 / 3,.6]] },
    funk:     { label: 'Funk (16th feel)', bpb: 4, len: 4, swing: false, comp: 'four',
      hits: [...eighths('hat', 4, .6, .4), ['kick',0,.9],['kick',.75,.6],['kick',2.5,.8],['kick',2.75,.5],['snare',1,.95],['snare',3,.95],['ghost',1.75,.25],['ghost',2.25,.2],['ghost',3.25,.25]] },
    // v36: more funk grooves, all from the existing drum samples. 16ths are counted "1 e & a".
    funkPUTP: { label: 'Funk: Pick Up the Pieces', bpb: 4, len: 4, swing: false, comp: 'four',
      title: 'Average White Band style (Robbie McIntosh): closed 16th-note hi-hats with open hi-hats on the "and" of 2 and 3, backbeat snare on 2 and 4, kick on 1 and the "and" of 3 and 4',
      hits: [...Array.from({ length: 16 }, (_, i) => { const pos = i / 4, open = Math.abs(pos - 1.5) < 1e-6 || Math.abs(pos - 2.5) < 1e-6;
          return [open ? 'openhat' : 'hat', pos, open ? .7 : (i % 4 === 0 ? .6 : (i % 2 ? .32 : .45))]; }),
        ['kick',0,.9], ['kick',2.5,.8], ['kick',3.5,.75], ['snare',1,.95], ['snare',3,.95]] },
    funkMaceo: { label: 'Funk: Maceo / JB’s', bpb: 4, len: 4, swing: false, comp: 'four',
      title: 'James Brown band style (Clyde Stubblefield and Jabo Starks, behind Maceo Parker): 16th-note hi-hats, open hi-hat on the "and" of 4, syncopated kick, backbeat snare and quiet ghost snare notes on 16ths',
      hits: [...Array.from({ length: 16 }, (_, i) => { const pos = i / 4, open = Math.abs(pos - 3.5) < 1e-6;
          return [open ? 'openhat' : 'hat', pos, open ? .7 : (i % 4 === 0 ? .58 : (i % 2 ? .3 : .42))]; }),
        ['kick',0,.9], ['kick',1.75,.7], ['kick',2.5,.75], ['snare',1,.95], ['snare',3,.95],
        ['ghost',.75,.2], ['ghost',1.75,.22], ['ghost',2.25,.2], ['ghost',2.75,.22]] },
    funkCissy: { label: 'Funk: Cissy Strut', bpb: 4, len: 4, swing: false, comp: 'four',
      title: 'The Meters style (Zigaboo Modeliste): loose New Orleans second-line feel, two-handed 16th-note hi-hats, kick on 1, 3 and the "e" of 3, snare on 2 and 4 with extra snare hits on beat 4',
      hits: [['hat',0,.5],['hat',.25,.35],['hat',.5,.4],['hat',.75,.35], ['hat',1.25,.35],['hat',1.5,.4],['hat',1.75,.65],
        ['hat',2,.5],['hat',2.25,.35],['hat',2.5,.4],['hat',2.75,.35], ['hat',3.25,.35],['openhat',3.5,.65],
        ['kick',0,.9],['kick',2,.85],['kick',2.25,.6], ['snare',1,.95],['snare',3,.95],['ghost',3.5,.3],['snare',3.75,.6]] },
    funkShuf16: { label: 'Funk: 16th shuffle', bpb: 4, len: 4, swing: false, shuffle16: true, comp: 'four',
      title: 'Swung 16th-note funk (New Orleans and JB’s feel): the "e" and "a" of each beat are played late, backbeat snare, syncopated kick and quiet ghost notes',
      hits: [...Array.from({ length: 16 }, (_, i) => ['hat', i / 4, i % 4 === 0 ? .6 : (i % 2 ? .3 : .42)]),
        ['kick',0,.9], ['kick',1.75,.65], ['kick',2.5,.75], ['snare',1,.95], ['snare',3,.95], ['ghost',.75,.2], ['ghost',2.25,.2]] },
    rock:     { label: 'Rock', bpb: 4, len: 4, swing: false, comp: 'four',
      hits: [...eighths('hat', 4, .6, .45), ['kick',0,.9],['kick',2,.9],['kick',2.5,.7],['snare',1,1],['snare',3,1]] },
    brushes:  { label: 'Ballad brushes', bpb: 4, len: 4, swing: true, comp: 'sustain',
      hits: [['ghost',0,.35],['ghost',1,.4],['ghost',1.5,.22],['ghost',2,.35],['ghost',3,.4],['ghost',3.5,.22],['pedal',1,.55],['pedal',3,.55],['kick',0,.18],['kick',2,.15],
        ['sweep',0,.5],['sweep',1,.5],['sweep',2,.5],['sweep',3,.5]] },
    shuffle:  { label: 'Shuffle', bpb: 4, len: 4, swing: true, comp: 'charleston',
      hits: [...eighths('hat', 4, .6, .42), ['kick',0,.85],['kick',2,.8],['kick',2.5,.5],['snare',1,.9],['snare',3,.9]] },
    straight8:{ label: 'Straight 8ths', bpb: 4, len: 4, swing: false, comp: 'four',
      hits: [...eighths('ride', 4, .6, .42), ['xstick',1,.7],['xstick',3,.7],['kick',0,.6],['kick',2,.6]] },
  };
  const COMP = {   // piano hits in a bar: [position, length] in beats
    sustain: (bpb) => [[0, bpb]],
    charleston: (bpb) => (bpb === 3 ? [[0, 1], [1.5, 1.5]] : [[0, 1], [1.5, 1.5]]),
    four: (bpb) => Array.from({ length: bpb }, (_, i) => [i, 0.8]),
    bossa: (bpb) => (bpb === 3 ? [[0, 1], [1.5, 1.5]] : [[0, 1], [1.5, 1], [3, 1]]),
    waltz: (bpb) => (bpb === 3 ? [[1, 0.8], [2, 0.8]] : [[0, 1], [2, 1]]),
  };
  Object.assign(state, {
    mode: 'scales', chordRoot: 0, chordQual: 'maj7', chordInv: 0, chordArp: true, chordLoop: true, chordPlay: 'inversions', chordUpDown: true, chordBoxAcc: true,
    prog: 'iiVI', progKey: 0, comp: 'auto', progSax: 'guide', showScales: true, pianoOn: true, progLoop: true, progFrom: 0, progTo: null,
    customProg: 'Dm7 G7 | Cmaj7 | Am7 D7 | Dm7 G7', customAs: 'concert', customChords: null,
    drumsOn: false, drumVol: -6,
  });
  const swingPos = (pos, swung) => (swung && Math.abs(pos % 1 - 0.5) < 1e-6 ? Math.floor(pos) + state.swing / 100 : pos);

  // ---------- piano and drum samples (onset-trimmed exactly like the sax) ----------
  const BANK_FILES = { piano: 'samples-piano.js', drums: 'samples-drums.js' };
  const banks = {};
  const pianoVol = new Tone.Volume(-4).connect(reverb);
  const drumVol = new Tone.Volume(state.drumVol).toDestination();
  const sweepSynth = new Tone.NoiseSynth({ noise: { type: 'pink' }, envelope: { attack: 0.06, decay: 0.22, sustain: 0, release: 0.05 } });
  const sweepFilter = new Tone.Filter(2600, 'bandpass');
  sweepSynth.chain(sweepFilter, new Tone.Volume(-20), drumVol);
  async function loadBank(name) {
    if (banks[name]) return banks[name];
    if (loading['bank:' + name]) return loading['bank:' + name];
    loading['bank:' + name] = (async () => {
      if (!(window.SAX_SAMPLES && window.SAX_SAMPLES[name])) await loadScript(BANK_FILES[name]);
      const data = window.SAX_SAMPLES[name], bufs = {}, info = new Map();
      await eachPool(Object.entries(data), async ([key, url]) => {
        let audio;
        try { audio = await mainCtx.rawContext.decodeAudioData(dataUrlToArrayBuffer(url)); }
        catch (err) { console.error(`Could not decode ${name} sample ${key}`, err); return; }
        const on = onsetOf(audio);
        bufs[key] = trimTo(audio, on - PREROLL);
        if (SMOOTH && name === 'piano') bufs[key] = leanPiano(bufs[key]);
        const peak = envOnset(audio.getChannelData(0), audio.sampleRate, 0, audio.sampleRate, null, true);
        info.set(name === 'piano' ? Tone.Frequency(key).toMidi() : key, { key, peak, onset: on });
      });
      if (!Object.keys(bufs).length) throw new Error(`None of the ${name} samples could be decoded`);
      const bank = { bufs, info };
      if (name === 'piano') {
        const urls = {}; Object.entries(bufs).forEach(([k, b]) => { urls[k] = new Tone.ToneAudioBuffer(b); });
        bank.sampler = new Tone.Sampler({ urls, attack: SAMPLER_ATTACK, release: SMOOTH ? 0.7 : 1.2, curve: 'exponential' }).connect(pianoVol);
      } else {
        bank.tbufs = {}; Object.entries(bufs).forEach(([k, b]) => { bank.tbufs[k] = new Tone.ToneAudioBuffer(b); });
      }
      banks[name] = bank;
      if (SMOOTH && window.SAX_SAMPLES) delete window.SAX_SAMPLES[name];      // the encoded text is no longer needed
      return bank;
    })();
    loading['bank:' + name].catch(() => { delete loading['bank:' + name]; });
    return loading['bank:' + name];
  }
  // Smooth mode: piano only where chords are used, drums only while they are switched on; loaded again when needed
  function releaseBank(name) {
    const b = banks[name]; if (!b) return;
    if (b.sampler) { try { b.sampler.releaseAll(); b.sampler.disconnect(); b.sampler.dispose(); } catch (e) { /* */ } }
    if (b.tbufs) Object.values(b.tbufs).forEach((x) => { try { x.dispose(); } catch (e) { /* */ } });
    delete banks[name]; delete loading['bank:' + name];
    if (window.SAX_SAMPLES) delete window.SAX_SAMPLES[name];
  }
  function pruneBanks() {
    if (!SMOOTH || audioBusy() || playState !== 'idle') return;
    const dlg = $('keyChordsHelp'); if (dlg && dlg.open) return;
    const need = { piano: state.mode !== 'scales', drums: !!state.drumsOn };
    Object.keys(banks).forEach((n) => { if (!need[n]) releaseBank(n); });
  }
  let pruneTimer = null;
  const schedulePrune = () => { if (SMOOTH) { clearTimeout(pruneTimer); pruneTimer = setTimeout(pruneBanks, 1200); } };
  // load piano/drums for playback; a failure is reported but never stops the rest playing
  async function tryBank(name) {
    try { return await loadBank(name); }
    catch (err) { console.error(err); setStatus(`Could not load ${name} samples – playing without ${name}`, 'error'); return null; }
  }
  // pre-roll for a piano note (concert midi): the sampler repitches the nearest sample, which changes the 10 ms lead-in
  function pianoPre(c) {
    const info = banks.piano && banks.piano.info;
    if (!info) return { pre: PREROLL, s: null };
    for (let e = 0; e < 96; e++) {
      if (info.has(c + e)) return { pre: PREROLL / Math.pow(2, -e / 12), s: info.get(c + e) };
      if (info.has(c - e)) return { pre: PREROLL / Math.pow(2, e / 12), s: info.get(c - e) };
    }
    return { pre: PREROLL, s: null };
  }
  function drumHit(inst, t, vel, dest = drumVol, bank = banks.drums, dur = undefined) {
    if (inst === 'sweep') { sweepSynth.triggerAttackRelease(0.25, t, vel); return; }
    if (!bank || !bank.tbufs[inst]) return;
    const src = new Tone.ToneBufferSource({ context: dest.context, url: bank.tbufs[inst], curve: 'exponential', fadeIn: 0.002 }).connect(dest);
    src.start(t - PREROLL, 0, undefined, vel);
    // (dur is only used by the offline timing test, whose context is discarded: there Tone's onended fires at stop())
    if (dur) src.stop(t + dur); else src.onended = () => src.dispose();
  }
  // the drum hits that fall in beat e of the groove, at exact times inside the beat
  // v36: swung 16ths: the "e" (x.25) moves to a third of the beat, the "a" (x.75) to five sixths
  const shuffle16Pos = (pos) => { const f = pos - Math.floor(pos + 1e-9); if (Math.abs(f - 0.25) < 1e-6) return pos + 1 / 12; if (Math.abs(f - 0.75) < 1e-6) return pos + 1 / 12; return pos; };
  function drumBeat(time, e, spb, emit, style = state.drumStyle) {
    const D = DRUMS[style]; if (!D) return;
    const p = mod(e, D.len);
    D.hits.forEach(([inst, pos, vel]) => {
      const at = D.shuffle16 ? shuffle16Pos(pos) : swingPos(pos, D.swing);
      if (Math.floor(at + 1e-9) !== p) return;
      emit({ kind: 'drum', inst, t: time + (at - p) * spb, vel, beat: e + (at - p) });
    });
  }
  function setDrumStyle(style) {
    if (!DRUMS[style]) return;
    state.drumStyle = style; $('drumSel').value = style;
    $('drumNote').textContent = DRUMS[style].bpb === 3 && state.mode !== 'prog' ? '3/4 groove: the exercise stays in 4/4 (use Progressions for waltz bars)' : '';
    if (state.mode === 'prog' && !isPlaying()) refreshAll();
  }

  // ---------- chord building ----------
  const spOfRoot = (pc) => { const [letter, acc] = ROOT_NAMES[mod(pc, 12)]; return { letter, acc }; };
  // chord roots: as the written key names, except C♯ (written D♭ would sound as concert C♭)
  const chordRootSp = (pc) => (mod(pc, 12) === 1 ? { letter: 0, acc: 1 } : spOfRoot(pc));
  const spName = (sp) => LETTERS[sp.letter] + ACC_SYM[sp.acc];
  // chord tones spelled from a spelled root: [{ letter, acc, semis }]
  function chordTones(root, q) {
    const rootPc = mod(LETTER_PC[root.letter] + root.acc, 12);
    return QUAL[q].tones.map(([st, ls]) => {
      const letter = mod(root.letter + ls, 7), pc = mod(rootPc + st, 12);
      return { letter, acc: mod(pc - LETTER_PC[letter] + 6, 12) - 6, semis: st };
    });
  }
  const coreCount = (q) => Math.min(QUAL[q].tones.length, 4);
  // a voicing in written pitch: chord tones stacked from rootMidi, the lowest `inv` chord tones moved up an octave
  function voiceChord(root, q, inv, rootMidi) {
    const tones = chordTones(root, q).map((t) => ({ ...t, midi: rootMidi + t.semis }));
    for (let i = 0; i < inv && i < coreCount(q) - 1; i++) tones[i].midi += 12;
    return tones.sort((a, b) => a.midi - b.midi);
  }
  const symbolOf = (root, q, bass) => spName(root) + QUAL[q].sym + (bass ? '/' + spName(bass) : '');
  const INV_NAMES = ['Root', '1st inv', '2nd inv', '3rd inv'];
  function degOf(t) {
    if (t.deg) return t.deg;
    const ls = t.ls;
    if (typeof ls === 'number') return ls + 1;
    // recover letter-steps from semis against the common chord-tone map
    const map = { 0: 1, 3: 3, 4: 3, 5: 4, 6: 5, 7: 5, 8: 5, 9: 6, 10: 7, 11: 7, 13: 9, 14: 9, 15: 9, 21: 13 };
    return map[((t.semis % 12) + 12) % 12] || 1;
  }
  function coreTones(root, q) {
    const n = coreCount(q);
    return chordTones(root, q).slice(0, n).map((t, i) => {
      const ls = QUAL[q].tones[i][1];
      return { ...t, ls, deg: ls + 1 };
    });
  }
  function permsOf(arr) {
    if (arr.length <= 1) return [arr.slice()];
    const out = [];
    arr.forEach((x, i) => { permsOf(arr.filter((_, j) => j !== i)).forEach((p) => out.push([x, ...p])); });
    return out;
  }
  // every ordering, grouped by starting tone (the tone order of the chord: 1, then 3, then 5…)
  function matrixPerms(tones) {
    const out = [];
    tones.forEach((start, i) => {
      const rest = tones.filter((_, j) => j !== i);
      permsOf(rest).forEach((p) => out.push([start, ...p]));
    });
    return out;
  }
  function placeNear(t, near) {
    const pc = mod(LETTER_PC[t.letter] + t.acc, 12);
    const lo = LOW, hi = topWritten();
    let best = null;
    for (let m = lo; m <= hi; m++) {
      if (mod(m, 12) !== pc) continue;
      if (best === null || Math.abs(m - near) < Math.abs(best - near) || (Math.abs(m - near) === Math.abs(best - near) && m >= near)) best = m;
    }
    return best != null ? best : Math.max(lo, Math.min(hi, near));
  }
  function clampVoicing(tones) {
    const lo = LOW, hi = topWritten();
    const out = tones.map((t) => ({ ...t }));
    const minM = () => Math.min(...out.map((t) => t.midi));
    const maxM = () => Math.max(...out.map((t) => t.midi));
    while (maxM() > hi && minM() - 12 >= lo) out.forEach((t) => { t.midi -= 12; });
    while (minM() < lo && maxM() + 12 <= hi) out.forEach((t) => { t.midi += 12; });
    out.forEach((t) => {
      while (t.midi > hi && t.midi - 12 >= lo) t.midi -= 12;
      while (t.midi < lo && t.midi + 12 <= hi) t.midi += 12;
    });
    return out.sort((a, b) => a.midi - b.midi);
  }
  function degLabel(tones) { return tones.map(degOf).join('\u2002'); }
  const toConcertSp = (sp, steps = -1) => { const t = transposeSp({ ...sp, midi: 60 + mod(LETTER_PC[sp.letter] + sp.acc, 12) }, steps, -2); return { letter: t.letter, acc: t.acc }; };
  const fromConcertSp = (sp) => { const t = transposeSp({ ...sp, midi: 60 + mod(LETTER_PC[sp.letter] + sp.acc, 12) }, 1, 2); return { letter: t.letter, acc: t.acc }; };
  const spNote = (t) => ({ letter: t.letter, acc: t.acc, midi: t.midi });

  // ---------- progression model ----------
  const progKeySp = (pcIn = state.progKey) => {
    const P = PROGS[state.prog];
    let sp = spOfRoot(pcIn);
    // pick the enharmonic with the smaller key signature for this mode (e.g. C♯ minor rather than D♭ minor)
    const cands = [];
    for (let L = 0; L < 7; L++) { const acc = mod(pcIn - LETTER_PC[L] + 6, 12) - 6; if (Math.abs(acc) <= 1) cands.push({ letter: L, acc, mode: P.mode }); }
    // fewest accidentals over the written AND concert keys (written D♭ would be concert C♭, so C♯/B wins); tie -> simpler concert key
    const cost = (k) => Math.abs(sigCount(k)) + Math.abs(sigCount(concertKey(k)));
    cands.sort((a, b) => cost(a) - cost(b) || Math.abs(sigCount(concertKey(a))) - Math.abs(sigCount(concertKey(b))));
    if (cands.length) sp = cands[0];
    return { letter: sp.letter, acc: sp.acc, mode: P.mode };
  }
  const QUAL_BY_SYM = [['m(maj7)', 'mMaj7'], ['mmaj7', 'mMaj7'], ['maj9', 'maj9'], ['maj7', 'maj7'], ['Δ7', 'maj7'], ['Δ', 'maj7'], ['m7b5', 'm7b5'], ['m7♭5', 'm7b5'], ['ø7', 'm7b5'], ['ø', 'm7b5'],
    ['dim7', 'dim7'], ['°7', 'dim7'], ['o7', 'dim7'], ['dim', 'dim'], ['°', 'dim'], ['m9', 'm9'], ['m7', 'm7'], ['m6', 'm6'], ['min', 'min'], ['m', 'min'], ['-7', 'm7'], ['-', 'min'],
    ['7b9', 'd7b9'], ['7♭9', 'd7b9'], ['7#9', 'd7s9'], ['7♯9', 'd7s9'], ['13', 'thirteen'], ['9', 'nine'], ['7', 'dom7'], ['6', 'six'], ['sus4', 'sus4'], ['sus', 'sus4'], ['aug', 'aug'], ['+', 'aug'], ['', 'maj']];
  function parseChord(txt) {
    const m = /^([A-Ga-g])([#♯b♭]?)(.*)$/.exec(txt.trim());
    if (!m) return null;
    const letter = LETTERS.indexOf(m[1].toUpperCase()), acc = m[2] === '#' || m[2] === '♯' ? 1 : m[2] ? -1 : 0;
    const hit = QUAL_BY_SYM.find(([s]) => m[3] === s);
    return hit ? { root: { letter, acc }, q: hit[1] } : null;
  }
  function parseCustom(text, as) {
    const bars = text.split('|').map((b) => b.trim()).filter(Boolean);
    const out = [];
    for (const bar of bars) {
      const parts = bar.split(/\s+/).filter(Boolean);
      if (!parts.length || parts.length > 4) return { error: `"${bar}": 1 to 4 chords per bar` };
      const beats = parts.length === 3 ? [2, 1, 1] : parts.map(() => 4 / parts.length);
      for (let i = 0; i < parts.length; i++) {
        const c = parseChord(parts[i]);
        if (!c) return { error: `Can't read "${parts[i]}"` };
        out.push({ root: as === 'concert' ? fromConcertSp(c.root) : c.root, q: c.q, b: beats[i] });
      }
    }
    return out.length ? { chords: out } : { error: 'Type at least one chord' };
  }
  // the chords of the current progression in written pitch: [{ root (written sp), q, b }]
  function progChords() {
    const P = PROGS[state.prog];
    if (state.prog === 'custom') return state.customChords || [];
    const k = progKeySp();
    return P.chords.map((c) => {
      const letter = mod(k.letter + c.l, 7), pc = mod(LETTER_PC[k.letter] + k.acc + c.s, 12);
      let root = { letter, acc: mod(pc - LETTER_PC[letter] + 6, 12) - 6 };
      // a diminished 7th is symmetrical: write F♯°7 rather than E♯°7, C°7 rather than B♯°7
      if (c.q === 'dim7' && ((root.acc === 1 && (letter === 2 || letter === 6)) || (root.acc === -1 && (letter === 0 || letter === 3)))) root = spOfRoot(pc);
      return { root, q: c.q, b: c.b, key: k, deg: mod(c.l, 7) };
    });
  }
  const progBpb = () => (DRUMS[state.drumStyle].bpb === 3 && state.drumsOn ? 3 : 4);
  const compStyle = () => (state.comp === 'auto' ? (state.drumsOn ? DRUMS[state.drumStyle].comp : 'charleston') : state.comp);
  const lineSwung = () => state.drumsOn ? DRUMS[state.drumStyle].swing : true;

  // concert piano voicing near the previous one (smooth voice leading): rootless for 9th/13th chords
  function pianoVoicing(root, q, prev) {
    const tones = chordTones(root, q);
    let pcs;
    const pcOf = (t) => mod(LETTER_PC[t.letter] + t.acc, 12);
    const rootC = mod(pcOf(tones[0]) + TRANSPOSE, 12);
    const cpc = tones.map((t) => mod(pcOf(t) + TRANSPOSE, 12));
    if (tones.length >= 6) pcs = [cpc[1], cpc[5], cpc[3], cpc[4]];        // 13: 3, 13, 7, 9
    else if (tones.length === 5) pcs = [cpc[1], cpc[2], cpc[3], cpc[4]];   // 9ths: 3, 5, 7, 9 (rootless)
    else pcs = cpc.slice(0, 4);
    const cands = [];
    for (let r = 0; r < pcs.length; r++) {
      const order = pcs.slice(r).concat(pcs.slice(0, r));
      for (let base = 50; base <= 62; base++) {
        if (mod(base, 12) !== order[0]) continue;
        const v = [base]; order.slice(1).forEach((pc) => { let m = v[v.length - 1] + 1; while (mod(m, 12) !== pc) m++; v.push(m); });
        if (v[v.length - 1] <= 76) cands.push(v);
      }
    }
    const cost = (v) => (prev ? v.reduce((a, m, i) => a + Math.abs(m - (prev[i] ?? prev[prev.length - 1])), 0) : Math.abs((v[0] + v[v.length - 1]) / 2 - 62));
    cands.sort((a, b) => cost(a) - cost(b));
    return { notes: cands[0], bass: 36 + mod(rootC - 0, 12) + (mod(rootC, 12) < 4 ? 12 : 0) };
  }

  // ---------- chord-tone drills (Chords mode) ----------
  // After a lesson on learning chord tones: 7th arpeggios on every degree of the major scale, 3-6-2-5-1 arpeggios
  // (optionally with smooth voice-leading), a tune's chords (Autumn Leaves) arpeggiated, and a non-stop line "up and
  // down the horn" through the changes. The Root menu is the key; Keys can carry on through all 12 keys.
  const DRILLS = {
    diat: { label: 'Major scale 7th arpeggios' },
    '36251': { label: '3-6-2-5-1 arpeggios' },
    tune: { label: 'Autumn Leaves arpeggios' },
    horn: { label: 'Up and down the horn' },
  };
  const MAJ_STEPS = [0, 2, 4, 5, 7, 9, 11], DIAT_Q = ['maj7', 'm7', 'm7', 'maj7', 'dom7', 'm7', 'm7b5'];
  // Autumn Leaves (A section) by degree of the major key: ii V I IV viiø III7 vi VI7 (written C: Dm7 G7 Cmaj7 Fmaj7 Bø7 E7 Am7 A7)
  const AUTUMN = [[1, 'm7'], [4, 'dom7'], [0, 'maj7'], [3, 'maj7'], [6, 'm7b5'], [2, 'dom7'], [5, 'm7'], [5, 'dom7']];
  // a written major key for a pitch class: fewest accidentals over the written and concert keys
  function drillKeySp(pc) {
    const cands = [];
    for (let L = 0; L < 7; L++) { const acc = mod(pc - LETTER_PC[L] + 6, 12) - 6; if (Math.abs(acc) <= 1) cands.push({ letter: L, acc, mode: 'major' }); }
    const cost = (k) => Math.abs(sigCount(k)) + Math.abs(sigCount(concertKey(k)));
    return cands.sort((a, b) => cost(a) - cost(b))[0];
  }
  const degChord = (k, deg, q) => {
    const letter = mod(k.letter + deg, 7), pc = mod(LETTER_PC[k.letter] + k.acc + MAJ_STEPS[deg], 12);
    return { root: { letter, acc: mod(pc - LETTER_PC[letter] + 6, 12) - 6 }, q, key: k, deg };
  };
  // drill 1 helpers: jazz Roman numerals, plain-English names and symbols (Δ = major 7, ø = half-diminished)
  const DIAT_RN = ['I', 'ii', 'iii', 'IV', 'V', 'vi', 'vii°'];   // plain numerals: the chord symbol shows the quality
  const ORD = ['1st', '2nd', '3rd', '4th', '5th', '6th', '7th'];
  const QWORD = { maj7: 'major 7', m7: 'minor 7', dom7: 'dominant 7', m7b5: 'half-diminished (minor 7 ♭5)' };
  const DSYM = { maj7: 'Δ', m7: 'm7', dom7: '7', m7b5: 'ø7' };
  const drillSym = (root, q) => spName(root) + (DSYM[q] !== undefined ? DSYM[q] : QUAL[q].sym);
  // the note dial in Chords mode: the chord's tones (written pitch), its root and symbol
  let dialChord = null;
  const chordDialInfo = (c) => {
    const ts = chordTones(c.root, c.q), notes = [];
    ts.forEach((t) => { const pc = pcOfSp(t); if (!notes.some((o) => o.pc === pc)) notes.push({ pc, name: spName(t) }); });
    return { notes, root: pcOfSp(c.root), label: drillSym(c.root, c.q) + (c.bass ? '/' + spName(c.bass) : ''), chord: true };
  };
  const dialNote = (midi, c) => {
    const t = c && chordTones(c.root, c.q).find((x) => pcOfSp(x) === mod(midi, 12));
    const sp = t ? { letter: t.letter, acc: t.acc, midi } : writtenSpell(midi);
    return { midi, written: spelledName(sp), concert: spelledName(t ? transposeSp(sp, -1, TRANSPOSE) : concertSpell(midi)) };
  };
  const toneNames = (c) => chordTones(c.root, c.q).slice(0, 4).map(spName).join(' ');

  // ---------- "What's going on": each drill chord's job in the key, worked out from the chords the drill builds ----------
  // numeral + function by degree and chord type; secondary dominants name the chord they pull to (built on the degree a 4th up)
  const FN_TABLE = {
    '36251': { '2m7b5': ['iiiø7', 'ii of the ii chord (minor ii–V)'], '5dom7': ['VI7', 'V7 of ii — secondary dominant'], '1m7': ['ii7', 'the ii chord'], '4dom7': ['V7', 'V7: leads home to I'], '0maj7': ['IΔ7', 'home: the I chord'] },
    tune: { '1m7': ['ii7', 'ii of the major key'], '4dom7': ['V7', 'V7 of the major key'], '0maj7': ['IΔ7', 'home in the major key'], '3maj7': ['IVΔ7', 'IV: steps across to the relative minor'],
      '6m7b5': ['viiø7', 'iiø7 of the relative minor'], '2dom7': ['III7', 'V7 of vi — secondary dominant'], '5m7': ['vi7', 'i of the relative minor'], '5dom7': ['VI7', 'V7 of ii — secondary dominant, back to the top'] },
  };
  FN_TABLE.horn = FN_TABLE.tune;
  const natName = (t, k) => spName(t) + (t.acc === 0 && keySigAccs(k)[t.letter] !== 0 ? ' natural' : '');
  const keyPcs = (k) => MAJ_STEPS.map((st) => mod(LETTER_PC[k.letter] + k.acc + st, 12));
  const diatChord = (k, deg) => degChord(k, deg, DIAT_Q[deg]);
  const chSym = (c) => symbolOf(c.root, c.q);
  function chordFn(c, drill) {
    const k = c.key, tones = chordTones(c.root, c.q).slice(0, 4), inKey = keyPcs(k);
    const out = tones.filter((t) => !inKey.includes(pcOfSp(t)));
    let rn, fn;
    if (drill === 'diat') { rn = DIAT_RN[c.deg]; fn = `the ${ORD[c.deg]} chord of the key, a ${QWORD[c.q]}`; }
    else { [rn, fn] = (FN_TABLE[drill] || {})[c.deg + c.q] || [DIAT_RN[c.deg], QWORD[c.q]]; }
    const tgt = c.q === 'dom7' && c.deg !== 4 ? diatChord(k, mod(c.deg + 3, 7)) : null;
    if (tgt) fn = fn.replace(/ of (ii|vi)\b/, (m0, r) => ` of ${r} (${chSym(tgt)})`);
    // why each out-of-key note is there
    const why = out.map((t) => {
      const iv = tones.indexOf(t);
      if (tgt && iv === 1) return `${natName(t, k)} (its 3rd) isn't in ${keyLabel(k)}: it is the leading note of ${spName(tgt.root)} and pulls up a semitone to it`;
      if (c.q === 'm7b5' && iv === 2) { const ii = diatChord(k, mod(c.deg - 1, 7)); return `${natName(t, k)} (its ♭5) isn't in ${keyLabel(k)}: it is borrowed from ${spName(ii.root)} minor, the key of the chord it is heading for`; }
      return `${natName(t, k)} isn't in ${keyLabel(k)}`;
    });
    return { rn, fn, tones, out, why, tgt };
  }
  const chordTip = (c, drill) => { const f = chordFn(c, drill); return `${chSym(c)} — ${f.rn}, ${f.fn}: ${f.tones.map(spName).join(' ')}` + (f.out.length ? ` · not in the key: ${f.out.map((t) => natName(t, c.key)).join(', ')}` : ''); };
  const RN_DEG = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];
  const Q_MINORISH = /^(m7|m9|m6|mMaj7|min)$/;
  function progRoman(c, k) {
    if (!k || !c || !c.root) return QUAL[c && c.q] ? QUAL[c.q].sym : '';
    const deg = c.deg != null ? c.deg : mod(c.root.letter - k.letter, 7);
    const tonicPc = mod(LETTER_PC[k.letter] + (k.acc || 0), 12);
    const rootPc = pcOfSp(c.root);
    const iv = mod(rootPc - tonicPc, 12);
    const nat = (k.mode === 'minor' ? [0, 2, 3, 5, 7, 8, 10] : MAJ_STEPS)[deg];
    const alt = iv - nat;
    const acc = alt === 1 ? '\u266f' : alt === -1 ? '\u266d' : alt === 2 ? 'x' : alt === -2 ? '\u266d\u266d' : '';
    let base = RN_DEG[deg];
    if (Q_MINORISH.test(c.q) || c.q === 'm7b5' || c.q === 'dim7' || c.q === 'dim') base = base.toLowerCase();
    const suf = { maj7: '\u03947', six: '6', maj9: '\u03949', maj: '', min: '', m7: '7', m9: '9', m6: '6', mMaj7: 'm(\u03947)',
      dom7: '7', nine: '9', thirteen: '13', d7b9: '7\u266d9', d7s9: '7\u266f9', m7b5: '\u00f87', dim7: '\u00b07', dim: '\u00b0',
      aug: '+', sus4: 'sus' }[c.q];
    return acc + base + (suf !== undefined ? suf : (QUAL[c.q] && QUAL[c.q].sym) || '');
  }
  function progJob(c, k) {
    if (!k || !c) return '';
    const deg = c.deg != null ? c.deg : mod(c.root.letter - k.letter, 7);
    const q = c.q;
    const tonicPc = mod(LETTER_PC[k.letter] + (k.acc || 0), 12);
    const iv = mod(pcOfSp(c.root) - tonicPc, 12);
    if (deg === 0 && (q === 'dom7' || q === 'nine' || q === 'thirteen')) return 'the home chord of this blues';
    if (deg === 0 && (q === 'maj7' || q === 'six' || q === 'maj9' || q === 'maj')) return 'the home chord (I) of this key';
    if (deg === 0 && (q === 'm7' || q === 'm6' || q === 'min' || q === 'm9')) return 'the home chord (i) of this minor key';
    if (deg === 3 && (q === 'dom7' || q === 'nine') && iv === 5) return 'the IV chord, a standard blues move';
    if (deg === 3 && (q === 'maj7' || q === 'six' || q === 'm7')) return 'the IV chord, built on the 4th note of the key';
    if (q === 'dim7' && iv === 6) return 'a passing \u266fiv\u00b07, stepping between IV and I';
    if (deg === 1 && (q === 'm7' || q === 'm9')) return 'the ii chord, which leads to V';
    if (deg === 1 && q === 'm7b5') return 'the ii chord in minor (half-diminished), which leads to V';
    if (deg === 4 && (q === 'dom7' || q === 'd7b9' || q === 'd7s9' || q === 'nine')) return 'the V chord, which pulls towards I';
    if (deg === 5 && q === 'dom7') return 'VI7, a secondary dominant (the V of ii)';
    if (deg === 5 && (q === 'm7' || q === 'm6')) return 'the vi chord, built on the 6th note (the relative minor)';
    if (deg === 2 && q === 'dom7') return 'III7 \u2014 a secondary dominant (the V of vi)';
    if (deg === 2 && q === 'maj7') return 'the III chord, often the relative major in a minor-key tune';
    if (deg === 6 && (q === 'm7b5' || q === 'dim7')) return 'the vii chord, often leading to I or into a minor key';
    if (iv === 8 && q === 'dom7') return '\u266dVI7 \u2014 a dominant on the flattened 6th, a common colour in a minor blues';
    return 'a ' + (QWORD[q] || (QUAL[q] && QUAL[q].label) || q) + ' built on the ' + ORD[deg] + ' note of the key';
  }
  function progRole(c, k) { return { rn: progRoman(c, k), fn: progJob(c, k) }; }
  const PROG_FORM = {
    iiVI: 'A short major-key cadence: ii (the chord on the 2nd note) leads to V (the dominant), which pulls home to I. The last bar stays on I so you can hear it settle.',
    iiVi: 'The minor-key version of the same cadence: ii\u00f87 (half-diminished) to V7\u266d9, landing on i. The flattened 9th on V tightens the pull into the minor home chord.',
    blues: 'A 12-bar jazz blues in three 4-bar phrases. I, IV and V are written as dominant 7ths, the usual blues sound. Bars 1\u20134 start on I, visit IV, and come home; bar 4 often uses a short ii\u2013V (two beats each) into the next phrase. Bars 5\u20138 move to IV, sometimes with a passing \u266fiv\u00b07, then come home to I and a VI7 that points to the turnaround. Bars 9\u201312 are the turnaround: ii\u2013V, then I and a quicker VI\u2013ii\u2013V that sends you back to the top.',
    rhythm: 'The A section of rhythm changes (the form behind tunes like I Got Rhythm): a busy I\u2013vi\u2013ii\u2013V, then a move to IV with a diminished passing chord, ending with a ii\u2013V back to I.',
    turn: 'A I\u2013vi\u2013ii\u2013V turnaround: four bars that walk from the home chord, through vi and ii, to V, ready to start again.',
    autumn: 'A cycle in the style of Autumn Leaves. It swings between the relative major and the minor key: a ii\u2013V\u2013I in the major, then a minor ii\u2013V\u2013i, and a secondary dominant that turns the line back to the top.',
    mblues: 'A 12-bar minor blues. It sits on i and iv; the last four bars use a \u266dVI\u2013V (or a minor ii\u2013V) to pull back to i.',
    custom: 'Your own chord progression. The numerals below tell you each chord\u2019s job in the chosen key.',
  };
  function saxHearShort() {
    if (state.progSax === 'none') return 'the sax sits out, so you can play';
    if (state.progSax === 'guide') return 'the sax plays guide tones (the 3rd and 7th of each chord)';
    return 'the sax plays chord tones (the 1st, 3rd, 5th and 7th of each chord)';
  }
  function saxHearWhy() {
    if (state.progSax === 'none') return 'Nothing: the sax sits out so you can play the changes yourself. The piano and drums still give you the harmony and the time.';
    if (state.progSax === 'guide') return 'Guide tones are the 3rd and 7th of each chord. Together they tell you the quality of the chord \u2014 whether it is major, minor or dominant \u2014 and they often move by a step into the next chord. That stepwise path is why they are a good first way to hear, and then to play, the changes.';
    return 'Chord tones are the 1st, 3rd, 5th and 7th of each chord \u2014 the full shape of the chord, played up and down. Once the guide tones feel settled, these four notes spell out every chord completely.';
  }

  const Ehtml = (x) => String(x).replace(/&/g, '&amp;').replace(/</g, '&lt;');
  function chordScaleTableHTML() {
    return '<h3>Which scale fits which chord</h3>'
      + '<p>These are the usual first choices. The names are modes of the major scale, unless noted. The chord’s 3rd and 7th still come first: the scale fills the space between them.</p>'
      + '<table class="ch-tab tip-scales"><tr><th>Chord</th><th>Scale that fits</th><th>In plain English</th></tr>'
      + '<tr><td>m7 (ii, vi)</td><td>Dorian</td><td>The minor scale with a raised 6th. On a ii chord it is simply the parent major scale, starting on the 2nd degree.</td></tr>'
      + '<tr><td>7 (V, or a blues I7/IV7)</td><td>Mixolydian</td><td>The major scale with a flattened 7th — the same as the chord’s own 7th.</td></tr>'
      + '<tr><td>maj7 (I, IV)</td><td>Ionian, or Lydian</td><td>Ionian is the ordinary major scale. Lydian (major with a raised 4th) is a brighter colour, and a safe choice on IV, where the natural 4th can rub against the chord’s 3rd.</td></tr>'
      + '<tr><td>sus♭9, or a m7 with a flat 2nd</td><td>Phrygian</td><td>The minor scale with a flattened 2nd. It has a Spanish or flamenco colour, and it is the usual first choice on a sus♭9 chord.</td></tr>'
      + '<tr><td>maj7♯11 (often a IV chord)</td><td>Lydian</td><td>The major scale with a raised 4th — a brighter colour that avoids the natural 4th rubbing against the chord’s 3rd.</td></tr>'
      + '<tr><td>m7♭5 (the half-diminished, often vii or a minor ii)</td><td>Locrian, or Locrian ♮2</td><td>Locrian is the major scale starting on the 7th. Many players prefer Locrian with a natural 2nd (Locrian ♮2), which is a little smoother over the chord.</td></tr>'
      + '<tr><td>7♭9, 7alt, 7♯9 (an altered V)</td><td>Altered, or half-whole diminished</td><td>The altered scale is the melodic minor starting a half-step above the root; it carries the flattened and raised 9ths and 5ths. Half-whole diminished also fits a 7♭9 / 7♯9.</td></tr>'
      + '</table>';
  }
  function guideToneHTML(k) {
    // a concrete ii–V–I in the written key when we have one, plus the C example everyone meets first
    const inC = 'In written C major the chords are Dm7 – G7 – Cmaj7. The 3rd and 7th are F and C, then B and F, then E and B. Notice the smooth steps: C moves down to B, F stays and then moves down to E, and B stays. That is the classic guide-tone path.';
    let extra = '';
    if (k && k.mode === 'major') {
      try {
        const ii = degChord(k, 1, 'm7'), V = degChord(k, 4, 'dom7'), I = degChord(k, 0, 'maj7');
        const tones = (c) => chordTones(c.root, c.q);
        const pair = (c) => { const t = tones(c); const third = t[1], sev = t.find((x) => [9, 10, 11].includes(x.semis)) || t[2]; return spName(third) + ' and ' + spName(sev); };
        if (!(k.letter === 0 && k.acc === 0)) {
          extra = ' In this written key, ' + Ehtml(jazzSym(ii.root, ii.q)) + ' – ' + Ehtml(jazzSym(V.root, V.q)) + ' – ' + Ehtml(jazzSym(I.root, I.q))
            + ' has the guide tones ' + Ehtml(pair(ii)) + ', then ' + Ehtml(pair(V)) + ', then ' + Ehtml(pair(I)) + '.';
        }
      } catch (err) { extra = ''; }
    }
    return '<h3>How the 3rd and 7th move in a ii–V–I</h3>'
      + '<p>The 3rd and 7th of each chord are the <b>guide tones</b>: together they tell you whether the chord is major, minor or dominant, and they often move by a single step into the next chord. That stepwise path is why they are a good first way to hear, and then to play, the changes.</p>'
      + '<p>' + inC + extra + '</p>';
  }
  function scalesHelpHTML() {
    return '<h2 id="phTitle">Scales and patterns</h2>'
      + '<p class="ch-lead">A scale is the set of notes that belong to a key. A pattern — thirds, 1–2–3–5, triads, 7th arpeggios — is a way of moving through those notes, so you learn the key as a shape, not only as a ladder from the root.</p>'
      + '<h3>Why this helps your improvising</h3>'
      + '<p>Improvising is mostly choosing notes that fit the chord that is sounding. If you know the scale that matches the chord, and you can start it from any degree, you have a path through the changes. Patterns teach you to leave the root and still land on chord tones (the 1st, 3rd, 5th and 7th).</p>'
      + chordScaleTableHTML()
      + '<h3>The seven modes of the major scale</h3>'
      + '<p>Each mode is the major scale started on a different degree. Use <b>Mode</b> in the play area to hear them from one parent key — the heading stays on that key (in C major, Dorian starts on D). Or choose <b>Modes of a key</b> in the Scale menu to put all seven in the playlist, each tickable. <b>Mode on every root</b> takes one mode (Dorian, say) around all twelve roots: each row is that root’s major scale with the altered degrees marked (C Dorian is C major with a ♭3 and a ♭7).</p>'
      + '<table class="ch-tab tip-scales"><tr><th>Degree</th><th>Mode</th><th>In plain English</th></tr>'
      + '<tr><td>1st</td><td>Ionian (major)</td><td>The ordinary major scale. Fits a maj7 chord.</td></tr>'
      + '<tr><td>2nd</td><td>Dorian</td><td>Minor with a raised 6th. Fits a m7, especially a ii chord.</td></tr>'
      + '<tr><td>3rd</td><td>Phrygian</td><td>Minor with a flat 2nd. Fits a sus♭9, or a m7 with a Spanish colour.</td></tr>'
      + '<tr><td>4th</td><td>Lydian</td><td>Major with a raised 4th. Fits a maj7♯11, and is a bright choice on a IV chord.</td></tr>'
      + '<tr><td>5th</td><td>Mixolydian</td><td>Major with a flat 7th. Fits a dominant 7th.</td></tr>'
      + '<tr><td>6th</td><td>Aeolian (natural minor)</td><td>The natural minor scale. Fits a m7, often a vi chord.</td></tr>'
      + '<tr><td>7th</td><td>Locrian</td><td>Minor with a flat 2nd and a flat 5th. Fits a m7♭5.</td></tr>'
      + '</table>'
      + '<p>Every major key has a <b>relative minor</b> that starts on its 6th note and shares the same key signature (C major and A minor, G major and E minor). That is the natural minor in Step 2. The other minor forms (harmonic, jazz melodic, and Dorian) change a note or two against the same root’s major scale — those changes are marked in amber.</p>'
      + '<p>The key wheel follows the same idea: jazz tunes often move in 4ths (adding flats: C, F, B♭…). A ii–V–I is three steps that way around the circle. Press <b>Why?</b> on the wheel for more on that.</p>'
      + '<p><b>5-note groups</b> (1–2–3–4–5, then from the 2nd degree, and so on) train your fingers to start on every degree of the scale, not only the root. It is a common jazz building block: a short, singable run you can aim so that it lands on a chord tone.</p>'
      + '<h3>How to practise</h3>'
      + '<ul class="tip-list">'
      + '<li>Start slowly with a metronome, one key, until the notes are even and in time. Then nudge the tempo up a little. Speed that is not steady is just a blur.</li>'
      + '<li>Accent the first note of each group (or beats 2 and 4) so the pattern has a pulse, not a stream of equal notes.</li>'
      + '<li>Interleave: a few minutes on one key, then a different key or a different pattern, then back. Short bursts with a brief rest beat grinding the same line for half an hour.</li>'
      + '<li>Sing a short phrase, then play it. If you can sing it, you can hear it — and you will play it more in tune.</li>'
      + '</ul>'
      + '<div class="tip-mistake"><h3 style="margin-top:0">A common mistake</h3><p>Only practising the scale up and down from the root, then freezing when a phrase has to start on the 3rd or the 5th. Start from different degrees, and play the pattern over a progression so you hear which notes are the chord tones.</p></div>'
      + '<p class="ch-foot">Press Esc or click outside to close.</p>';
  }
  function ltHelpHTML() {
    return '<h2 id="phTitle">Long tones</h2>'
      + '<p class="ch-lead">A long tone is one note, held steadily, then a short rest, then the next note. It is the simplest way to train a focused sound, steady pitch and supported air — the thing people hear first, before any pattern.</p>'
      + '<h3>Why this helps your sound</h3>'
      + '<p>A tenor that is in tune, with a centred tone, makes every scale and solo sit better. Long tones also open the way to <b>overtones</b> (fingering a low note and letting a higher harmonic speak): the same air and voicing that make a long tone sit also make overtones speak, and overtones in turn feed back into a fuller sound on ordinary notes. The optional swell (messa di voce) trains control of quiet and loud on one breath.</p>'
      + '<h3>On tenor, in particular</h3>'
      + '<p>Support the air from the body; do not bite the mouthpiece or blow harder to “fix” a thin note. Use the drone (a quiet concert-pitch reference) and the tuner together: the drone is what you blend with, the tuner is a check. On many tenors some mid-range notes (around written D and E, especially) can sit a little sharp, and the lowest notes can wander sharp or flat depending on the horn, the reed and how you voice them. Treat that as a tendency to listen for, not a rule, and adjust with air and voicing first, mouthpiece position second.</p>'
      + '<h3 id="phOvertones">Overtones (harmonics)</h3>'
      + '<p>Every low note has a family of higher notes inside it, called <b>partials</b> or <b>overtones</b>. Finger a low B♭ and, without changing a finger, you can make the note jump to the one an octave up, then an octave and a fifth, then two octaves, and so on. On the <b>Sound</b> tab choose <b>Overtones</b> and the stave shows the fingered note (partial 1) and the partials above it.</p>'
      + '<p><b>What changes the note is your voicing, not your fingers.</b> The shape of your mouth and throat, the position of your tongue and the speed and focus of your air decide which partial speaks. Think of the vowel “oh” for the low note and then “ee” (a smaller, brighter space) as you climb. Keep a relaxed jaw: biting does not help and tends to go sharp.</p>'
      + '<p>This is the foundation for <b>altissimo</b>. The notes above the normal range are played by controlling the same partials, so a player who can make clean, centred overtones from low B♭ to D has done much of the voicing training that altissimo needs.</p>'
      + '<ul class="tip-list">'
      + '<li>Start with partials 1 to 3 and only go to 5 when 2 and 3 speak cleanly. Low B♭ is the easiest place to start; the other low fingerings (B, C, C♯, D) are good for variety.</li>'
      + '<li>Aim for the reference tone each time (keep Drone on). If you get the wrong partial, ease off and reset the air instead of squeezing the reed.</li>'
      + '<li>Partial 5 can sit a little flat of a piano’s note, and on a real saxophone partials can sit a bit off, so trust your ear and the reference tone. The tuner is a check, not a target to chase by force.</li>'
      + '<li>Breathe, then slur between partials smoothly. Five seconds each with a short rest is plenty.</li>'
      + '</ul>'
      + '<h3>How to practise</h3>'
      + '<ul class="tip-list">'
      + '<li>Start around eight seconds, not thirty. A steady eight seconds with a rest is worth more than a long, fading blast.</li>'
      + '<li>Tick the drone and, when the microphone is available, watch the traces. Aim to stay inside the shaded band; if you drift, reset the air rather than squeezing the embouchure.</li>'
      + '<li>Work in short sets (a handful of notes, a short break, then another set, perhaps in a different register). Interleaving and brief rests beat one exhausted half-hour.</li>'
      + '<li>Once a mid-range note is steady, try the same note as an overtone from a lower fingering, and compare the two sounds.</li>'
      + '</ul>'
      + '<div class="tip-mistake"><h3 style="margin-top:0">A common mistake</h3><p>Blowing harder when a note is sharp or thin, which often makes it worse. Relax, support the air, and listen to the drone. The tuner is a check, not a target to chase by force.</p></div>'
      + '<p class="ch-foot">Press Esc or click outside to close.</p>';
  }
  function wheelHelpHTML() {
    // v37: explain whichever circle is in view: the chromatic pattern circle while an exercise plays, else the circle of fifths
    const kw = $('keyWheel');
    if (kw && kw.classList.contains('kc-on')) {
      return '<h2 id="phTitle">The pattern circle</h2>'
        + '<p class="ch-lead">While you play, this circle shows the 12 notes in chromatic order, like a clock. It follows the notes as they sound.</p>'
        + '<h3>What you see</h3>'
        + '<ul class="tip-list">'
        + '<li>The <b>outer ring</b> has all 12 notes, a semitone apart.</li>'
        + '<li>The <b>shape</b> drawn inside joins the notes of the scale or pattern you are playing, in order. The letters <b>W</b> and <b>H</b> mark the steps between neighbouring notes: W is a whole tone (two semitones), H is a semitone. A major scale is W W H W W W H.</li>'
        + '<li>The <b>red dot</b> is the note sounding now.</li>'
        + '<li>The middle shows the key, the written note and the concert note it sounds.</li>'
        + '</ul>'
        + '<h3>Why it helps</h3>'
        + '<p>The shape shows the pattern of steps, not the key. Move to another key and the same shape simply turns round the circle, so a pattern you know in C looks the same in E♭. Watch the shape to see where the pattern goes up, turns round and comes back down.</p>'
        + '<p class="ch-foot">Press Esc or click outside to close.</p>';
    }
    return '<h2 id="phTitle">The circle of fifths</h2>'
      + '<p class="ch-lead">This wheel is the circle of fifths, as it is used here: it picks the key you practise and the order the playlist goes through the keys.</p>'
      + '<ul class="tip-list">'
      + '<li>Each <b>coloured segment</b> on the outside is a major key. Click one to practise in that key.</li>'
      + '<li>The <b>highlighted</b> segment is the key on the stave now.</li>'
      + '<li>The <b>inner ring</b> holds the relative minor of each major key (C major and A minor share a segment).</li>'
      + '<li>The <b>Order</b> buttons set how the playlist goes through the keys. <b>Fifths</b>: each step clockwise adds a sharp (C, G, D, A…). <b>Fourths</b>: each step clockwise adds a flat (C, F, B♭, E♭…). <b>Chromatic</b>: up a semitone at a time.</li>'
      + '</ul>'
      + '<p class="ch-foot">Press Esc or click outside to close.</p>';
  }
  function ionianHelpHTML() {
    return '<h2 id="phTitle">The major scale and Ionian</h2>'
      + '<p class="ch-lead">The major scale is also the first of seven modes, called Ionian. Start the same notes on the 2nd note and you get Dorian, and so on — try the Mode menu.</p>'
      + '<p class="ch-foot">Press Esc or click outside to close.</p>';
  }
  function openTips(which) {
    const dlg = $('progHelp'); if (!dlg) return;
    const body = dlg.querySelector('.ph-body');
    const html = which === 'scales' ? scalesHelpHTML()
      : which === 'longtones' ? ltHelpHTML()
      : which === 'wheel' ? wheelHelpHTML()
      : which === 'inv' ? invHelpHTML()
      : which === 'prog' ? progFormHTML()
      : which === 'ionian' ? ionianHelpHTML()
      : progHelpHTML();
    if (body) {
      body.innerHTML = html;
      // v38: the separate WHY? under the stave title is hidden, so its text stays one tap away from the circle's
      if (which === 'wheel') {
        const more = document.createElement('p'); more.className = 'ch-more';
        more.innerHTML = '<button type="button" class="chip" id="whyScalesLink">What is a scale for? \u2192</button>';
        const ih = $('ionianHint');
        if (ih && !ih.hidden) more.innerHTML += ' <button type="button" class="chip" id="whyIonianLink">Why is this also called Ionian? \u2192</button>';
        body.appendChild(more);
        more.querySelector('#whyScalesLink').addEventListener('click', () => openTips('scales'));
        const il = more.querySelector('#whyIonianLink'); if (il) il.addEventListener('click', () => openTips('ionian'));
      }
    }
    if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '');
    const card = dlg.querySelector('.ch-card'); if (card) card.scrollTop = 0;
  }

  function invHelpHTML() {
    const E = (x) => String(x).replace(/&/g, '&amp;').replace(/</g, '&lt;');
    const root = chordRootSp(state.chordRoot), q = state.chordQual;
    const sym = jazzSym(root, q);
    const n = coreCount(q), np = n === 3 ? 6 : 24;
    const kinds = n === 3 ? 'root, 1st and 2nd' : 'root, 1st, 2nd and 3rd';
    return '<h2 id="phTitle">Inversions and the inversion matrix</h2>'
      + '<p class="ch-lead">Two ways to know a chord so well you can start on any of its notes and still find the others \u2014 which is what improvising over changes asks of you.</p>'
      + '<h3>Inversions</h3>'
      + '<p>An inversion simply puts a different chord tone at the bottom. <b>Root position</b> starts on the root (the 1), <b>1st inversion</b> on the 3rd, <b>2nd</b> on the 5th, and <b>3rd</b> on the 7th (seventh chords only). Playing ' + E(sym) + ' through ' + kinds + ' inversion, going up each time, teaches you the shape of the chord from every note in it. You are no longer stuck starting on the root.</p>'
      + '<h3>The inversion matrix</h3>'
      + '<p>The matrix is every possible order of the same chord tones: <b>' + np + ' patterns</b> for this ' + E(QUAL[q].label.replace(/ \(.*\)$/, '').toLowerCase()) + ' (' + (n === 3 ? '3 \u00d7 2 \u00d7 1' : '4 \u00d7 3 \u00d7 2 \u00d7 1') + '). They are grouped by starting note, so you first play every pattern that begins on the root, then every pattern that begins on the 3rd, and so on. Each group is labelled with the degrees, for example <b>1 3 5 7</b> or <b>3 7 1 5</b>.</p>'
      + '<p>This is the skill improvising needs: the chord tones stay the same, but you have to jump to any of them from wherever you just were, not only run up 1\u20133\u20135\u20137.</p>'
      + '<h3>How the list works</h3>'
      + '<p>Each inversion is a row on the left, like a section in Transcribe: all four (or three) are on the stave at once. Click a row or a bar to select it, or press play on a row to loop it. Drag the handle or use the arrows to change the order, or <b>Play all</b> to hear the ticked rows in order, each the number of times set on that row. Tick <b>Repeat</b> to keep a pass going until you press Stop. <b>Up and back down</b> plays each inversion up and then down again.</p>'
      + '<h3>How to practise</h3>'
      + '<ul class="tip-list">'
      + '<li>Loop one inversion slowly with the metronome until you can start it cleanly, then <b>Play all</b> so you have to switch starting notes without a pause to think.</li>'
      + '<li>Interleave: a few times on the root, then the 1st inversion, then a different chord, then back. Short bursts with a brief rest beat grinding the same shape for half an hour.</li>'
      + '<li>Sing the 3rd and the 7th of the chord (the <b>guide tones</b> \u2014 they tell you whether it is major, minor or dominant), then play them. If you can sing them, you will hear them in a solo.</li>'
      + '<li>When the chord feels settled, take it into <b>Progressions</b> and start a line on a note that is not the root, so you connect chords by the nearest inversion instead of leaping home every time.</li>'
      + '</ul>'
      + '<div class="tip-mistake"><h3 style="margin-top:0">A common mistake</h3><p>Only ever starting on the root, then jumping back down at every chord change. The whole point of inversions is to start from wherever you already are.</p></div>'
      + '<p class="ch-foot">Press Esc or click outside to close.</p>';
  }
  function updateProgExplain() {
    const box = $('progExplain'); if (!box) return;
    const chordWin = state.mode === 'chords' && !state.drill;
    const on = state.mode === 'prog' || chordWin;
    box.hidden = !on;
    if (!on) return;
    if (chordWin) {
      const root = chordRootSp(state.chordRoot), q = state.chordQual;
      const sym = jazzSym(state.view === 'concert' ? toConcertSp(root) : root, q);
      let hear, now;
      if (state.chordPlay === 'matrix') {
        const n = coreCount(q), np = n === 3 ? 6 : 24;
        hear = 'The list on the left has every order of the ' + sym + ' tones, grouped by starting note \u2014 ' + np + ' patterns in all. Click a row to see it, or Play all.';
        now = titleMark ? ('Now: ' + titleMark.text + '.') : 'Rows are grouped by starting note, and labelled with the degree order, for example 1 3 5 7.';
      } else {
        hear = 'All inversions of ' + sym + ' are on the stave, each as an arpeggio' + (state.chordUpDown ? ', up and back down' : '') + '. Click a row or a bar to select one, or Play all.';
        now = titleMark ? ('Now: ' + titleMark.text + '.') : 'Root, then 1st, 2nd and 3rd inversion (triads stop at 2nd), in the list order.';
      }
      $('progHear').textContent = hear;
      $('progNow').textContent = now;
      return;
    }
    const bits = [];
    if (state.pianoOn) bits.push('Piano plays the chords');
    if (state.drumsOn) bits.push('drums keep time');
    if (state.progSax === 'none') bits.push('the sax sits out so you can play');
    else if (state.progSax === 'guide') bits.push('sax plays guide tones (the 3rd and 7th)');
    else bits.push('sax plays chord tones (1st, 3rd, 5th and 7th)');
    let hear = bits.join(' \u00b7 ') + '.';
    let now = 'Press Play to hear the progression.';
    let c = titleChord;
    if (!c) { const sc = buildScore(), b0 = sc.bars[state.progFrom || 0] || sc.bars[0]; c = b0 && b0.chords[0]; }
    const k = progKeySp();
    if (c && k) {
      const concert = state.view === 'concert';
      const st = k && !openKey(k) ? mod(concertKey(k).letter - k.letter + 3, 7) - 3 : -1;
      const sym = concert ? jazzSym(toConcertSp(c.root, st), c.q, c.bass && toConcertSp(c.bass, st)) : jazzSym(c.root, c.q, c.bass);
      const role = progRole(c, k);
      now = 'Now: ' + sym + ' \u2014 ' + role.rn + (role.fn ? ', ' + role.fn : '') + '.';
    }
    $('progHear').textContent = hear;
    $('progNow').textContent = now;
  }
  function progFormHTML() {
    const sc = buildScore(), k = sc.key || progKeySp(), concert = state.view === 'concert';
    const P = PROGS[state.prog] || { label: 'Progression' };
    const E = (x) => String(x).replace(/&/g, '&amp;').replace(/</g, '&lt;');
    const ck = k && concertKey(k);
    const st = k && !openKey(k) ? mod(concertKey(k).letter - k.letter + 3, 7) - 3 : -1;
    const symOf = (c) => {
      if (concert) return jazzSym(toConcertSp(c.root, st), c.q, c.bass && toConcertSp(c.bass, st));
      return jazzSym(c.root, c.q, c.bass);
    };
    const title = P.label + (k ? ' in ' + keyLabel(concert ? ck : k) : '');
    const lead = (k ? (concert ? 'Concert key ' + keyLabel(ck) + ' (written ' + keyLabel(k) + '). ' : 'Written key ' + keyLabel(k) + ' for tenor (sounds as concert ' + keyLabel(ck) + '). ') : '')
      + (PROG_FORM[state.prog] || PROG_FORM.custom);
    const rows = [];
    sc.bars.forEach((bar, i) => {
      bar.chords.forEach((c) => {
        const role = progRole(c, k || c.key);
        const root = concert ? toConcertSp(c.root, st) : c.root;
        const scale = CHORD_SCALE[c.q] ? spName(root) + ' ' + CHORD_SCALE[c.q] : '';
        const tones = (typeof chordTones === 'function' ? chordTones(c.root, c.q).slice(0, 4).map(spName).join(' ') : '');
        rows.push('<tr><td>Bar ' + (i + 1) + (c.at ? ' (&amp;' + (c.at + 1 === 3 ? '3' : String(c.at + 1)) + ')' : '') + '</td><td><b>' + E(symOf(c)) + '</b></td><td>' + E(role.rn) + '<br><span class="ph-fn">' + E(role.fn) + '</span></td><td>' + E(tones) + '</td><td>' + E(scale) + '</td></tr>');
      });
    });
    const scaleNote = 'The name under each bar is a scale that fits that chord \u2014 the notes that will sound at home over it. A dominant 7th (I7, IV7, V7) usually takes Mixolydian: the major scale with a flattened 7th, which matches the chord\u2019s own 7th. A minor 7th often takes Dorian, and a major 7th takes Ionian (the ordinary major scale).';
    return '<h2 id="phTitle">' + E(title) + '</h2>'
      + '<p class="ch-lead">' + E(lead) + '</p>'
      + '<h3>What you\u2019re hearing</h3>'
      + '<p>' + E((state.pianoOn ? 'The piano plays the chords. ' : '') + (state.drumsOn ? 'The drums keep time. ' : '') + saxHearWhy()) + '</p>'
      + '<h3>Guide tones and chord tones</h3>'
      + '<p><b>Nothing</b> \u2014 the sax sits out so you can play.</p>'
      + '<p><b>Guide tones</b> \u2014 the 3rd and 7th of each chord. Those two notes tell you the quality of the chord and often move by a step into the next one, which is why they are a smooth first path through the changes.</p>'
      + '<p><b>Chord tones</b> \u2014 the 1st, 3rd, 5th and 7th, the full shape of each chord, up and down.</p>'
      + '<h3>Chord by chord</h3>'
      + '<table class="ch-tab ph-tab"><tr><th>Bar</th><th>Chord</th><th>Numeral \u00b7 job</th><th>Notes (1 3 5 7)</th><th>Scale that fits</th></tr>' + rows.join('') + '</table>'
      + '<h3>The scale under each chord</h3>'
      + '<p>' + E(scaleNote) + '</p>'
      + chordScaleTableHTML()
      + guideToneHTML(k)
      + '<h3>How to practise</h3>'
      + '<ul class="tip-list">'
      + '<li>Start with <b>Guide tones</b> on the sax, slowly, with the metronome or drums. Hear how the 3rd and 7th move when the chord changes, then sit out (<b>Nothing</b>) and play those two notes yourself.</li>'
      + '<li>Loop one line of the tune from the list on the left (for a blues, bars 1\u20134, then 5\u20138, then the turnaround) before you run the whole form.</li>'
      + '<li>Land on a chord tone \u2014 especially a 3rd or 7th \u2014 when the chord changes, even if the rest of the bar is scale movement.</li>'
      + '<li>Short interleaved sessions: one key, then another a 4th up (adding flats on the wheel), then back. A brief break beats one long grind in a single key.</li>'
      + '</ul>'
      + '<div class="tip-mistake"><h3 style="margin-top:0">A common mistake</h3><p>Running one scale over the whole form and not changing anything when the chord changes, so the line never spells the harmony. The scale under the stave is a palette; the 3rd and 7th are what make the chord sound like itself.</p></div>'
      + '<p class="ch-foot">Press Esc or click outside to close.</p>';
  }
  // the pop-up text for the drill on the current page, or the progression Why? sheet
  function progHelpHTML() {
    if (state.mode === 'prog') return progFormHTML();
    const sc = buildScore(), pg = sc.pages[Math.min(state.drillPage || 0, sc.pages.length - 1)], k = pg.key, d = state.drill;
    const seen = new Set(), chords = [];
    sc.bars.slice(pg.a, pg.b).forEach((b) => b.chords.forEach((c) => { const id = c.deg + c.q; if (!seen.has(id)) { seen.add(id); chords.push(c); } }));
    const E = (x) => String(x).replace(/&/g, '&amp;').replace(/</g, '&lt;');
    const list = chords.map((c) => `<b>${E(chSym(c))}</b>`).join(' – ');
    const D = (deg, q) => degChord(k, deg, q || DIAT_Q[deg]), S = (c) => `<b>${E(chSym(c))}</b>`;
    const ck = concertKey(k), kl = keyLabel(k), rel = D(5, 'm7');
    let title, lead, paras = [];
    if (d === '36251') {
      const [c3, c6, c2, c5, c1] = [D(2, 'm7b5'), D(5, 'dom7'), D(1, 'm7'), D(4, 'dom7'), D(0, 'maj7')];
      const f6 = chordFn(c6, d), f3 = chordFn(c3, d);
      title = `3-6-2-5-1 in ${kl}`;
      lead = `The chords are ${list}: the 3, 6, 2, 5 and 1 chords of ${kl}, each one a 4th above the last (round the circle of 5ths), so every chord pulls into the next.`;
      paras = [
        `${S(c6)} is the V of ${spName(c2.root)}: a <i>secondary dominant</i>, borrowed to pull onto ${S(c2)}, the ii. Its 3rd, <mark>${E(natName(f6.tones[1], k))}</mark>, isn't in ${kl} and pulls up a semitone to ${E(spName(c2.root))}.`,
        `${S(c3)} borrows <mark>${E(natName(f3.tones[2], k))}</mark> from ${E(spName(c2.root))} minor, so ${S(c3)} → ${S(c6)} is a <i>minor ii–V</i> landing on ${S(c2)}.`,
        `${S(c5)} is the V of ${E(spName(c1.root))}, leading home to ${S(c1)}: the ii–V–I that ends it.`,
        `This drill follows the lesson: the 3 chord is made half-diminished and the 6 chord a dominant 7 on purpose — they act as a minor ii–V into the 2 chord. The same shapes come up in every key: iiiø7, VI7, ii7, V7, IΔ7.`,
        `Strictly in-key (iii m7 and vi m7) the chords would be ${[2, 5, 1, 4, 0].map((g) => S(D(g))).join(' ')}. The two altered chords give the line its extra pull.`,
      ];
    } else if (d === 'tune' || d === 'horn') {
      const [c2, c5, c1, c4, c7, c3, c6, c6d] = AUTUMN.map(([g, q]) => D(g, q));
      const f3 = chordFn(c3, d), f6d = chordFn(c6d, d);
      title = `Autumn Leaves changes in ${kl}`;
      lead = `The chords are ${list}. The tune swings between ${kl} and its <i>relative minor</i>, ${E(spName(c6.root))} minor (same key signature, built on the 6th note).`;
      paras = [
        `Bars 1–3: ${S(c2)} – ${S(c5)} – ${S(c1)} is a <i>ii–V–I</i> in ${kl}. ${S(c4)} (the IV) then steps across towards the minor key.`,
        `Bars 5–7: ${S(c7)} – ${S(c3)} – ${S(c6)} is a <i>minor ii–V–i</i> in ${E(spName(c6.root))} minor. ${S(c3)} is the V of ${E(spName(c6.root))}; its 3rd, <mark>${E(natName(f3.tones[1], k))}</mark>, isn't in ${kl}: it is the leading note of ${E(spName(c6.root))} minor.`,
        `Bar 8: ${S(c6d)} is the V of ${E(spName(c2.root))} (a secondary dominant; its 3rd <mark>${E(natName(f6d.tones[1], k))}</mark> pulls up to ${E(spName(c2.root))}), turning the music back to ${S(c2)} at the top.`,
        d === 'horn' ? 'Up and down the horn keeps a steady line of crotchets through these changes: at each new chord it moves to the nearest note of that chord in the same direction, and turns round at the top and bottom of the range.' : 'Play each chord as a 1-3-5-7 arpeggio and say its name in your head as it goes by.',
      ];
    } else {
      title = `The 7th chords of ${kl}`;
      lead = `Stack every other note of the ${kl} scale on each note and you get these 7 chords: ${list}. Every note comes from the key, so nothing is borrowed.`;
      paras = [`Major 7 on I and IV, minor 7 on ii, iii and vi, dominant 7 on V and half-diminished on vii. The same pattern turns up in every key.`, `See “? Numerals & symbols” for what the numerals and symbols mean.`];
    }
    const rows = chords.map((c) => { const f = chordFn(c, d); return `<tr><td>${E(chSym(c))}</td><td>${E(f.rn)}<br><span class="ph-fn">${E(f.fn)}</span></td><td>${f.tones.map((t) => (f.out.includes(t) ? `<mark title="${E(f.why[f.out.indexOf(t)])}">${E(spName(t))}</mark>` : E(spName(t)))).join(' ')}</td></tr>`; }).join('');
    return `<h2 id="phTitle">${E(title)}</h2><p class="ch-lead">${lead}</p>${paras.map((x) => `<p>${x}</p>`).join('')}`
      + `<h3>Chord by chord</h3><table class="ch-tab ph-tab"><tr><th>Chord</th><th>Numeral · job</th><th>Notes (1 3 5 7)</th></tr>${rows}</table>`
      + `<p class="ph-note"><mark>Highlighted</mark> notes are not in ${E(kl)}. Chords are in written pitch for tenor (${E(kl)} sounds as concert ${E(keyLabel(ck))}).</p><p class="ch-foot">Press Esc or click outside to close.</p>`;
  }
  const pcOfSp = (sp) => mod(LETTER_PC[sp.letter] + sp.acc, 12);
  // the four chord tones (1 3 5 7) on a root midi
  const arpTones = (c, rootMidi) => chordTones(c.root, c.q).slice(0, 4).map((t) => ({ letter: t.letter, acc: t.acc, midi: rootMidi + t.semis }));
  const fitRange = (ns) => {
    const top = topWritten();
    while (Math.max(...ns.map((n) => n.midi)) > top && Math.min(...ns.map((n) => n.midi)) - 12 >= LOW) ns.forEach((n) => { n.midi -= 12; });
    while (Math.min(...ns.map((n) => n.midi)) < LOW) ns.forEach((n) => { n.midi += 12; });
    return ns;
  };
  const nearestPc = (pc, near, dir = 0) => {   // midi of pc nearest `near` (dir>0: above it, dir<0: below it, 0: either)
    let best = null;
    for (let m = near - 12; m <= near + 12; m++) {
      if (mod(m, 12) !== pc || (dir > 0 && m <= near) || (dir < 0 && m >= near)) continue;
      if (best === null || Math.abs(m - near) < Math.abs(best - near)) best = m;
    }
    return best;
  };
  const midRoot = (c) => LOW + mod(pcOfSp(c.root) - LOW, 12);   // the root in the lowest octave (B♭3–A4)
  // one pass of a drill in key k: [{ chord, notes: [{ letter, acc, midi, beats }] }] (one bar each, 4/4)
  function drillPass(drill, k, carry) {
    const bars = [];
    const q = (ns) => ns.map((n) => ({ ...n, beats: 1 }));
    if (drill === 'diat') {
      const order = state.drillStart4 ? [3, 4, 5, 6, 0, 1, 2] : [0, 1, 2, 3, 4, 5, 6];
      // each root is the next scale note ABOVE the previous one (C4 D4 E4 …), never folded down; if the top
      // chord would run past the top of the range the whole key moves down an octave together
      let r = null;
      order.forEach((d) => {
        const c = degChord(k, d, DIAT_Q[d]);
        r = r === null ? midRoot(c) : nearestPc(pcOfSp(c.root), r, 1);
        bars.push({ chord: c, notes: q(arpTones(c, r)) });
      });
      const all = bars.flatMap((B) => B.notes.map((n) => n.midi));
      if (Math.max(...all) > topWritten() && Math.min(...all) - 12 >= LOW) bars.forEach((B) => B.notes.forEach((n) => { n.midi -= 12; }));
    } else if (drill === '36251') {
      const cs = [[2, 'm7b5'], [5, 'dom7'], [1, 'm7'], [4, 'dom7'], [0, 'maj7']].map(([d, qq]) => degChord(k, d, qq));
      let last = null;
      cs.forEach((c, i) => {
        let ns;
        if (!state.drillSmooth || i % 2 === 0) {
          // up 1 3 5 7 (smooth: from the root nearest the last note)
          const r = state.drillSmooth && last !== null ? nearestPc(pcOfSp(c.root), last) : midRoot(c);
          ns = fitRange(arpTones(c, r));
        } else {
          // down from the 3rd nearest the last note: 3 1 ♭7 5
          const t = arpTones(c, 0), m3 = nearestPc(pcOfSp(t[1]), last);
          const r = m3 - (t[1].midi - t[0].midi);
          ns = fitRange([t[1], t[0], t[3], t[2]].map((x, j) => ({ ...x, midi: r + (x.midi - t[0].midi) - (j >= 2 ? 12 : 0) })));
        }
        bars.push({ chord: c, notes: q(ns) }); last = ns[ns.length - 1].midi;
      });
      // the last chord up and back down: 5 3 1
      const fin = bars[bars.length - 1];
      bars.push({ chord: fin.chord, cont: true, notes: q([fin.notes[2], fin.notes[1], fin.notes[0]]) });
    } else if (drill === 'tune') {
      AUTUMN.forEach(([d, qq]) => { const c = degChord(k, d, qq); bars.push({ chord: c, notes: q(fitRange(arpTones(c, midRoot(c)))) }); });
    } else if (drill === 'horn') {
      // always one direction: next chord tone that way; at a chord change the nearest tone of the new chord that way;
      // turn round at the bottom / top of the written range
      const top = topWritten();
      let cur = carry.cur, dir = carry.dir;
      AUTUMN.forEach(([d, qq], bi) => {
        const c = degChord(k, d, qq), tones = chordTones(c.root, c.q).slice(0, 4);
        const pcs = tones.map(pcOfSp);
        const all = []; for (let m = LOW; m <= top; m++) if (pcs.includes(mod(m, 12))) all.push(m);
        const ns = [];
        for (let b = 0; b < 4; b++) {
          let m;
          if (cur === null) m = state.startRoot ? all.find((x) => mod(x, 12) === pcs[0]) : all[0];
          else {
            m = dir > 0 ? all.find((x) => x > cur) : [...all].reverse().find((x) => x < cur);
            if (m === undefined) { dir = -dir; m = dir > 0 ? all.find((x) => x > cur) : [...all].reverse().find((x) => x < cur); }
          }
          cur = m;
          const t = tones[pcs.indexOf(mod(m, 12))];
          ns.push({ letter: t.letter, acc: t.acc, midi: m, beats: 1 });
        }
        bars.push({ chord: c, notes: ns });
      });
      carry.cur = cur; carry.dir = dir;
    }
    return bars;
  }
  function buildDrillScore() {
    const drill = state.drill, start = drillKeySp(state.chordRoot);
    const step = state.drillThru === 'sharps' ? 7 : state.drillThru === 'flats' ? 5 : 0;
    const keys = step ? Array.from({ length: 12 }, (_, i) => drillKeySp(LETTER_PC[start.letter] + start.acc + i * step)) : [start];
    const passes = [];
    const carry = { cur: null, dir: 1 };
    keys.forEach((k) => { const n = drill === 'horn' && !step ? 4 : 1; for (let i = 0; i < n; i++) passes.push({ k, bars: drillPass(drill, k, carry) }); });
    const bars = [], events = [], pages = [];
    let id = 0, prevV = null;
    passes.forEach(({ k, bars: pb }) => {
      pages.push({ a: bars.length, b: bars.length + pb.length, key: step ? k : k });
      pb.forEach((B) => {
        const bi = bars.length, s0 = bi * 4;
        const bar = { start: s0, beats: 4, chords: B.cont ? [] : [{ at: 0, beats: 4, root: B.chord.root, q: B.chord.q, key: k, deg: B.chord.deg }], chord: { ...B.chord, at: 0, beats: 4 }, line: [] };
        bars.push(bar);
        // drill 1: the overview shows each chord as a stacked block (whole note); playback still arpeggiates
        if (drill === 'diat') { bar.block = B.notes.map((n) => ({ letter: n.letter, acc: n.acc, midi: n.midi })); bar.blockKey = 'blk' + bi; }
        if (drill === 'diat') {
          // drill 1 plays exactly what is written: the block chord (half note, on piano) then 1-3-5-7 as quavers
          events.push({ beat: s0, kind: 'piano', notes: B.notes.map((n) => n.midi + TRANSPOSE), dur: 1.9, vel: 0.6, bar: bi });
          bar.arp = B.notes.map((n, j) => ({ letter: n.letter, acc: n.acc, midi: n.midi, id: id + j }));
          B.notes.forEach((n, j) => { events.push({ beat: s0 + 2 + j * 0.5, kind: 'sax', midi: n.midi, dur: 0.46, vel: 0.8, id: id++, bar: bi }); });
          return;
        }
        if (state.drillPiano && !B.cont) {
          const pv = pianoVoicing(B.chord.root, B.chord.q, prevV); prevV = pv.notes;
          events.push({ beat: s0, kind: 'piano', notes: pv.notes, dur: 3.8, vel: 0.42, bar: bi });
          events.push({ beat: s0, kind: 'bass', midi: pv.bass, dur: 3.8, vel: 0.45, bar: bi });
        }
        let at = 0;
        B.notes.forEach((n) => {
          if (!bar.block) bar.line.push({ seqIndex: id, rep: 0, midi: n.midi, sp: { letter: n.letter, acc: n.acc }, vf: n.beats === 4 ? 'w' : 'q', beat: at, group: Math.floor(at), j: 0 });
          events.push({ beat: s0 + at, kind: 'sax', midi: n.midi, dur: n.beats * 0.92, vel: 0.8, id: id++, bar: bi });
          at += n.beats;
        });
        if (!bar.block) for (; at < 4; at++) bar.line.push({ rest: true, vf: 'q', beat: at, group: at, j: 0 });
      });
    });
    scoreCache = { bars, events: events.sort((a, b) => a.beat - b.beat), bpb: 4, len: bars.length * 4, key: pages[0].key, pages, drill };
    return scoreCache;
  }
  // the page of the drill shown on the stave (one key / one pass, at most 8 bars)
  const drillPageOf = (sc, barI) => Math.max(0, sc.pages.findIndex((p) => barI >= p.a && barI < p.b));
  // written note names of the drill, bar by bar (for the tests)
  const drillText = () => buildScore().bars.map((b) => (b.block ? b.block.map((n) => ({ midi: n.midi, sp: n })) : b.line).filter((e) => !e.rest).map((e) => spName(e.sp) + (Math.floor((e.midi - LETTER_PC[e.sp.letter] - e.sp.acc) / 12) - 1)).join(' ')).join(' | ');

  // ---------- the score (chords mode and progressions) ----------
  // bars: [{ start, beats, chords: [{ at, beats, root, q, bass? }], block?: tones, line: [display events] }]
  // events: [{ beat, kind: 'sax'|'piano'|'bass', midi | notes, dur, vel, id }]
  let scoreCache = null;
  function fillBarRests(bar, usedBeats, vfUnit, unitBeats) {
    let b = usedBeats;
    while (b < bar.beats - 1e-9) {
      const left = bar.beats - b;
      const dur = Math.min(unitBeats, left);
      const vf = dur >= 4 ? 'w' : dur >= 2 ? 'h' : dur >= 1 ? 'q' : '8';
      bar.line.push({ rest: true, vf, beat: b, group: Math.floor(b), j: 0 });
      b += (vf === 'w' ? 4 : vf === 'h' ? 2 : vf === 'q' ? 1 : 0.5);
    }
  }
  function inversionArp(v0, upDown) {
    const up = v0.map(spNote);
    if (!upDown) return up;
    return up.concat(up.slice(0, -1).reverse());
  }
  function buildInvScore() {
    const bars = [], events = [];
    let id = 0;
    const root = chordRootSp(state.chordRoot), q = state.chordQual;
    const nInv = coreCount(q);
    const rm = LOW + mod(state.chordRoot - LOW, 12);
    const upDown = !!state.chordUpDown;
    const chord0 = { at: 0, beats: 4, root, q };
    for (let inv = 0; inv < nInv; inv++) {
      const v0 = clampVoicing(voiceChord(root, q, inv, rm));
      const arp = inversionArp(v0, upDown);
      const use8 = arp.length > 4 || upDown;
      const unit = use8 ? 0.5 : 1, vf = use8 ? '8' : 'q', dur = use8 ? 0.48 : 0.9;
      const start = inv * 4;
      const bar = { start, beats: 4, chords: [{ ...chord0 }], line: [],
        marks: [{ at: 0, beats: 4, text: INV_NAMES[inv], tip: INV_NAMES[inv] + ' of ' + symbolOf(root, q) + ' · ' + v0.map((t) => spName(t)).join(' ') }],
        groups: [{ at: 0, beats: 4, gi: inv }] };
      bars.push(bar);
      events.push({ beat: start, kind: 'piano', notes: v0.map((t) => t.midi + TRANSPOSE), dur: 3.8, vel: 0.55, bar: inv });
      arp.forEach((tn, i) => {
        const beat = start + i * unit;
        bar.line.push({ seqIndex: id, rep: 0, midi: tn.midi, sp: { letter: tn.letter, acc: tn.acc }, vf, beat: beat - start, group: Math.floor(beat - start), j: i % 2 });
        events.push({ beat, kind: 'sax', midi: tn.midi, dur, vel: 0.8, id: id++, bar: inv });
      });
      fillBarRests(bar, arp.length * unit, vf, unit);
    }
    scoreCache = { bars, events, bpb: 4, len: bars.length * 4, key: null, windowed: true, lineTitle: 'inv', groupsPerBar: 1, nGroups: nInv };
    return scoreCache;
  }
  function buildMatrixScore() {
    const bars = [], events = [];
    let id = 0;
    const root = chordRootSp(state.chordRoot), q = state.chordQual;
    const tones = coreTones(root, q);
    const perms = matrixPerms(tones);
    const n = tones.length, gpb = 2, groupBeats = 2, unit = 0.5, vf = '8';
    const chord0 = { at: 0, beats: 4, root, q };
    let home = 70, lastStartDeg = null;
    perms.forEach((perm, gi) => {
      const barI = Math.floor(gi / gpb);
      while (bars.length <= barI) {
        const start = bars.length * 4;
        bars.push({ start, beats: 4, chords: [{ ...chord0, at: 0, beats: 4 }], line: [], marks: [], groups: [] });
      }
      const bar = bars[barI];
      const at = (gi % gpb) * groupBeats;
      const lab = degLabel(perm);
      bar.marks.push({ at, beats: groupBeats, text: lab, tip: lab + ' · ' + symbolOf(root, q) + ' tones in this order' });
      bar.groups.push({ at, beats: groupBeats, gi });
      if (lastStartDeg !== degOf(perm[0])) {
        lastStartDeg = degOf(perm[0]);
        home = placeNear(perm[0], 70);
        events.push({ beat: bar.start + at, kind: 'piano', notes: clampVoicing(voiceChord(root, q, 0, LOW + mod(state.chordRoot - LOW, 12))).map((t) => t.midi + TRANSPOSE), dur: 1.9, vel: 0.45, bar: barI });
      }
      let prev = home;
      perm.forEach((tn, i) => {
        const midi = placeNear(tn, i === 0 ? home : prev);
        prev = midi;
        const beat = bar.start + at + i * unit;
        bar.line.push({ seqIndex: id, rep: 0, midi, sp: { letter: tn.letter, acc: tn.acc }, vf, beat: beat - bar.start, group: Math.floor(beat - bar.start), j: i % 2 });
        events.push({ beat, kind: 'sax', midi, dur: 0.48, vel: 0.8, id: id++, bar: barI });
      });
    });
    bars.forEach((bar) => {
      const used = bar.line.length ? Math.max(...bar.line.map((n) => n.beat + (n.vf === 'q' ? 1 : 0.5))) : 0;
      fillBarRests(bar, used, '8', 0.5);
    });
    scoreCache = { bars, events: events.sort((a, b) => a.beat - b.beat), bpb: 4, len: bars.length * 4, key: null, windowed: true, lineTitle: 'patterns', groupsPerBar: gpb, nGroups: perms.length };
    return scoreCache;
  }
  const CHORD_COLS = ['#6FC9D2', '#E8B04B', '#E58A73', '#8FBF7A', '#B39DDB', '#F2C14E', '#7FB3D5', '#D98CB3'];
  let chordItems = [];
  let chordSel = 0;             // selected row in the left-panel list
  let chordPlayTarget = null;   // 'all' or a card index
  let chordRepsMap = {};
  let chordOnMap = {};
  let litCard = -1, litCardGroup = -1;
  let chordBoardSig = '';
  let progRows = [], progRowSel = 0, progPlayTarget = null, litProgRow = -1, progBoardSig = '';
  const progOrder = {}, progRepsMap = {}, progOnMap = {};
  const chordRepsOf = (id) => { const n = +chordRepsMap[id]; return n >= 1 && n <= 8 ? n : 1; };
  const chordOnOf = (id) => chordOnMap[id] !== false;
  function sliceChordScore(sc, fromBar, toBar, id, title, sub, tip, i) {
    const src = sc.bars.slice(fromBar, toBar);
    if (!src.length) return null;
    const t0 = src[0].start;
    const bars = src.map((b) => ({
      start: b.start - t0, beats: b.beats, chords: (b.chords || []).map((c) => ({ ...c })),
      line: (b.line || []).map((n) => ({ ...n })), marks: (b.marks || []).map((m) => ({ ...m })),
      groups: (b.groups || []).map((g) => ({ ...g })),
    }));
    const events = (sc.events || []).filter((e) => e.bar >= fromBar && e.bar < toBar)
      .map((e) => ({ ...e, beat: e.beat - t0, bar: e.bar - fromBar }));
    return { id, i, title, sub, tip, color: CHORD_COLS[i % CHORD_COLS.length], bars, events,
      len: bars.reduce((s, b) => s + b.beats, 0), reps: chordRepsOf(id), on: chordOnOf(id) };
  }
  function factN(n) { let x = 1; for (let i = 2; i <= n; i++) x *= i; return x; }
  function collectChordItems() {
    const root = chordRootSp(state.chordRoot), q = state.chordQual;
    if (state.chordPlay === 'matrix') {
      const sc = buildMatrixScore();
      const nCore = coreCount(q);
      const perStart = factN(Math.max(0, nCore - 1));
      const gpb = sc.groupsPerBar || 2;
      const barsPer = Math.max(1, perStart / gpb);
      const nCards = Math.max(1, Math.round((sc.nGroups || 0) / perStart));
      const items = [];
      for (let i = 0; i < nCards; i++) {
        const a = i * barsPer, b = Math.min(sc.bars.length, a + barsPer);
        const mk = sc.bars[a] && sc.bars[a].marks && sc.bars[a].marks[0];
        const deg = mk ? String(mk.text).trim().split(/\s+/)[0] : String(i + 1);
        const first = sc.bars[a] && (sc.bars[a].line || []).find((n) => !n.rest && n.sp);
        const sub = first && first.sp ? spName(first.sp) : (perStart + ' pattern' + (perStart === 1 ? '' : 's'));
        items.push(sliceChordScore(sc, a, b, 'mtx-' + i, 'Starting on ' + deg, sub, mk && mk.tip ? mk.tip : 'Starting on ' + deg, i));
      }
      return applyChordOrder(items.filter(Boolean), 'matrix');
    }
    const sc = buildInvScore();
    const rm = LOW + mod(state.chordRoot - LOW, 12);
    const invs = sc.bars.map((bar, i) => {
      const v0 = clampVoicing(voiceChord(root, q, i, rm));
      const mk = bar.marks && bar.marks[0];
      const sub = v0.map((t) => spName(t)).join(' ');
      return sliceChordScore(sc, i, i + 1, 'inv-' + i, INV_NAMES[i], sub, mk && mk.tip ? mk.tip : INV_NAMES[i], i);
    }).filter(Boolean);
    return applyChordOrder(invs, 'inversions');
  }
  const CHORD_ORDER_STORE = 'saxStudio.chordOrder';
  function loadChordOrders() {
    try { return JSON.parse(localStorage.getItem(CHORD_ORDER_STORE) || '{}') || {}; } catch (e) { return {}; }
  }
  function saveChordOrder(kind, ord) {
    const all = loadChordOrders();
    all[kind] = ord;
    try { localStorage.setItem(CHORD_ORDER_STORE, JSON.stringify(all)); } catch (e) {}
  }
  function applyChordOrder(items, kind) {
    const n = items.length;
    items.forEach((it, i) => { if (it.nat == null) it.nat = i; });
    let ord = (loadChordOrders()[kind] || []).map(Number).filter((i) => i >= 0 && i < n);
    items.forEach((it) => { if (ord.indexOf(it.nat) < 0) ord.push(it.nat); });
    return ord.map((nat, pos) => {
      const it = items.find((x) => x.nat === nat);
      if (!it) return null;
      it.i = pos;
      it.color = CHORD_COLS[pos % CHORD_COLS.length];
      (it.bars || []).forEach((b) => { b.cardI = pos; b.title = it.title; });
      (it.events || []).forEach((e) => { e.cardI = pos; });
      return it;
    }).filter(Boolean);
  }
  function moveChordRow(from, to) {
    chordItems = collectChordItems();
    const n = chordItems.length;
    if (from < 0 || to < 0 || from >= n || to >= n || from === to) return;
    const kind = state.chordPlay === 'matrix' ? 'matrix' : 'inversions';
    const ord = chordItems.map((it) => it.nat);
    const selNat = chordItems[chordSel] && chordItems[chordSel].nat;
    const [x] = ord.splice(from, 1);
    ord.splice(to, 0, x);
    saveChordOrder(kind, ord);
    chordBoardSig = '';
    chordItems = collectChordItems();
    if (selNat != null) {
      const ni = chordItems.findIndex((it) => it.nat === selNat);
      if (ni >= 0) chordSel = ni;
    }
    if (state.chordPlay !== 'matrix') state.chordInv = Math.min(chordSel, Math.max(0, chordItems.length - 1));
    renderChordBoard();
    drawChordMain();
  }
  function buildCardPlayScore() {
    if (!chordItems.length) chordItems = collectChordItems();
    const all = chordPlayTarget === 'all' || chordPlayTarget == null;
    const pick = all ? chordItems.filter((it) => it.on) : [chordItems[chordPlayTarget]].filter(Boolean);
    const bars = [], events = [];
    let t = 0, barN = 0;
    pick.forEach((it) => {
      const reps = all ? Math.max(1, it.reps || 1) : 1;
      for (let r = 0; r < reps; r++) {
        it.bars.forEach((b, bi) => {
          bars.push({
            start: t + b.start, beats: b.beats, chords: (b.chords || []).map((c) => ({ ...c })),
            line: (b.line || []).map((n) => ({ ...n })), marks: (b.marks || []).map((m) => ({ ...m })),
            groups: (b.groups || []).map((g) => ({ ...g })), cardI: it.i, cardBar: bi,
          });
        });
        (it.events || []).forEach((e) => {
          const ev = { ...e, beat: e.beat + t, bar: e.bar + barN, cardI: it.i };
          events.push(ev);
        });
        t += it.len;
        barN += it.bars.length;
      }
    });
    return { bars, events, bpb: 4, len: t, key: null, cardPlay: true };
  }
  function patternBoxOf(bar) {
    // When the option is on, each chord pattern box restates its accidentals. Off, or on
    // Scales / Progressions (no groups), the usual “lasts to the end of the bar” rule applies.
    if (!state.chordBoxAcc || !bar || !bar.groups || !bar.groups.length) return null;
    return (ev) => {
      const t = ev.beat;
      const g = bar.groups.find((x) => t >= x.at - 1e-9 && t < x.at + x.beats - 1e-9);
      return g ? g.gi : 'out';
    };
  }
  function drawCardScore(el, item) {
    if (!el || !item) return;
    el.innerHTML = '';
    const concert = state.view === 'concert';
    const W = Math.max(240, el.clientWidth || 0);
    const H = Math.max(96, el.clientHeight || 110);
    if (W < 80) return;
    const bars = item.bars, nB = bars.length, bpb = 4;
    const sigAccs = new Array(7).fill(0);
    const titleH = 0, chordBand = 22, winHead = 6, padBot = 10, winAbove = 5.75, winBelow = 3.2;
    const remain = Math.max(44, H - titleH - chordBand - winHead - padBot);
    const staffSpace = remain / (winAbove + 4 + winBelow);
    const y = titleH + chordBand + winHead;
    const chordY = titleH + chordBand - Math.max(5, 0.2 * chordBand);
    const renderer = new VF.Renderer(el, VF.Renderer.Backends.SVG);
    renderer.resize(W, H);
    const ctx = renderer.getContext();
    const svgLabels = [], localBoxes = [];
    const probe = new VF.Stave(0, 0, 200).addClef('treble');
    const extra = probe.getNoteStartX() + 5;
    const unit = (W - 20 - extra) / Math.max(1, nB);
    let x = 8;
    bars.forEach((bar, k) => {
      const w = unit + (k === 0 ? extra : 0);
      const st = new VF.Stave(x, y, w, { space_above_staff_ln: winAbove, space_below_staff_ln: winBelow, spacing_between_lines_px: staffSpace });
      if (k === 0) st.addClef('treble');
      if (k === nB - 1) st.setEndBarType(VF.Barline.type.END);
      st.setContext(ctx).draw();
      const top = titleH + 1, bottom = H - 2;
      localBoxes[k] = { x: x + (k === 0 ? extra - 8 : 0), y: top, w: w - (k === 0 ? extra - 8 : 0), h: bottom - top };
      const fw = st.getNoteEndX() - st.getNoteStartX() - 10;
      const v = buildVoiceNotes(bar.line, () => 'treble', sigAccs, concert, null, {}, patternBoxOf(bar));
      const tick = v.tickables;
      v.refs.forEach((r) => staveNoteEls.push({ el: null, lazy: r.note, seqIndex: r.seqIndex, rep: r.rep, midi: r.midi, line: 0, cardI: item.i }));
      const voice = new VF.Voice({ num_beats: bpb, beat_value: 4 }).setMode(VF.Voice.Mode.SOFT).addTickables(tick);
      const f = new VF.Formatter(); f.joinVoices([voice]); f.format([voice], fw);
      voice.draw(ctx, st);
      (v.beams || []).forEach((b) => b.setContext(ctx).draw());
      (v.tuplets || []).forEach((t2) => t2.setContext(ctx).draw());
      const nx = st.getNoteStartX(), span = st.getNoteEndX() - nx;
      (bar.marks || []).forEach((m) => {
        const slotX = nx + (m.at / bar.beats) * span + 6;
        const deg = /\d/.test(m.text);
        svgLabels.push({ x: slotX, y: chordY, t: m.text, cls: 'inv-mark' + (deg ? ' inv-deg' : ''), style: 'font-size:13px', tip: m.tip || m.text });
      });
      x += w;
    });
    const svg = el.querySelector('svg'); if (!svg) return;
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    svg.setAttribute('width', W); svg.setAttribute('height', H);
    svg.style.width = '100%'; svg.style.height = '100%';
    const ns = 'http://www.w3.org/2000/svg';
    svgLabels.forEach((L) => {
      const t = document.createElementNS(ns, 'text');
      t.setAttribute('x', L.x); t.setAttribute('y', L.y); t.setAttribute('class', L.cls); if (L.style) t.setAttribute('style', L.style); t.textContent = L.t;
      const ti = document.createElementNS(ns, 'title'); ti.textContent = L.tip; t.appendChild(ti);
      svg.appendChild(t);
    });
    localBoxes.forEach((b, i) => {
      const r = document.createElementNS(ns, 'rect');
      Object.entries({ x: b.x, y: b.y, width: b.w, height: b.h, rx: 5, class: 'bar-box', 'data-bar': i }).forEach(([k2, v]) => r.setAttribute(k2, v));
      svg.insertBefore(r, svg.firstChild);
    });
    bars.forEach((bar, bi) => {
      const bb = localBoxes[bi]; if (!bb || !bar.groups) return;
      bar.groups.forEach((g) => {
        const gx = bb.x + (g.at / bar.beats) * bb.w + 1, gw = (g.beats / bar.beats) * bb.w - 2;
        const r = document.createElementNS(ns, 'rect');
        Object.entries({ x: gx, y: bb.y, width: Math.max(2, gw), height: bb.h, rx: 5, class: 'group-box', 'data-bar': bi, 'data-group': g.gi }).forEach(([k2, v]) => r.setAttribute(k2, v));
        svg.insertBefore(r, svg.firstChild);
      });
    });
    staveNoteEls.forEach((n) => { if (n.lazy && !n.el) n.el = n.lazy.getSVGElement && n.lazy.getSVGElement(); });
    if (litCard === item.i) {
      el.querySelectorAll('.group-box').forEach((r) => r.classList.toggle('on', +r.dataset.group === litCardGroup));
    }
  }
  function markChordPlaying(cardI, gi) {
    litCard = cardI;
    if (gi !== undefined) litCardGroup = gi;
    if (cardI >= 0 && cardI !== chordSel) {
      chordSel = cardI;
      if (state.chordPlay !== 'matrix') state.chordInv = cardI;
      if (state.mode === 'chords' && !state.drill && state.chordPlay === 'matrix') drawChordMain();
    }
    const list = $('chordList');
    if (list) {
      [...list.children].forEach((li) => {
        const i = +li.dataset.i;
        li.classList.toggle('sel', i === chordSel);
        li.classList.toggle('now', cardI >= 0 && i === cardI);
        li.classList.toggle('off', chordItems[i] && !chordItems[i].on);
      });
      const row = list.querySelector('.sec-item.now') || list.querySelector('.sec-item.sel');
      if (row) row.scrollIntoView({ block: 'nearest' });
    }
    setPlayAllLabel();
  }
  function setPlayAllLabel() {
    const b = $('chordPlayAll');
    if (b) {
      const on = isPlaying() && (chordPlayTarget === 'all' || chordPlayTarget == null);
      b.dataset.state = on ? 'stop' : 'play';
      b.textContent = on ? '■ Stop' : '▶ Play all';
    }
    document.querySelectorAll('#chordList [data-a="play"]').forEach((btn) => {
      const li = btn.closest('.sec-item, .ch-k'); if (!li) return;
      const on = isPlaying() && chordPlayTarget === +li.dataset.i;
      btn.dataset.state = on ? 'stop' : 'play';
      btn.textContent = on ? '■' : '▶';
    });
  }
  function repsSelectHTML(sel) {
    let h = '';
    for (let n = 1; n <= 8; n++) h += '<option value="' + n + '"' + (n === sel ? ' selected' : '') + '>×' + n + '</option>';
    return h;
  }
  function renderChordBoard(stavesOnly) {
    const list = $('chordList'), card = $('chordInvCard'), title = $('chordBoardTitle');
    if (!list || state.mode !== 'chords' || state.drill) {
      if (card) card.hidden = true;
      return;
    }
    if (card) card.hidden = false;
    chordItems = collectChordItems();
    if (chordSel >= chordItems.length) chordSel = Math.max(0, chordItems.length - 1);
    if (state.chordPlay !== 'matrix') state.chordInv = Math.min(chordSel, Math.max(0, chordItems.length - 1));
    const sig = [state.chordPlay, state.chordRoot, state.chordQual, state.chordUpDown ? 1 : 0, state.altissimo ? 1 : 0, state.view, chordItems.map((it) => it.id).join(',')].join('|');
    const isMtx = state.chordPlay === 'matrix';
    if (title) title.textContent = isMtx ? 'Inversion matrix' : 'Inversions';
    list.setAttribute('aria-label', isMtx ? 'Inversion matrix: drag or use the arrows to change the order; click a starting note to see its patterns on the stave' : 'Inversions: drag or use the arrows to change the order; click a row to select it on the stave');
    const greps = $('chordGroupReps');
    if (greps && chordItems.length) {
      const same = chordItems.every((it) => it.reps === chordItems[0].reps);
      if (same) greps.value = String(chordItems[0].reps);
    }
    if (!stavesOnly && sig !== chordBoardSig) {
      chordBoardSig = sig;
      list.innerHTML = chordItems.map((it, i) =>
        '<li class="sec-item' + (it.on ? '' : ' off') + (i === chordSel ? ' sel' : '') + (isPlaying() && (chordPlayTarget === i || litCard === i) ? ' now' : '') + '" data-i="' + i + '" data-id="' + it.id + '" data-nat="' + it.nat + '" style="--c:' + it.color + '" draggable="false">'
        + '<div class="r1">'
        + '<span class="grip" title="Drag to change the order" aria-label="Drag to reorder">⋮⋮</span>'
        + '<span class="sn" style="--c:' + it.color + '">' + (i + 1) + ':</span>'
        + '<input type="checkbox" class="on" ' + (it.on ? 'checked ' : '') + 'data-a="on" title="Tick to include this row when you press Play all" aria-label="Include in Play all">'
        + '<span class="nm" title="' + (it.tip || it.title).replace(/"/g, '&quot;') + '">' + it.title + '</span>'
        + '<button type="button" class="ib" data-a="play" data-state="play" title="Loop this row until you press Stop (Space also stops).">▶</button>'
        + '<select class="reps" data-a="reps" title="How many times this row plays when you press Play all." aria-label="Repeats for ' + it.title + '">' + repsSelectHTML(it.reps) + '</select>'
        + '</div>'
        + '<div class="r2">' + (it.sub ? '<span class="ch-spell">' + it.sub + '</span>' : '')
        + '<button type="button" class="ib" data-act="up" title="Move up the list"' + (i === 0 ? ' disabled' : '') + '>↑</button>'
        + '<button type="button" class="ib" data-act="down" title="Move down the list"' + (i === chordItems.length - 1 ? ' disabled' : '') + '>↓</button>'
        + '</div></li>'
      ).join('');
    } else {
      list.querySelectorAll('.sec-item').forEach((li) => {
        const it = chordItems[+li.dataset.i]; if (!it) return;
        li.classList.toggle('off', !it.on);
        li.classList.toggle('sel', +li.dataset.i === chordSel);
        const cb = li.querySelector('input[type=checkbox]'); if (cb) cb.checked = it.on;
        const sel = li.querySelector('select.reps'); if (sel) sel.value = String(it.reps);
      });
    }
    setPlayAllLabel();
    updateProgExplain();
  }
  function drawChordMain() {
    const el = $('stave'); if (!el) return;
    el.innerHTML = '';
    staveNoteEls = []; lineBoxes = [];
    lastWidth = el.clientWidth; lastHeight = el.clientHeight;
    if (state.mode === 'chords' && !state.drill) drawScore(el);
    markStave();
    if (litCard === chordSel && litBar >= 0) markBar(litBar, litCardGroup);
    else if (state.mode === 'chords' && !state.drill) markBar(-1);
    updateStaveTitle();
    updateProgExplain();
  }
  function selectChordRow(i) {
    if (i == null || i < 0 || i >= chordItems.length) return;
    const changed = chordSel !== i;
    chordSel = i;
    if (state.chordPlay !== 'matrix') {
      state.chordInv = i;
      const seg = $('invSeg');
      if (seg) seg.querySelectorAll('button').forEach((b) => b.classList.toggle('on', +b.dataset.v === i));
    }
    const list = $('chordList');
    if (list) list.querySelectorAll('.sec-item').forEach((li) => li.classList.toggle('sel', +li.dataset.i === i));
    if (changed) {
      if (state.chordPlay === 'matrix') drawChordMain();
      else {
        const svg = $('stave') && $('stave').querySelector('svg');
        if (svg) svg.querySelectorAll('.bar-box').forEach((r) => {
          const card = r.dataset.card != null && r.dataset.card !== '' ? +r.dataset.card : +r.dataset.bar;
          r.classList.toggle('sel', !isPlaying() && card === i);
        });
        updateStaveTitle();
        updateProgExplain();
      }
    }
  }
  function playChordCard(i) {
    if (state.mode !== 'chords' || state.drill) return;
    if (isPlaying() && chordPlayTarget === i) return stopPlayback();
    if (isPlaying()) stopPlayback();
    selectChordRow(i);
    chordPlayTarget = i;
    return startPlayback();
  }
  function playChordAll() {
    if (state.mode !== 'chords' || state.drill) return togglePlayback();
    if (isPlaying() && (chordPlayTarget === 'all' || chordPlayTarget == null)) return stopPlayback();
    if (isPlaying()) stopPlayback();
    chordPlayTarget = 'all';
    return startPlayback();
  }
  function bindChordBoard() {
    const list = $('chordList');
    if (list && !list.dataset.bound) {
      list.dataset.bound = '1';
      list.addEventListener('click', (e) => {
        const li = e.target.closest && e.target.closest('.sec-item, .ch-k'); if (!li) return;
        const i = +li.dataset.i;
        const actBtn = e.target.closest && e.target.closest('[data-act]');
        if (actBtn) {
          e.preventDefault(); e.stopPropagation();
          const act = actBtn.getAttribute('data-act');
          if (act === 'up') moveChordRow(i, i - 1);
          else if (act === 'down') moveChordRow(i, i + 1);
          return;
        }
        const play = e.target.closest && e.target.closest('[data-a="play"]');
        if (play) { e.preventDefault(); playChordCard(i); return; }
        if (e.target.closest('input, select, button')) return;
        selectChordRow(i);
      });
      let dragFrom = null;
      list.addEventListener('mousedown', (e) => {
        const li = e.target.closest && e.target.closest('.sec-item');
        if (li && e.target.closest('.grip')) li.draggable = true;
      });
      list.addEventListener('dragstart', (e) => {
        const li = e.target.closest && e.target.closest('.sec-item'); if (!li) return;
        dragFrom = +li.dataset.i;
        li.classList.add('dragging');
        try { e.dataTransfer.setData('text/plain', String(dragFrom)); e.dataTransfer.effectAllowed = 'move'; } catch (err) {}
      });
      list.addEventListener('dragend', () => {
        list.querySelectorAll('.dragging, .over-top, .over-bot').forEach((x) => x.classList.remove('dragging', 'over-top', 'over-bot'));
        list.querySelectorAll('.sec-item').forEach((x) => { x.draggable = false; });
        dragFrom = null;
      });
      list.addEventListener('dragover', (e) => {
        const li = e.target.closest && e.target.closest('.sec-item'); if (!li || dragFrom == null) return;
        e.preventDefault();
        list.querySelectorAll('.over-top, .over-bot').forEach((x) => x.classList.remove('over-top', 'over-bot'));
        const r = li.getBoundingClientRect();
        li.classList.add(e.clientY < r.top + r.height / 2 ? 'over-top' : 'over-bot');
      });
      list.addEventListener('drop', (e) => {
        const li = e.target.closest && e.target.closest('.sec-item'); if (!li || dragFrom == null) return;
        e.preventDefault();
        const r = li.getBoundingClientRect();
        let to = +li.dataset.i;
        if (e.clientY >= r.top + r.height / 2) to += 1;
        if (dragFrom < to) to -= 1;
        const from = dragFrom;
        list.querySelectorAll('.dragging, .over-top, .over-bot').forEach((x) => x.classList.remove('dragging', 'over-top', 'over-bot'));
        dragFrom = null;
        moveChordRow(from, to);
      });
      list.addEventListener('change', (e) => {
        const li = e.target.closest && e.target.closest('.sec-item, .ch-k'); if (!li) return;
        const it = chordItems[+li.dataset.i]; if (!it) return;
        if (e.target.matches('select.reps')) {
          const n = Math.max(1, Math.min(8, +e.target.value || 1));
          it.reps = n; chordRepsMap[it.id] = n;
        } else if (e.target.matches('input[type=checkbox]')) {
          it.on = e.target.checked; chordOnMap[it.id] = it.on;
          li.classList.toggle('off', !it.on);
        }
      });
    }
    const greps = $('chordGroupReps');
    if (greps && !greps.dataset.bound) {
      greps.dataset.bound = '1';
      greps.addEventListener('change', (e) => {
        const n = Math.max(1, Math.min(8, +e.target.value || 1));
        chordItems.forEach((it) => { it.reps = n; chordRepsMap[it.id] = n; });
        renderChordBoard(true);
      });
    }
    const all = $('chordPlayAll');
    if (all && !all.dataset.bound) {
      all.dataset.bound = '1';
      all.addEventListener('click', () => playChordAll());
    }
    const stave = $('stave');
    if (stave && !stave.dataset.chordClick) {
      stave.dataset.chordClick = '1';
      stave.addEventListener('click', (e) => {
        if (!(state.mode === 'chords' && !state.drill && state.chordPlay !== 'matrix')) return;
        const hit = e.target.closest && e.target.closest('.bar-box, .inv-bar-h, [data-card]');
        if (!hit || !stave.contains(hit)) return;
        const i = hit.getAttribute('data-card') != null ? +hit.getAttribute('data-card') : +hit.getAttribute('data-bar');
        if (i >= 0) selectChordRow(i);
      });
    }
  }
  bindChordBoard();

  // ---------- Progressions playlist: rows = lines of the tune (4 bars each; single bars when the tune is 4 bars or fewer) ----------
  // Same pattern as Transcribe sections / Inversions: drag handle, number, tick, name, repeats, play, up/down.
  // The stave keeps showing the whole tune; the selected row's bars are tinted (stopped) or the sounding bar is (playing).
  const progUnit = (n) => (n <= 4 ? 1 : 4);
  function progGeom() {
    const sc = scoreCache;
    if (state.mode !== 'prog' || !sc || !sc.bars || sc.pages || sc.windowed || sc.cardPlay || sc.progPlay) return null;
    const n = sc.bars.length, u = progUnit(n), nat = Math.ceil(n / u);
    let ord = progOrder[state.prog + '|' + n];
    if (!ord || ord.length !== nat) ord = [...Array(nat).keys()];
    return { n, u, nat, ord, ranges: ord.map((ln, i) => ({ i, ln, a: ln * u, b: Math.min(n, ln * u + u) - 1 })) };
  }
  const progRowOfBar = (bar) => { const g = progGeom(); return g ? g.ranges.findIndex((r) => bar >= r.a && bar <= r.b) : -1; };
  const progRowBars = (i) => { const g = progGeom(); return g && g.ranges[i] ? g.ranges[i] : null; };
  const progStartBar = () => { const r = progRowBars(progRowSel); return r ? r.a : (state.progFrom || 0); };
  const progRowHas = (bar) => { const r = progRowBars(progRowSel); return !!r && bar >= r.a && bar <= r.b; };
  function collectProgRows() {
    buildScore();
    const g = progGeom(); if (!g) return [];
    const sc = scoreCache, concert = state.view === 'concert';
    const dk = progKeySp(), steps = dk && !openKey(dk) ? mod(concertKey(dk).letter - dk.letter + 3, 7) - 3 : -1;
    const sym = (c) => jazzSym(concert ? toConcertSp(c.root, steps) : c.root, c.q, c.bass && (concert ? toConcertSp(c.bass, steps) : c.bass));
    return g.ranges.map((r) => {
      const bars = sc.bars.slice(r.a, r.b + 1);
      const title = r.a === r.b ? String(r.a + 1) : (r.a + 1) + '\u2013' + (r.b + 1);
      const full = r.a === r.b ? 'Bar ' + (r.a + 1) : 'Bars ' + (r.a + 1) + '\u2013' + (r.b + 1);
      const sub = bars.map((b) => b.chords.map(sym).join(' ')).filter(Boolean).join(' | ');
      const id = state.prog + '|' + r.ln;
      return { id, i: r.i, ln: r.ln, a: r.a, b: r.b, title, sub, color: CHORD_COLS[r.i % CHORD_COLS.length],
        reps: progRepsOf(id), on: progOnOf(id), tip: full + (sub ? ': ' + sub : '') };
    });
  }
  const progRepsOf = (id) => { const n = +progRepsMap[id]; return n >= 1 && n <= 8 ? n : 1; };
  const progOnOf = (id) => progOnMap[id] !== false;
  function renderProgBoard() {
    const list = $('progList'), card = $('progListCard');
    if (!list) return;
    if (state.mode !== 'prog') { if (card) card.hidden = true; return; }
    if (card) card.hidden = false;
    progRows = collectProgRows();
    if (progRowSel >= progRows.length) progRowSel = 0;
    const title = $('progBoardTitle'); if (title) title.textContent = progRows.length && progRows[0].a === progRows[0].b ? 'Bars of the tune' : 'Lines of the tune';
    list.setAttribute('aria-label', 'Lines of the tune: drag or use the arrows to change the order; click a row to see it on the stave');
    const greps = $('progGroupReps');
    if (greps && progRows.length && progRows.every((r) => r.reps === progRows[0].reps)) greps.value = String(progRows[0].reps);
    const sig = progRows.map((r) => r.id + r.sub).join('~') + '|' + state.view;
    if (sig !== progBoardSig) {
      progBoardSig = sig;
      list.innerHTML = progRows.length ? progRows.map((it, i) =>
        '<li class="sec-item' + (it.on ? '' : ' off') + (i === progRowSel ? ' sel' : '') + (isPlaying() && litProgRow === i ? ' now' : '') + '" data-i="' + i + '" data-id="' + it.id + '" style="--c:' + it.color + '" draggable="false">'
        + '<div class="r1">'
        + '<span class="grip" title="Drag to change the order" aria-label="Drag to reorder">\u22EE\u22EE</span>'
        + '<span class="sn" style="--c:' + it.color + '">' + (i + 1) + ':</span>'
        + '<input type="checkbox" class="on" ' + (it.on ? 'checked ' : '') + 'data-a="on" title="Tick to include this row when you press Play all" aria-label="Include in Play all">'
        + '<span class="nm" title="' + it.tip.replace(/"/g, '&quot;') + '">' + it.title + '</span>'
        + '<button type="button" class="ib" data-a="play" data-state="play" title="Play just this row (it repeats until you press Stop if Loop is ticked).">\u25B6</button>'
        + '<select class="reps" data-a="reps" title="How many times this row plays when you press Play all." aria-label="Repeats for ' + it.title + '">' + repsSelectHTML(it.reps) + '</select>'
        + '</div>'
        + '<div class="r2">' + (it.sub ? '<span class="ch-spell">' + it.sub + '</span>' : '')
        + '<button type="button" class="ib" data-act="up" title="Move up the list"' + (i === 0 ? ' disabled' : '') + '>\u2191</button>'
        + '<button type="button" class="ib" data-act="down" title="Move down the list"' + (i === progRows.length - 1 ? ' disabled' : '') + '>\u2193</button>'
        + '</div></li>'
      ).join('') : '<li class="sec-empty" style="padding:.4rem;color:var(--mist);font-size:.82em">Type a progression and press Use to see its lines here.</li>';
    } else {
      list.querySelectorAll('.sec-item').forEach((li) => {
        const it = progRows[+li.dataset.i]; if (!it) return;
        li.classList.toggle('off', !it.on); li.classList.toggle('sel', +li.dataset.i === progRowSel);
        const cb = li.querySelector('input[type=checkbox]'); if (cb) cb.checked = it.on;
        const sel = li.querySelector('select.reps'); if (sel) sel.value = String(it.reps);
      });
    }
    setProgPlayLabels();
  }
  function tintProgSel() {
    const svg = $('stave') && $('stave').querySelector('svg'); if (!svg || state.mode !== 'prog') return;
    svg.querySelectorAll('.bar-box').forEach((r) => r.classList.toggle('sel', !isPlaying() && progRowHas(+r.dataset.bar)));
  }
  function selectProgRow(i, quiet) {
    if (i == null || i < 0 || i >= progRows.length) return;
    progRowSel = i;
    const list = $('progList');
    if (list) list.querySelectorAll('.sec-item').forEach((li) => li.classList.toggle('sel', +li.dataset.i === i));
    tintProgSel();
    if (!quiet && !isPlaying()) revealProgBar(progRows[i].a);
  }
  function markProgPlaying(rowI) {
    litProgRow = rowI;
    if (rowI >= 0) progRowSel = rowI;
    const list = $('progList');
    if (list) {
      [...list.children].forEach((li) => {
        const i = +li.dataset.i;
        li.classList.toggle('sel', i === progRowSel);
        li.classList.toggle('now', rowI >= 0 && i === rowI);
      });
      const row = list.querySelector('.sec-item.now') || list.querySelector('.sec-item.sel');
      if (row) row.scrollIntoView({ block: 'nearest' });
    }
    if (rowI < 0) tintProgSel();
    setProgPlayLabels();
  }
  function setProgPlayLabels() {
    const b = $('progPlayAll');
    if (b) {
      const on = isPlaying() && state.mode === 'prog' && (progPlayTarget === 'all' || progPlayTarget == null);
      b.dataset.state = on ? 'stop' : 'play';
      b.textContent = on ? '\u25A0 Stop' : '\u25B6 Play all';
    }
    document.querySelectorAll('#progList [data-a="play"]').forEach((btn) => {
      const li = btn.closest('.sec-item'); if (!li) return;
      const on = isPlaying() && state.mode === 'prog' && progPlayTarget === +li.dataset.i;
      btn.dataset.state = on ? 'stop' : 'play';
      btn.textContent = on ? '\u25A0' : '\u25B6';
    });
  }
  function moveProgRow(from, to) {
    const g = progGeom(); if (!g) return;
    if (from < 0 || to < 0 || from >= g.nat || to >= g.nat || from === to) return;
    const ord = g.ord.slice(), selLn = ord[progRowSel];
    const [x] = ord.splice(from, 1); ord.splice(to, 0, x);
    progOrder[state.prog + '|' + g.n] = ord;
    progRowSel = ord.indexOf(selLn);
    progBoardSig = '';
    renderProgBoard();
    tintProgSel();
  }
  // the plan: which bars to play, in order (the Bars from/to menus still limit every row)
  function progPlayPlan() {
    const rows = collectProgRows(), all = progPlayTarget === 'all' || progPlayTarget == null;
    const pick = all ? rows.filter((r) => r.on) : [rows[progPlayTarget]].filter(Boolean);
    const n = scoreCache.bars.length, f = Math.min(state.progFrom || 0, n - 1), t = Math.min(state.progTo ?? n - 1, n - 1);
    const lo = Math.min(f, t), hi = Math.max(f, t), segs = [];
    pick.forEach((r) => {
      const a = Math.max(r.a, lo), b = Math.min(r.b, hi); if (a > b) return;
      const reps = all ? r.reps : 1;
      for (let k = 0; k < reps; k++) segs.push({ a, b });
    });
    return { segs, lo, hi };
  }
  function buildProgPlayScore() {
    const full = buildScore(), { segs, lo, hi } = progPlayPlan();
    // everything in order, once: the ordinary score (so playback is exactly what it was before the list existed)
    if (segs.length && segs[0].a === lo && segs[segs.length - 1].b === hi && segs.every((s, k) => k === 0 || s.a === segs[k - 1].b + 1)) return full;
    const bars = [], events = [];
    let t = 0, barN = 0;
    segs.forEach((sg) => {
      const t0 = full.bars[sg.a].start;
      for (let k = sg.a; k <= sg.b; k++) {
        const b = full.bars[k];
        bars.push({ ...b, chords: b.chords.map((c) => ({ ...c })), start: t + b.start - t0, srcBar: k });
      }
      full.events.filter((e) => e.bar >= sg.a && e.bar <= sg.b).forEach((e) => events.push({ ...e, beat: e.beat - t0 + t, bar: e.bar - sg.a + barN }));
      const len = full.bars.slice(sg.a, sg.b + 1).reduce((s, b) => s + b.beats, 0);
      t += len; barN += sg.b - sg.a + 1;
    });
    return { bars, events: events.sort((x, y) => x.beat - y.beat), bpb: full.bpb, len: t, key: full.key, progPlay: true };
  }
  function playProgRow(i) {
    if (state.mode !== 'prog') return;
    if (isPlaying() && progPlayTarget === i) return stopPlayback();
    if (isPlaying()) stopPlayback();
    selectProgRow(i, true);
    progPlayTarget = i;
    return startPlayback();
  }
  function playProgAll() {
    if (state.mode !== 'prog') return togglePlayback();
    if (isPlaying() && (progPlayTarget === 'all' || progPlayTarget == null)) return stopPlayback();
    if (isPlaying()) stopPlayback();
    progPlayTarget = 'all';
    return startPlayback();
  }
  // shared by the Progressions and Long tones lists
  function wireRowList(o) {
    const list = o.list; if (!list || list.dataset.bound) return;
    list.dataset.bound = '1';
    list.addEventListener('click', (e) => {
      const li = e.target.closest && e.target.closest('.sec-item'); if (!li) return;
      const i = +li.dataset.i;
      const actBtn = e.target.closest && e.target.closest('[data-act]');
      if (actBtn) {
        e.preventDefault(); e.stopPropagation();
        o.move(i, actBtn.getAttribute('data-act') === 'up' ? i - 1 : i + 1);
        return;
      }
      if (e.target.closest && e.target.closest('[data-a="play"]')) { e.preventDefault(); o.play(i); return; }
      if (e.target.closest('input, select, button')) return;
      o.select(i);
    });
    let dragFrom = null;
    const clear = () => list.querySelectorAll('.dragging, .over-top, .over-bot').forEach((x) => x.classList.remove('dragging', 'over-top', 'over-bot'));
    list.addEventListener('mousedown', (e) => {
      const li = e.target.closest && e.target.closest('.sec-item');
      if (li && e.target.closest('.grip')) li.draggable = true;
    });
    list.addEventListener('dragstart', (e) => {
      const li = e.target.closest && e.target.closest('.sec-item'); if (!li) return;
      dragFrom = +li.dataset.i; li.classList.add('dragging');
      try { e.dataTransfer.setData('text/plain', String(dragFrom)); e.dataTransfer.effectAllowed = 'move'; } catch (err) { /* */ }
    });
    list.addEventListener('dragend', () => { clear(); list.querySelectorAll('.sec-item').forEach((x) => { x.draggable = false; }); dragFrom = null; });
    list.addEventListener('dragover', (e) => {
      const li = e.target.closest && e.target.closest('.sec-item'); if (!li || dragFrom == null) return;
      e.preventDefault();
      list.querySelectorAll('.over-top, .over-bot').forEach((x) => x.classList.remove('over-top', 'over-bot'));
      const r = li.getBoundingClientRect();
      li.classList.add(e.clientY < r.top + r.height / 2 ? 'over-top' : 'over-bot');
    });
    list.addEventListener('drop', (e) => {
      const li = e.target.closest && e.target.closest('.sec-item'); if (!li || dragFrom == null) return;
      e.preventDefault();
      const r = li.getBoundingClientRect();
      let to = +li.dataset.i; if (e.clientY >= r.top + r.height / 2) to += 1;
      if (dragFrom < to) to -= 1;
      const from = dragFrom; clear(); dragFrom = null;
      o.move(from, to);
    });
    list.addEventListener('change', (e) => {
      const li = e.target.closest && e.target.closest('.sec-item'); if (!li) return;
      const i = +li.dataset.i;
      if (e.target.matches('select.reps')) o.reps(i, Math.max(1, Math.min(8, +e.target.value || 1)));
      else if (e.target.matches('input[type=checkbox]')) { o.tick(i, e.target.checked); li.classList.toggle('off', !e.target.checked); }
    });
  }
  function bindProgBoard() {
    wireRowList({
      list: $('progList'),
      select: (i) => selectProgRow(i), play: playProgRow, move: moveProgRow,
      reps: (i, n) => { const it = progRows[i]; if (it) { it.reps = n; progRepsMap[it.id] = n; } },
      tick: (i, on) => { const it = progRows[i]; if (it) { it.on = on; progOnMap[it.id] = on; } },
    });
    const greps = $('progGroupReps');
    if (greps && !greps.dataset.bound) {
      greps.dataset.bound = '1';
      greps.addEventListener('change', (e) => {
        const n = Math.max(1, Math.min(8, +e.target.value || 1));
        progRows.forEach((it) => { it.reps = n; progRepsMap[it.id] = n; });
        progBoardSig = ''; renderProgBoard();
      });
    }
    const all = $('progPlayAll');
    if (all && !all.dataset.bound) { all.dataset.bound = '1'; all.addEventListener('click', () => playProgAll()); }
    const stave = $('stave');
    if (stave && !stave.dataset.progClick) {
      stave.dataset.progClick = '1';
      stave.addEventListener('click', (e) => {
        if (state.mode !== 'prog') return;
        const hit = e.target.closest && e.target.closest('.bar-box'); if (!hit) return;
        const i = progRowOfBar(+hit.getAttribute('data-bar'));
        if (i >= 0) selectProgRow(i, true);
      });
    }
  }
  bindProgBoard();

  function concatChordItems(items, extra) {
    const bars = [], events = [];
    let t = 0, barN = 0, id = 0;
    items.forEach((it) => {
      it.bars.forEach((b, bi) => {
        bars.push({
          start: t + b.start, beats: b.beats, chords: (b.chords || []).map((c) => ({ ...c })),
          line: (b.line || []).map((n) => ({ ...n })), marks: (b.marks || []).map((m) => ({ ...m })),
          groups: (b.groups || []).map((g) => ({ ...g })), cardI: it.i, cardBar: bi, title: it.title,
        });
      });
      (it.events || []).forEach((e) => {
        const ev = { ...e, beat: e.beat + t, bar: e.bar + barN, cardI: it.i };
        if (ev.kind === 'sax') ev.id = id++;
        events.push(ev);
      });
      t += it.len;
      barN += it.bars.length;
    });
    return Object.assign({ bars, events, bpb: 4, len: t, key: null, windowed: true }, extra || {});
  }
  function selectedChordScore() {
    if (!chordItems.length) chordItems = collectChordItems();
    if (chordSel >= chordItems.length) chordSel = Math.max(0, chordItems.length - 1);
    const isMtx = state.chordPlay === 'matrix';
    if (isMtx) {
      const it = chordItems[chordSel];
      if (!it) return { bars: [], events: [], bpb: 4, len: 0, key: null };
      const nGroups = (it.bars[0] && it.bars[0].groups && it.bars[0].groups.length)
        ? it.bars.reduce((n, b) => n + (b.groups ? b.groups.length : 0), 0)
        : it.bars.length * 2;
      scoreCache = concatChordItems([it], {
        lineTitle: 'patterns',
        groupsPerBar: 2,
        nGroups,
        perLine: Math.min(2, Math.max(1, it.bars.length)),
        selI: it.i,
      });
      return scoreCache;
    }
    scoreCache = concatChordItems(chordItems, {
      lineTitle: 'inv',
      barTitles: true,
      noInnerMarks: true,
      groupsPerBar: 1,
      nGroups: chordItems.length,
      perLine: 2,
      selI: chordSel,
    });
    return scoreCache;
  }

  function buildScore() {
    const bars = [], events = [];
    let id = 0;
    if (state.mode === 'chords' && state.drill) return buildDrillScore();
    if (state.mode === 'chords' && !state.drill) return selectedChordScore();
    if (state.mode === 'chords') {
      const root = chordRootSp(state.chordRoot), q = state.chordQual;
      const inv = Math.min(state.chordInv, coreCount(q) - 1);
      // written voicing: the root always sits in the same octave (B♭3–A4) and each inversion moves the lowest
      // notes up, so the starting note climbs root → 3rd → 5th → 7th (C4, E4, G4, B4) instead of dropping back
      // (before, root position was pushed up to C5 while the 1st inversion started on E4: a jump down)
      // (every voicing then fits the written range: the highest, a 13th chord's 3rd inversion on A, tops out at F♯6)
      const rm = LOW + mod(state.chordRoot - LOW, 12);
      const v0 = voiceChord(root, q, inv, rm);
      const bassT = inv ? v0[0] : null;
      const chord = { at: 0, beats: 4, root, q, bass: bassT && { letter: bassT.letter, acc: bassT.acc } };
      bars.push({ start: 0, beats: 4, chords: [chord], block: v0, line: [] });
      events.push({ beat: 0, kind: 'piano', notes: v0.map((t) => t.midi + TRANSPOSE), dur: 3.8, vel: 0.7, bar: 0 });
      if (state.chordArp) {
        // the inversion on sax: up through the chord to the octave and back down (quavers)
        let arp = v0.map(spNote); arp.push({ ...arp[0], midi: arp[0].midi + 12 });
        // too high for the top octave note: leave it out rather than dropping the whole arpeggio an octave
        if (arp[arp.length - 1].midi > topWritten()) arp.pop();
        arp = arp.concat(arp.slice(1, -1).reverse());
        const nb = Math.ceil(arp.length / 8);
        for (let b = 0; b < nb; b++) bars.push({ start: 4 + b * 4, beats: 4, chords: [], line: [] });
        arp.forEach((t, i) => {
          const beat = 4 + i * 0.5, bar = bars[1 + Math.floor(i / 8)];
          bar.line.push({ seqIndex: id, rep: 0, midi: t.midi, sp: { letter: t.letter, acc: t.acc }, vf: '8', beat: beat - bar.start, group: Math.floor(beat - bar.start), j: i % 2 });
          events.push({ beat, kind: 'sax', midi: t.midi, dur: 0.48, vel: 0.8, id: id++, bar: bars.indexOf(bar) });
        });
        const last = bars[bars.length - 1], used = arp.length - (bars.length - 2) * 8;
        for (let i = used; i < 8; i++) last.line.push({ rest: true, vf: '8', beat: i * 0.5, group: Math.floor(i * 0.5), j: i % 2 });
      }
      scoreCache = { bars, events, bpb: 4, len: bars.length * 4, key: null };
      return scoreCache;
    }
    // progressions
    const bpb = progBpb(), chords = progChords();
    const swung = lineSwung();
    let t = 0, prevV = null, prevSax = 70, t4 = 0;
    // in 3/4 each 4/4 bar becomes one 3/4 bar: a half-bar chord change on beat 3 stays on beat 3 (2 + 1 beats)
    const map34 = (x) => Math.floor(x / 4 + 1e-9) * 3 + Math.min(2, x - Math.floor(x / 4 + 1e-9) * 4);
    chords.forEach((c) => {
      const beats = bpb === 3 ? map34(t4 + c.b) - map34(t4) : c.b;
      t4 += c.b;
      if (beats <= 0) return;
      const barIdx = Math.floor(t / bpb + 1e-9);
      while (bars.length <= barIdx) bars.push({ start: bars.length * bpb, beats: bpb, chords: [], line: [] });
      const bar = bars[barIdx];
      bar.chords.push({ at: t - bar.start, beats, root: c.root, q: c.q, key: c.key, deg: c.deg });
      // piano
      const pv = pianoVoicing(c.root, c.q, prevV); prevV = pv.notes;
      const hits = COMP[compStyle()](bpb).map(([p, d]) => [swingPos(p, swung), d]);
      if (state.pianoOn) {
        events.push({ beat: t, kind: 'bass', midi: pv.bass, dur: beats * 0.95, vel: 0.55, bar: barIdx });
        hits.forEach(([p, d]) => {
          // hits of this bar that fall inside this chord (relative to the bar start)
          const rel = bar.start + p;
          if (rel >= t - 1e-9 && rel < t + beats - 1e-9) events.push({ beat: rel, kind: 'piano', notes: pv.notes, dur: Math.min(d, t + beats - rel) * 0.95, vel: 0.5, bar: barIdx });
        });
        // a chord that starts mid-bar and isn't hit by the comping pattern still gets struck
        if (!hits.some(([p]) => Math.abs(bar.start + p - t) < 1e-6) && !events.some((e) => e.kind === 'piano' && e.beat >= t - 1e-9 && e.beat < t + beats - 1e-9)) events.push({ beat: t, kind: 'piano', notes: pv.notes, dur: beats * 0.9, vel: 0.5, bar: barIdx });
      }
      // sax line (written pitch)
      const tones = chordTones(c.root, c.q);
      const wr = (st, near) => {   // the chord tone st nearest `near` within the comfortable written range
        const tn = tones.find((x) => x.semis === st) || tones[1];
        const pc = mod(LETTER_PC[tn.letter] + tn.acc, 12);
        let best = null;
        for (let m = 62; m <= 84; m++) if (mod(m, 12) === pc && (best === null || Math.abs(m - near) < Math.abs(best - near))) best = m;
        return { letter: tn.letter, acc: tn.acc, midi: best };
      };
      const third = tones[1].semis, seventh = (tones.find((x) => [9, 10, 11].includes(x.semis)) || tones[2]).semis;
      const addSax = (sp, at, dur, vf) => {
        const beat = t + at;
        const b = bars[Math.floor(beat / bpb + 1e-9)];
        b.line.push({ seqIndex: id, rep: 0, midi: sp.midi, sp: { letter: sp.letter, acc: sp.acc }, vf, beat: beat - b.start, group: Math.floor(beat - b.start), j: 0 });
        events.push({ beat, kind: 'sax', midi: sp.midi, dur: dur * 0.95, vel: 0.8, id: id++, bar: bars.indexOf(b) });
      };
      if (state.progSax === 'guide') {
        // guide tones: 3rd and 7th, each moving to the nearest guide tone of the next chord
        const a = [wr(third, prevSax), wr(seventh, prevSax)].sort((x, y) => Math.abs(x.midi - prevSax) - Math.abs(y.midi - prevSax))[0];
        const vfOf = (d) => (d === 4 ? 'w' : d === 3 ? 'hd' : d === 2 ? 'h' : 'q');
        const thirdPc = mod(LETTER_PC[tones[1].letter] + tones[1].acc, 12);
        if (beats >= 4) {
          addSax(a, 0, 2, 'h');
          const other = wr(mod(a.midi, 12) === thirdPc ? seventh : third, a.midi);
          addSax(other, 2, beats - 2, vfOf(beats - 2)); prevSax = other.midi;
        }
        else { addSax(a, 0, beats, vfOf(beats)); prevSax = a.midi; }
      } else if (state.progSax === 'tones') {
        // chord tones in quavers: 1-3-5-7 up (or down from the top when high), restarting near the last note
        const ct = tones.slice(0, 4).map((x) => x.semis);
        for (let k = 0; k < beats * 2; k++) {
          const seg = k % 4, up = prevSax < 76;
          const st = up ? ct[seg % ct.length] : ct[(ct.length - 1 - (seg % ct.length))];
          const sp = wr(st, k === 0 ? prevSax : prevSax + (up ? 3 : -3));
          addSax(sp, swingPos(k / 2, swung), 0.5, '8'); prevSax = sp.midi;
        }
      }
      t += beats;
    });
    const total = Math.max(1, bars.length);
    while (bars.length < total) bars.push({ start: bars.length * bpb, beats: bpb, chords: [], line: [] });
    // rests / slashes fill each bar's display line
    bars.forEach((b) => {
      if (state.progSax === 'none') { b.slashes = true; return; }
      if (!b.line.length) b.line.push({ rest: true, vf: bpb === 3 ? 'hd' : 'w', beat: 0, group: 0, j: 0 });
    });
    scoreCache = { bars, events: events.sort((a, b) => a.beat - b.beat), bpb, len: bars.length * bpb, key: progKeySp() };
    return scoreCache;
  }
  const scoreLoopRange = (sc) => {
    if (state.mode !== 'prog' || sc.progPlay) return [0, sc.len];
    const a = Math.min(state.progFrom, sc.bars.length - 1), b = Math.min(state.progTo ?? sc.bars.length - 1, sc.bars.length - 1);
    return [sc.bars[Math.min(a, b)].start, sc.bars[Math.max(a, b)].start + sc.bars[Math.max(a, b)].beats];
  };

  // ---------- drawing the score: per-bar staves, chord symbols, suggested scales, bar highlight ----------
  let barBoxes = [];
  function drawScore(el) {
    const sc = buildScore();
    const concert = state.view === 'concert';
    const pg = sc.pages ? sc.pages[Math.min(state.drillPage || 0, sc.pages.length - 1)] : { a: 0, b: sc.bars.length, key: sc.key };
    const key = pg.key ? (concert ? concertKey(pg.key) : pg.key) : null;
    const sigAccs = key ? keySigAccs(key) : new Array(7).fill(0);
    const cssW = Math.max(320, el.clientWidth);
    const isProg = state.mode === 'prog' && !sc.pages;
    const isWin = isProg || !!(sc && sc.windowed);
    // drill 1 (block chord + four quavers per bar, 7 bars on one line): lay it out at least ~95 px a bar, then scale the picture to fit
    const W = sc.drill === 'diat' && !concert ? Math.max(cssW, 7 * 95 + 110) : cssW;
    const nB = pg.b - pg.a;
    const perLine = isWin ? (sc.perLine || 4) : sc.pages ? (W < 420 ? 2 : sc.drill === 'diat' ? nB : nB <= 6 ? 3 : 4) : state.mode === 'chords' ? Math.min(3, sc.bars.length) : (W < 700 ? 2 : 4);
    const lines = Math.ceil(nB / Math.max(1, perLine));
    const cssH = Math.max(80, el.clientHeight || 0);
    const want = isWin ? Math.min(2, Math.max(1, lines)) : 0;
    let titleH = isWin ? 18 : 0, chordBand = isWin ? 22 : 0, scaleBand = isProg && state.showScales ? 16 : (isWin ? 6 : 0), padBot = isWin ? 7 : 0;
    let sysH, staffSpace = 9, progScale = 1;
    let winHead = 0, winAbove = 0.35, winBelow = 0.5;
    if (isWin) {
      // exactly `want` lines fill the stave (2, or 1 if the form is a single line); never a partial third
      sysH = Math.max(80, cssH / want);
      progScale = sysH / 125;
      titleH = 18 * progScale; padBot = 7 * progScale;
      if (sc.windowed) {
        // reserved label band (like the progression chord-symbol row), then a gap, then
        // enough space above the staff for ledger-line notes and beams so they never reach the labels or title
        chordBand = Math.max(24, 24 * progScale);
        scaleBand = 6 * progScale;
        winHead = Math.max(6, 7 * progScale);
        winAbove = 5.1; winBelow = 1.8;
        const remain = Math.max(40, sysH - titleH - chordBand - winHead - padBot);
        staffSpace = remain / (winAbove + 4 + winBelow);
      } else {
        chordBand = 22 * progScale;
        scaleBand = (state.showScales ? 16 : 6) * progScale;
        staffSpace = Math.max(7, 9 * progScale);
      }
    } else sysH = concert ? 260 : sc.drill === 'diat' ? 122 : 180;
    const renderer = new VF.Renderer(el, VF.Renderer.Backends.SVG);
    renderer.resize(W, isWin ? lines * sysH : lines * sysH + (sc.drill === 'diat' ? 6 : 20));
    const ctx = renderer.getContext();
    barBoxes = [];
    const svgLabels = [];
    let textTop = Infinity, drawBot = -Infinity;   // highest chord text drawn (to grow the drawing upwards if it would be cut off)
    const ts = `${sc.bpb}/4`;
    progLineMeta = { tops: [], h: lines * sysH, w: W, perLine, nLines: lines, pgA: pg.a, sysH, want, scale: progScale };
    for (let li = 0; li < lines; li++) {
      if (isWin) progLineMeta.tops[li] = li * sysH;
      const y = isWin ? li * sysH + titleH + chordBand + winHead : 40 + li * sysH;
      // labels sit in the reserved band, clearly above the stave (not on the stems)
      const chordY = sc.windowed
        ? (li * sysH + titleH + chordBand - Math.max(5, 0.2 * chordBand))
        : (isWin ? li * sysH + titleH + chordBand - 5 : 0);
      const scaleY = isWin ? li * sysH + sysH - padBot : 0;
      const idx = sc.bars.slice(pg.a + li * perLine, Math.min(pg.b, pg.a + (li + 1) * perLine)).map((_, i) => pg.a + li * perLine + i);
      // the first bar of a line also carries the clef / key / time signature
      const probe = new VF.Stave(0, 0, 200).addClef('treble'); if (key) probe.addKeySignature(vfKeySpec(key)); if (li === 0) probe.addTimeSignature(ts);
      const extra = probe.getNoteStartX() - 0 + 5;
      const unit = (W - 30 - extra - (concert ? 25 : 0)) / perLine;
      let x = 10 + (concert ? 25 : 0);
      idx.forEach((bi, k) => {
        const bar = sc.bars[bi], w = unit + (k === 0 ? extra : 0);
        const lastBar = bi === pg.b - 1;
        const mk = (yy, clef) => {
          const st = new VF.Stave(x, yy, w, isWin ? { space_above_staff_ln: winAbove, space_below_staff_ln: winBelow, spacing_between_lines_px: staffSpace } : undefined);
          if (k === 0) { st.addClef(clef); if (key) st.addKeySignature(vfKeySpec(key)); if (li === 0) st.addTimeSignature(ts); }
          if (lastBar) st.setEndBarType(VF.Barline.type.END);
          return st.setContext(ctx);
        };
        const staves = concert ? [mk(y, 'treble'), mk(y + 105, 'bass')] : [mk(y, 'treble')];
        staves.forEach((s) => s.draw());
        if (concert && k === 0) { connect(ctx, staves[0], staves[1]); }
        if (concert && lastBar) new VF.StaveConnector(staves[0], staves[1]).setType('boldDoubleRight').setContext(ctx).draw();
        else if (concert) new VF.StaveConnector(staves[0], staves[1]).setType('singleRight').setContext(ctx).draw();
        const top = staves[0].getYForLine(0) - 42, bottom = staves[staves.length - 1].getYForLine(4) + 30;
        barBoxes[bi] = { x: x + (k === 0 ? extra - 8 : 0), y: top, w: w - (k === 0 ? extra - 8 : 0), h: bottom - top };
        const fw = staves[0].getNoteEndX() - staves[0].getNoteStartX() - 10;
        const voices = [], allBeams = [], allTuplets = [];
        const clefOf = (w2) => (w2 + TRANSPOSE >= 60 ? 'treble' : 'bass');
        const bpbDur = sc.bpb === 3 ? 'hd' : 'w';
        staves.forEach((st, si) => {
          const clef = concert ? (si === 0 ? 'treble' : 'bass') : 'treble';
          let tick = [];
          if (bar.block) {
            const notes = bar.block.filter((n) => !concert || clefOf(n.midi) === clef);
            if (notes.length) {
              const sps = notes.map((n) => (concert ? transposeSp(spNote(n), -1, TRANSPOSE) : spNote(n)));
              const sn = new VF.StaveNote({ clef, keys: sps.map((s2) => `${LETTERS[s2.letter].toLowerCase()}/${spellOct(s2)}`), duration: bar.arp ? 'h' : bpbDur });
              sps.forEach((s2, i) => { if (s2.acc !== sigAccs[s2.letter]) sn.addModifier(new VF.Accidental(ACC_VF[s2.acc]), i); });
              tick = [sn];
              if (bar.arp) {
                // then the chord tones one at a time (same pitches as the block, so the block's accidentals carry)
                const q8 = bar.arp.map((n) => {
                  if (concert && clefOf(n.midi) !== clef) return new VF.GhostNote({ duration: '8' });
                  const s2 = concert ? transposeSp(spNote(n), -1, TRANSPOSE) : spNote(n);
                  const en = new VF.StaveNote({ clef, keys: [`${LETTERS[s2.letter].toLowerCase()}/${spellOct(s2)}`], duration: '8' });
                  staveNoteEls.push({ el: null, lazy: en, seqIndex: n.id, rep: 0, midi: n.midi, line: li });
                  return en;
                });
                const real = q8.filter((n) => !(n instanceof VF.GhostNote));
                if (real.length > 1) allBeams.push(new VF.Beam(real));
                tick = tick.concat(q8);
              }
              if (si === 0 || !concert) staveNoteEls.push({ el: null, block: sn, blockNotes: bar.block.map((n) => Tone.Frequency(n.midi + TRANSPOSE, 'midi').toNote()), seqIndex: bar.blockKey || 'block', rep: 0, midi: notes[0].midi, line: li });
            } else tick = bar.arp ? [new VF.StaveNote({ clef, keys: [clef === 'bass' ? 'd/3' : 'b/4'], duration: 'hr' })].concat(bar.arp.map((n) => {
              if (clefOf(n.midi) !== clef) return new VF.GhostNote({ duration: '8' });
              const s2 = transposeSp(spNote(n), -1, TRANSPOSE);
              const en = new VF.StaveNote({ clef, keys: [`${LETTERS[s2.letter].toLowerCase()}/${spellOct(s2)}`], duration: '8' });
              staveNoteEls.push({ el: null, lazy: en, seqIndex: n.id, rep: 0, midi: n.midi, line: li });
              return en;
            })) : [new VF.StaveNote({ clef, keys: [clef === 'bass' ? 'd/3' : 'b/4'], duration: bpbDur + 'r' })];
          } else if (bar.slashes) {
            tick = Array.from({ length: sc.bpb }, () => new VF.StaveNote({ clef, keys: [clef === 'bass' ? 'd/3' : 'b/4'], duration: 'q', type: 's' }));
            if (concert && si === 1) tick = [new VF.StaveNote({ clef, keys: ['d/3'], duration: bpbDur + 'r' })];
          } else {
            const v = buildVoiceNotes(bar.line, concert ? clefOf : () => 'treble', sigAccs, concert, concert ? clef : null, {}, patternBoxOf(bar));
            tick = v.tickables; allBeams.push(...v.beams); allTuplets.push(...v.tuplets);
            // (the notes aren't drawn yet here, so their SVG elements are picked up after drawing, like the block chords:
            // before, collect() stored no element and chord-drill notes never lit up as they played)
            v.refs.forEach((r) => staveNoteEls.push({ el: null, lazy: r.note, seqIndex: r.seqIndex, rep: r.rep, midi: r.midi, line: li }));
            if (concert && !v.refs.length && tick.every((n) => n instanceof VF.GhostNote)) tick = [new VF.StaveNote({ clef, keys: [clef === 'bass' ? 'd/3' : 'b/4'], duration: bpbDur + 'r' })];
          }
          voices.push(new VF.Voice({ num_beats: sc.bpb, beat_value: 4 }).setMode(VF.Voice.Mode.SOFT).addTickables(tick));
        });
        const f = new VF.Formatter(); voices.forEach((v) => f.joinVoices([v])); f.format(voices, fw);
        voices.forEach((v, i) => v.draw(ctx, staves[i]));
        // the highest thing drawn in this bar (note heads, ledger lines, flats/sharps): chord text goes above it
        let noteTop = Infinity, noteBot = -Infinity;
        voices.forEach((vv) => vv.getTickables().forEach((t) => {
          if (!t.getYs || (t.isRest && t.isRest()) || t instanceof VF.GhostNote) return;
          try { const ys = t.getYs(); if (ys.length) { noteTop = Math.min(noteTop, Math.min(...ys) - 16); noteBot = Math.max(noteBot, Math.max(...ys) + 8); } } catch (e) { /* no position */ }   // head centre − (half a head + a flat's stem)
          try { const bb = t.getBoundingBox(); if (bb) { noteTop = Math.min(noteTop, bb.getY() - 4); noteBot = Math.max(noteBot, bb.getY() + bb.getH() + 2); } } catch (e) { /* no box */ }
        }));
        drawBot = Math.max(drawBot, noteBot, barBoxes[bi].y + barBoxes[bi].h);
        let labTop = Infinity;   // top of the chord text / numerals of this bar
        const symY = Math.min(staves[0].getYForLine(0) - 24, noteTop - 13);   // baseline of the chord symbol
        allBeams.forEach((b) => b.setContext(ctx).draw()); allTuplets.forEach((t2) => t2.setContext(ctx).draw());
        // chord symbols above, suggested scale below
        const nx = staves[0].getNoteStartX(), span = staves[0].getNoteEndX() - nx;
        bar.chords.forEach((c) => {
          const root = concert ? toConcertSp(c.root, concertSteps) : c.root, bass = c.bass && (concert ? toConcertSp(c.bass, concertSteps) : c.bass);
          const cx = nx + (c.at / bar.beats) * span;
          if (sc.drill === 'diat') {
            const y0 = staves[0].getYForLine(0);
            const nm = `${spName(c.root)}${QUAL[c.q].sym}`, cs = jazzSym(toConcertSp(c.root, concertSteps), c.q);
            const sy = Math.min(y0 - 22, symY + 4); textTop = Math.min(textTop, sy - 48); labTop = Math.min(labTop, sy - 44);
            svgLabels.push({ x: cx, y: sy - 26, t: DIAT_RN[c.deg], cls: 'dr-rn', tip: `${DIAT_RN[c.deg]} = the ${ORD[c.deg]} chord of the key (built on the ${ORD[c.deg]} note of the scale), a ${QWORD[c.q]}: ${toneNames(c)}` });
            svgLabels.push({ x: cx, y: sy, t: drillSym(root, c.q), cls: 'dr-sym', tip: `${drillSym(c.root, c.q)} = ${nm} (${QWORD[c.q]}): ${toneNames(c)} · sounds as concert ${cs}` + (c.q === 'maj7' ? ' · Δ means major 7' : c.q === 'm7b5' ? ' · ø means half-diminished' : '') });
            return;
          }
          if (sc.drill) { svgLabels.push({ x: cx, y: symY, t: symbolOf(root, c.q, bass), cls: 'dr-fsym', tip: chordTip(c, sc.drill) + (concert ? '' : ` · concert ${symbolOf(toConcertSp(c.root, concertSteps), c.q)}`) }); textTop = Math.min(textTop, symY - 28); labTop = Math.min(labTop, symY - 24); }
          else if (isWin && bar.marks && bar.marks.length) { /* labels from bar.marks below */ }
          else if (isProg) {
            const slotX = nx + (c.at / bar.beats) * span + 5;
            const ps = progScale || 1;
            svgLabels.push({ x: slotX, y: chordY, t: symbolOf(root, c.q, bass), cls: 'prog-chsym', style: 'font-size:' + Math.round(20 * ps) + 'px', tip: symbolOf(root, c.q, bass) + (concert ? '' : ' · concert ' + symbolOf(toConcertSp(c.root, concertSteps), c.q, c.bass && toConcertSp(c.bass, concertSteps))) });
            if (state.showScales) svgLabels.push({ x: slotX, y: scaleY, t: (spName(root) + ' ' + (CHORD_SCALE[c.q] || '')).trim(), cls: 'prog-scale', style: 'font-size:' + Math.round(11 * ps) + 'px', tip: 'A scale that fits this chord: the notes that will sound at home over it.' });
            textTop = Math.min(textTop, chordY - 18); labTop = Math.min(labTop, chordY - 16);
          } else { ctx.save(); ctx.setFont('EB Garamond, Georgia', 20, '500'); ctx.fillText(symbolOf(root, c.q, bass), cx, symY); ctx.restore(); textTop = Math.min(textTop, symY - 28); labTop = Math.min(labTop, symY - 24); }
        });
        if (isWin && bar.marks && bar.marks.length && !sc.noInnerMarks) {
          const ps = progScale || 1;
          const fs = Math.min(15, Math.max(13, Math.round(14 * Math.min(ps, 1.05))));
          bar.marks.forEach((m) => {
            const slotX = nx + (m.at / bar.beats) * span + 6;
            const deg = /\d/.test(m.text);
            svgLabels.push({ x: slotX, y: chordY, t: m.text, cls: 'inv-mark' + (deg ? ' inv-deg' : ''), style: 'font-size:' + fs + 'px', tip: m.tip || m.text });
          });
          textTop = Math.min(textTop, li * sysH + titleH + 2); labTop = Math.min(labTop, li * sysH + titleH + 2);
        }
        // the bar box (highlight) reaches up past the numerals / symbols and down past low ledger notes
        const bxB = barBoxes[bi]; if (bxB) {
          if (isWin) {
            const t0 = li * sysH + titleH + 1, b0 = li * sysH + sysH - 2;
            bxB.y = t0; bxB.h = b0 - t0;
            textTop = Math.min(textTop, t0); drawBot = Math.max(drawBot, b0);
          } else {
            const t0 = Math.min(bxB.y, labTop - 4), b0 = Math.max(bxB.y + bxB.h, noteBot + 4);
            bxB.y = t0; bxB.h = b0 - t0; textTop = Math.min(textTop, t0); drawBot = Math.max(drawBot, b0);
          }
        }
        x += w;
      });
    }
    // bar highlight boxes (behind everything)
    const svg = el.querySelector('svg');
    // high chords push their symbol above the drawing: extend the picture upwards instead of clipping it
    // and downwards if low ledger notes would be cut off at the bottom (not used for progressions: each line has reserved bands)
    if (!isWin) {
      const vw = +svg.getAttribute('width') || cssW, vh = +svg.getAttribute('height');
      const ext = textTop < 2 ? Math.ceil(2 - textTop) : 0, extB = drawBot > vh - 2 ? Math.ceil(drawBot - vh + 3) : 0;
      if (ext || extB || W !== cssW) { svg.setAttribute('viewBox', `0 ${-ext} ${vw} ${vh + ext + extB}`); svg.setAttribute('height', vh + ext + extB); svg.style.height = W !== cssW ? 'auto' : (vh + ext + extB) + 'px'; }
    }
    svgLabels.forEach((L) => {
      const t = document.createElementNS('http://www.w3.org/2000/svg', 'text');
      t.setAttribute('x', L.x); t.setAttribute('y', L.y); t.setAttribute('class', L.cls); if (L.style) t.setAttribute('style', L.style); t.textContent = L.t;
      const ti = document.createElementNS('http://www.w3.org/2000/svg', 'title'); ti.textContent = L.tip; t.appendChild(ti);
      svg.appendChild(t);
    });
    barBoxes.forEach((b, i) => {
      const r = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
      const card = sc.bars[i] && sc.bars[i].cardI != null ? sc.bars[i].cardI : i;
      const onSel = !isPlaying() && ((state.mode === 'chords' && !state.drill && state.chordPlay !== 'matrix' && card === chordSel) || (state.mode === 'prog' && !sc.pages && progRowHas(i)));
      const attrs = { x: b.x, y: b.y, width: b.w, height: b.h, rx: 6, class: 'bar-box' + (onSel ? ' sel' : ''), 'data-bar': i, 'data-card': card };
      Object.entries(attrs).forEach(([k2, v]) => r.setAttribute(k2, v));
      svg.insertBefore(r, svg.firstChild);
    });
    if (isWin) {
      const ns = 'http://www.w3.org/2000/svg';
      const gpb = sc.groupsPerBar || 1;
      if (gpb > 1) {
        sc.bars.forEach((bar, bi) => {
          const bb = barBoxes[bi]; if (!bb || !bar.groups) return;
          bar.groups.forEach((g) => {
            const x = bb.x + (g.at / bar.beats) * bb.w + 1, gw = (g.beats / bar.beats) * bb.w - 2;
            const r = document.createElementNS(ns, 'rect');
            Object.entries({ x, y: bb.y, width: Math.max(2, gw), height: bb.h, rx: 5, class: 'group-box', 'data-bar': bi, 'data-group': g.gi }).forEach(([k2, v]) => r.setAttribute(k2, v));
            svg.insertBefore(r, svg.firstChild);
          });
        });
      }
      progLineMeta.tops.forEach((yy, li) => {
        const a = pg.a + li * perLine + 1, b = Math.min(pg.b, pg.a + (li + 1) * perLine);
        if (sc.barTitles) {
          const ps = progLineMeta.scale || 1;
          const h = Math.max(14, Math.min(titleH - 2, 18 * ps));
          const y0 = yy + Math.max(1, (titleH - h) / 2);
          for (let bi = a - 1; bi < b; bi++) {
            const bb = barBoxes[bi], bar = sc.bars[bi];
            if (!bb || !bar || !bar.title) continue;
            const card = bar.cardI != null ? bar.cardI : bi;
            const r = document.createElementNS(ns, 'rect');
            Object.entries({ x: bb.x + 1, y: y0, width: Math.max(8, bb.w - 2), height: h, rx: 3, class: 'inv-bar-h', 'data-bar': bi, 'data-card': card }).forEach(([k2, v]) => r.setAttribute(k2, v));
            r.style.cursor = 'pointer';
            const tx = document.createElementNS(ns, 'text');
            tx.setAttribute('x', bb.x + bb.w / 2);
            tx.setAttribute('y', y0 + h * 0.72);
            tx.setAttribute('text-anchor', 'middle');
            tx.setAttribute('class', 'inv-bar-h-t');
            tx.setAttribute('data-bar', String(bi));
            tx.setAttribute('data-card', String(card));
            tx.setAttribute('style', 'font-size:' + Math.max(10, Math.round(11 * ps)) + 'px;pointer-events:none');
            tx.textContent = bar.title;
            svg.appendChild(r); svg.appendChild(tx);
          }
          return;
        }
        let label;
        if (sc.lineTitle === 'patterns') {
          const from = (a - 1) * gpb + 1, to = b * gpb;
          const last = Math.min(to, sc.nGroups || to);
          label = from === last ? ('Pattern ' + from) : ('Patterns ' + from + '\u2013' + last);
        } else if (sc.lineName && lines === 1) {
          label = sc.lineName;
        } else if (sc.lineTitle === 'inv') {
          label = a === b ? ('Inversion ' + a) : ('Inversions ' + a + '\u2013' + b);
        } else {
          label = a === b ? ('Bar ' + a) : ('Bars ' + a + '\u2013' + b);
        }
        const r = document.createElementNS(ns, 'rect');
        Object.entries({ x: 8, y: yy, width: W - 16, height: titleH - 2, rx: 2, class: 'prog-line-h' }).forEach(([k2, v]) => r.setAttribute(k2, v));
        const tx = document.createElementNS(ns, 'text');
        tx.setAttribute('x', 16); tx.setAttribute('y', yy + titleH - 6 * (progLineMeta.scale || 1)); tx.setAttribute('class', 'prog-line-h-t');
        tx.setAttribute('style', 'font-size:' + Math.round(11 * (progLineMeta.scale || 1)) + 'px');
        tx.textContent = label;
        svg.appendChild(r); svg.appendChild(tx);
      });
      revealProgBar(litBar >= 0 ? litBar : progStartBar());
    }
    staveNoteEls.forEach((n) => { if (n.block) n.el = n.block.getSVGElement(); else if (n.lazy) n.el = n.lazy.getSVGElement(); });
    const ckey = sc.key && concertKey(sc.key);
    if (sc.pages) {
      const k = pg.key, ck = concertKey(k), pi = sc.pages.indexOf(pg);
      $('staveCaption').textContent = `${DRILLS[sc.drill].label} · written key ${keyLabel(k)} (concert ${keyLabel(ck)})` + (sc.pages.length > 1 ? ` · page ${pi + 1} of ${sc.pages.length}` : '') + ' · say each chord name in your head as you play it';
    } else if (state.mode === 'chords') {
      const c = sc.bars[0] && sc.bars[0].chords[0], r = c && c.root;
      const wr = r ? (concert ? `Concert pitch · ${symbolOf(toConcertSp(r), c.q, c.bass && toConcertSp(c.bass))} (sounds)` : `Written for tenor · ${symbolOf(r, c.q, c.bass)}`) : 'Written for tenor';
      if (sc.windowed && sc.lineTitle === 'inv') $('staveCaption').textContent = wr + ' · all inversions on the stave, each as an arpeggio' + (state.chordUpDown ? ', up and back down' : '');
      else if (sc.windowed && sc.lineTitle === 'patterns') $('staveCaption').textContent = wr + ' · ' + (sc.nGroups || '') + ' patterns (every order of the chord tones) · two lines at a time';
      else $('staveCaption').textContent = wr + (concert ? ' · grand stave' : '') + ' · click Play to hear it on piano' + (state.chordArp ? ', then arpeggiated on sax' : '');
    } else {
      $('staveCaption').textContent = `${PROGS[state.prog].label} · ` + (concert ? `concert key ${keyLabel(ckey)} · chord symbols in concert pitch` : `written key ${keyLabel(sc.key)} (concert ${keyLabel(ckey)}) · chord symbols for tenor`)
        + ` · ${sc.bpb}/4 · ${sc.bars.length} bars`;
    }
  }
  let litBar = -1;   // remembered so a redraw (new page/key, resize) keeps the playing bar lit
  let progLineMeta = { tops: [], h: 0, w: 0, perLine: 4, nLines: 0, pgA: 0 };
  function revealProgBar(i) {
    if (!progLineMeta.want || !progLineMeta.nLines) return;
    const el = $('stave'), svg = el && el.querySelector('svg'); if (!svg) return;
    const { tops, w, perLine, nLines, pgA, sysH } = progLineMeta;
    const li = Math.max(0, Math.min(nLines - 1, Math.floor((Math.max(0, i) - pgA) / Math.max(1, perLine))));
    const fit = Math.min(2, nLines);
    let first = li;
    if (first + fit > nLines) first = Math.max(0, nLines - fit);
    const y0 = tops[first] || 0;
    const lineH = sysH || (tops[1] != null ? tops[1] - tops[0] : y0);
    const visH = Math.max(1, fit * lineH - 0.5);   // a hair under two lines, so the next title never peeks
    svg.setAttribute('viewBox', '0 ' + y0 + ' ' + w + ' ' + visH);
    svg.setAttribute('width', w);
    svg.setAttribute('height', visH);
    svg.style.width = '100%';
    svg.style.height = '100%';
    el.scrollTop = 0;
    updateProgExplain();
  }
  let litGroup = -1;
  function markBar(i, gi) {
    litBar = i;
    if (gi !== undefined) litGroup = gi;
    const svg = $('stave').querySelector('svg'); if (!svg) return;
    const groups = svg.querySelectorAll('.group-box');
    if (groups.length) groups.forEach((r) => r.classList.toggle('on', +r.dataset.group === litGroup));
    else svg.querySelectorAll('.bar-box').forEach((r) => {
      r.classList.toggle('on', +r.dataset.bar === i);
      if (state.mode === 'chords' && !state.drill && state.chordPlay !== 'matrix') {
        const card = r.dataset.card != null && r.dataset.card !== '' ? +r.dataset.card : +r.dataset.bar;
        // while playing, only the sounding bar is tinted; when stopped, only the selected row
        r.classList.toggle('sel', !isPlaying() && card === chordSel);
      } else if (state.mode === 'prog') r.classList.toggle('sel', !isPlaying() && progRowHas(+r.dataset.bar));
    });
    revealProgBar(i);
  }

  // ---------- score playback (same beat clock as the scales) ----------
  // emit(ev) makes each sound; live it plays the samplers, in the timing test it renders on separate channels
  function createScoreRun({ tr, sc, countIn, emit, draw, getTempo, log }) {
    let b = 0, curTempo = null, done = false;
    const looping = () => (state.mode === 'chords' ? state.chordLoop : state.progLoop);
    const [ls, le] = scoreLoopRange(sc);
    const bpb = sc.bpb;
    const lp = new Tone.Loop((time) => {
      const tempo = getTempo(b);
      if (tempo !== curTempo) { tr.bpm.setValueAtTime(tempo, time); curTempo = tempo; }
      const spb = 60 / tempo, beat = b++;
      const out = (ev) => { emit(ev); if (log) log.push(ev); };
      if (beat < countIn) {
        out({ kind: 'click', t: time, accent: beat % bpb === 0, beat: beat - countIn });
        if (draw) Tone.getDraw().schedule(() => { showCount(countIn - beat); flashBeat(beat % bpb === 0, (beat % bpb) + 1); }, time);
        return;
      }
      const e = beat - countIn;
      if (done || (!looping() && ls + e >= le)) {
        lp.stop(); if (draw) Tone.getDraw().schedule(() => stopPlayback(), time); done = true; return;
      }
      const p = ls + mod(e, le - ls);
      if (e === 0 && draw) Tone.getDraw().schedule(() => { showCount(null); if (playState === 'counting') { playState = 'playing'; setPlayLabel(); } }, time);
      const bi = mod(p, bpb);
      if (state.metroOn && (!state.twoFour || bi % 2 === 1)) out({ kind: 'click', t: time, accent: accentAny() && bpb === 4 ? state.beatAccents[bi * 2] : (!state.twoFour && bi === 0), beat: e });
      if (state.metroOn && accentAny() && bpb === 4) andClick((t, a) => out({ kind: 'click', t, accent: a, beat: e + (t - time) / spb, and: true }), time, e, spb, false);
      if (state.drumsOn) drumBeat(time, p, spb, (ev) => out({ ...ev, beat: e + (ev.beat - p) }));
      if (draw) {
        const barI = sc.bars.findIndex((x) => p >= x.start && p < x.start + x.beats);
        const chW = state.mode === 'chords' && sc.bars[barI] && [...sc.bars[barI].chords].reverse().find((c) => c.at <= p - sc.bars[barI].start + 1e-9);
        if (chW && chW !== dialChord) { dialChord = chW; const d = chordDialInfo(chW); Tone.getDraw().schedule(() => { document.dispatchEvent(new CustomEvent('sax:chord', { detail: d })); }, time); }
        const bar = sc.bars[barI], ch = bar && [...bar.chords].reverse().find((c) => c.at <= p - bar.start + 1e-9);
        const g = bar && bar.groups && bar.groups.find((x) => (p - bar.start) >= x.at - 1e-9 && (p - bar.start) < x.at + x.beats - 1e-9);
        const mk = bar && bar.marks && bar.marks.find((x) => (p - bar.start) >= x.at - 1e-9 && (p - bar.start) < x.at + x.beats - 1e-9);
        Tone.getDraw().schedule(() => {
          if (playState === 'idle') return;   // stopped meanwhile: don't light anything again
          flashBeat(bi === 0, bi + 1);
          if (sc.cardPlay) {
            const cardI = bar && bar.cardI != null ? bar.cardI : -1;
            markChordPlaying(cardI, g ? g.gi : undefined);
            // inversions: all cards share one stave, so tint by card index; matrix: the open card's own bars
            const barI = (state.chordPlay === 'matrix')
              ? (bar && bar.cardBar != null ? bar.cardBar : -1)
              : cardI;
            markBar(barI, g ? g.gi : undefined);
            titleMark = mk || null; updateProgExplain();
            return;
          }
          if (sc.pages) { const pi = drillPageOf(sc, barI); if (pi !== (state.drillPage || 0)) { state.drillPage = pi; drawStave(); } }
          if (bi === 0 || e === 0 || (bar && bar.groups && bar.groups.length > 1)) {
            const srcI = sc.progPlay && bar ? bar.srcBar : barI;   // a re-ordered play list: light the bar as drawn on the stave
            if (state.mode === 'prog') markProgPlaying(progRowOfBar(srcI));
            markBar(srcI, g ? g.gi : undefined);
          }
          if ((state.mode === 'prog' || sc.pages) && ch && ch !== titleChord) { titleChord = ch; updateStaveTitle(); }
          if (state.mode === 'chords' && sc.windowed) { titleMark = mk || null; updateProgExplain(); }
        }, time);
      }
      sc.events.forEach((ev) => {
        if (Math.floor(ev.beat + 1e-9) !== p) return;
        const t = time + (ev.beat - p) * spb;
        out({ ...ev, t, dur: ev.dur * spb, beat: e + (ev.beat - p) });
        if (draw && ev.kind === 'sax') Tone.getDraw().schedule(() => {
          if (playState === 'idle') return;
          state.current = ev.midi; state.sounding = ev.midi; state.playKey = (ev.id != null) ? `${ev.id}:0` : (sc.bars[ev.bar] && sc.bars[ev.bar].blockKey && !sc.bars[ev.bar].arp ? sc.bars[ev.bar].blockKey + ':0' : null); state.curHint = undefined;
          highlight(); updateText(); markStave();
          if (state.mode === 'chords') document.dispatchEvent(new CustomEvent('sax:note', { detail: dialNote(ev.midi, dialChord) }));
        }, t);
        if (draw && ev.kind === 'piano' && state.mode === 'chords') { const pcs = [...new Set(ev.notes.map((m) => mod(m - TRANSPOSE, 12)))], lb = dialChord ? chordDialInfo(dialChord).label : ''; Tone.getDraw().schedule(() => document.dispatchEvent(new CustomEvent('sax:block', { detail: { pcs, label: lb } })), t); }
        if (draw && ev.kind === 'piano' && sc.pages && sc.bars[ev.bar] && sc.bars[ev.bar].arp) Tone.getDraw().schedule(() => { state.playKey = sc.bars[ev.bar].blockKey + ':0'; state.sounding = null; markStave(); }, t);
        if (draw && ev.kind === 'piano' && state.mode === 'chords' && !sc.pages && !sc.cardPlay) Tone.getDraw().schedule(() => { state.playKey = 'block:0'; markStave(); }, t);
      });
    }, '4n');
    return lp;
  }
  // live sound for score events
  function liveEmit(ev) {
    const t = ev.t;
    if (ev.kind === 'click') clickOn(click, t, ev.accent);
    else if (ev.kind === 'drum') drumHit(ev.inst, t, ev.vel);
    else if (ev.kind === 'sax') { const s = samplers[state.tone]; if (s) s.triggerAttackRelease(toneNote(ev.midi), ev.dur, t - prerollFor(ev.midi).pre, ev.vel); }
    else if ((ev.kind === 'piano' || ev.kind === 'bass') && banks.piano) {
      (ev.notes || [ev.midi]).forEach((c) => banks.piano.sampler.triggerAttackRelease(Tone.Frequency(c, 'midi').toNote(), ev.dur, t - pianoPre(c).pre, ev.vel));
    }
  }

  // ---------- offline timing test for drums + piano + sax together ----------
  // Renders the real engine (scales run or score run) with every sound on its own output channel (rotating over
  // 24 channels) and measures each onset against an independently computed beat grid. Thresholds are absolute:
  // 20 % of the sample's own peak x velocity (the point every sample was trimmed to), so overlapping sounds
  // and short notes can't move the measurement.
  async function scoreTest({ tempo, tempo2 = null, changeBeat = null, seconds = 10, countIn = 4, metro = true, drums = true }) {
    await loadTone(state.tone); await loadBank('drums'); if (state.mode !== 'scales') await loadBank('piano');
    const CH = 32, log = [];
    const was = { metroOn: state.metroOn, drumsOn: state.drumsOn };
    state.metroOn = metro; state.drumsOn = drums;
    const getTempo = (b) => (changeBeat !== null && b >= changeBeat ? tempo2 : tempo);
    const sc = state.mode !== 'scales' ? buildScore() : null;
    const ci = sc && sc.bpb === 3 ? Math.round(countIn * 3 / 4) : countIn;
    const buf = await safeOffline((context) => {
      const tr = context.transport; tr.bpm.value = tempo;
      const merger = context.rawContext.createChannelMerger(CH); merger.connect(context.rawContext.destination);
      const chans = Array.from({ length: CH }, (_, ch) => ({ ch, sax: null, piano: null, click: null }));
      const sax = (c) => c.sax || (c.sax = (() => { const u = {}; Object.entries(trimmed[state.tone]).forEach(([k, v]) => { u[k] = new Tone.ToneAudioBuffer(v); }); const s2 = new Tone.Sampler({ urls: u, attack: SAMPLER_ATTACK, release: 0.03, curve: 'exponential' }); s2.connect(merger, 0, c.ch); return s2; })());
      const piano = (c) => c.piano || (c.piano = (() => { const u = {}; Object.entries(banks.piano.bufs).forEach(([k, v]) => { u[k] = new Tone.ToneAudioBuffer(v); }); const s2 = new Tone.Sampler({ urls: u, attack: SAMPLER_ATTACK, release: 0.05, curve: 'exponential' }); s2.connect(merger, 0, c.ch); return s2; })());
      const clk = (c) => c.click || (c.click = (() => { const k = makeClick(); k.connect(merger, 0, c.ch); return k; })());
      chans.forEach((c) => { sax(c); clk(c); if (state.mode !== 'scales') piano(c); });   // all nodes made inside the offline context
      const gains = Array.from({ length: CH }, (_, ch) => { const g = new Tone.Gain(1); g.connect(merger, 0, ch); return g; });
      const dbank = { tbufs: Object.fromEntries(Object.entries(banks.drums.bufs).map(([k, v]) => [k, new Tone.ToneAudioBuffer(v)])) };
      // each sound gets a channel that is silent by then (previous sound finished + 60 ms), so tails never
      // overlap the onset being measured; if none is free the event is still played but not measured
      const busy = new Array(CH).fill(-1);
      const emit = (ev) => {
        if (ev.kind === 'drum' && ev.inst === 'sweep') return;          // brush sweep: a texture, not a timed hit
        if (ev.kind === 'piano' && ev.notes && ev.notes.length > 1) { ev.notes.forEach((m) => emit({ ...ev, notes: [m] })); return; }  // one chord note per channel
        let ch = busy.findIndex((b) => b < ev.t - 0.1);
        if (ch < 0) { ch = busy.indexOf(Math.min(...busy)); ev.unmeasured = true; }
        const c = chans[ch]; ev.ch = ch;
        busy[ch] = ev.t + (ev.kind === 'drum' ? 0.35 : ev.kind === 'click' ? 0.05 : (ev.dur || 0) + 0.1);
        if (ev.kind === 'click') clickOn(clk(c), ev.t, ev.accent);
        else if (ev.kind === 'drum') drumHit(ev.inst, ev.t, ev.vel, gains[c.ch], dbank, 0.3);
        else if (ev.kind === 'sax') sax(c).triggerAttackRelease(toneNote(ev.midi), ev.dur, ev.t - prerollFor(ev.midi).pre, ev.vel);
        else (ev.notes || [ev.midi]).forEach((m) => piano(c).triggerAttackRelease(Tone.Frequency(m, 'midi').toNote(), ev.dur, ev.t - pianoPre(m).pre, ev.vel));
        log.push(ev);
      };
      if (sc) createScoreRun({ tr, sc, countIn: ci, emit, draw: false, getTempo }).start(0);
      else {
        const seq = state.key ? scaleSequence().all : chromaticSequence();
        // createRun logs each note/click (with its grid position) straight after making it: tag the last event
        const tag = { push: (le) => { const last = log[log.length - 1]; if (last && last.beat === undefined) { last.beat = le.beat; if (le.kind === 'grace') last.beat = undefined, last.grace = true; } } };
        createRun({ tr, seq, scale: !!state.key, countIn: ci, draw: false, getTempo, log: tag,
          play: (midi, d, t, v) => emit({ kind: 'sax', midi, dur: d, t, vel: v }),
          clickFn: (t, accent) => emit({ kind: 'click', t, accent }),
          drum: (time, e, spb) => drumBeat(time, e, spb, emit) }).start(0);
      }
      tr.start(0.05);
    }, seconds, CH);
    Object.assign(state, was);
    const sr = buf.sampleRate, data = Array.from({ length: CH }, (_, i) => buf.getChannelData(i));
    const spb1 = 60 / tempo, spb2 = 60 / (tempo2 || tempo);
    const grid = (pos) => (changeBeat === null || pos <= changeBeat ? 0.05 + pos * spb1 : 0.05 + changeBeat * spb1 + (pos - changeBeat) * spb2);
    // the scales run logs the beat position itself; recover it from the scheduled time for those events
    const res = { sax: [], piano: [], drum: [], click: [] }, sched = [], detail = [];
    const lastOnCh = {};
    const evs = log.map((ev) => ({ ...ev, exp: ev.beat !== undefined && !ev.grace ? grid(ev.beat + ci) : null }));
    evs.forEach((ev, i) => {
      if (ev.exp === null) return;
      sched.push((ev.t - ev.exp) * 1000);
      if (ev.unmeasured) { res.skipped = (res.skipped || 0) + 1; return; }
      const nextSame = evs.slice(i + 1).find((x) => x.ch === ev.ch);
      const span = Math.min(0.15, (nextSame ? nextSame.t : Infinity) - ev.exp - 0.03);
      if (ev.exp + span > seconds - 0.05 || span < 0.02) return;
      let thr = null, kind = ev.kind === 'bass' ? 'piano' : ev.kind;
      if (ev.kind === 'sax') thr = 0.2 * prerollFor(ev.midi).s.peak * ev.vel;
      else if (ev.kind === 'drum') thr = 0.2 * banks.drums.info.get(ev.inst).peak * ev.vel;
      else if (ev.kind === 'piano' || ev.kind === 'bass') thr = 0.2 * ev.vel * Math.sqrt((ev.notes || [ev.midi]).reduce((a, m) => a + pianoPre(m).s.peak ** 2, 0));
      const on = envOnset(data[ev.ch], sr, Math.floor((ev.exp - 0.04) * sr), Math.floor((ev.exp + span) * sr), thr);
      if (on !== null) { res[kind].push((on - ev.exp) * 1000); detail.push([kind, ev.inst || ev.midi || (ev.notes || []).join('.'), +ev.exp.toFixed(3), +((on - ev.exp) * 1000).toFixed(2), +span.toFixed(3)]); }
    });
    const stats = (arr) => (arr.length ? { n: arr.length, meanAbs: +(arr.reduce((a, v) => a + Math.abs(v), 0) / arr.length).toFixed(2), maxAbs: +Math.max(...arr.map(Math.abs)).toFixed(2) } : null);
    return { sax: stats(res.sax), piano: stats(res.piano), drums: stats(res.drum), clicks: stats(res.click), scheduling: stats(sched), events: log.length, unmeasured: res.skipped || 0, worst: detail.sort((a, b) => Math.abs(b[3]) - Math.abs(a[3])).slice(0, 8) };
  }

  // ---------- mode, chord, progression and drum controls ----------
  // Scales covers every scale pattern (the pattern menu sits in the play area). The Patterns door is kept for
  // patterns that are not tied to a scale: for now it shows a short note instead of the scale play area.
  const MODE_NAMES = { scales: 'Scales', patterns: 'Patterns', chords: 'Chords', longtones: 'Sound', prog: 'Progressions' };
  function pickerValue() { return state.mode === 'scales' ? state.scaleKind : state.mode; }
  function syncModeButtons() {
    const v = pickerValue();
    document.querySelectorAll('#modeSeg button').forEach((b) => { const on = b.dataset.v === v; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
    document.body.dataset.kind = state.scaleKind;
    const sf = $('settingsFor'); if (sf) sf.textContent = `Options for ${MODE_NAMES[v] || ''}`;
    if ($('scalesCard')) $('scalesCard').hidden = state.mode !== 'scales' || state.scaleKind === 'patterns';
    syncPatternPick();
  }
  function setScaleKind(kind) {
    kind = kind === 'patterns' ? 'patterns' : 'scales';
    state.scaleKind = kind;
    syncModeButtons();
  }
  // the play-area pattern menu mirrors the Settings pattern menu
  function syncPatternPick() {
    const pick = $('patternPick'), sel = $('patternSel'); if (!pick || !sel) return;
    if (!pick.options.length) pick.innerHTML = sel.innerHTML;
    if (pick.value !== state.pattern) pick.value = state.pattern;
    [...pick.options].forEach((o) => { const d = !!(sel.querySelector(`option[value="${o.value}"]`) || {}).disabled; if (o.disabled !== d) o.disabled = d; });
    document.body.dataset.pattern = state.pattern === 'straight' ? 'straight' : 'pattern';
    syncPatView();
    const note = $('patternNote');
    if (note) {
      let txt = '';
      if (state.key && state.pattern !== 'straight') {
        const ov = patternOverlay();
        if (ov) txt = 'Coloured notes = the current group; red = the note playing';
        else if (state.patFull) txt = 'Showing every note of the pattern.';
        else if ((scaleSequence().groupLen || 1) >= 2) txt = 'Uses notes outside the scale, so every note is shown.';
      }
      if (note.textContent !== txt) note.textContent = txt;
    }
  }
  function applyMode() {
    $('scalesCard').hidden = state.mode !== 'scales' || state.scaleKind === 'patterns';
    $('chordsCard').hidden = state.mode !== 'chords';
    $('progCard').hidden = state.mode !== 'prog';
    if ($('progListCard')) $('progListCard').hidden = state.mode !== 'prog';
    const lt = state.mode === 'longtones';
    if ($('ltCard')) $('ltCard').hidden = !lt;
    if ($('ltStage')) $('ltStage').hidden = !lt;
    $('customRow').hidden = state.prog !== 'custom';
    document.body.dataset.mode = state.mode;
    syncModeButtons();
    if ($('scaleWhyBtn')) $('scaleWhyBtn').hidden = state.mode !== 'scales';
    if ($('wheelWhyBtn')) $('wheelWhyBtn').hidden = state.mode === 'longtones';
    if (typeof syncChordPlayUi === 'function') syncChordPlayUi();
    setDrumStyle(state.drumStyle);
    if (window.__lt) { if (lt) window.__lt.enter(); else window.__lt.leave(); }
    requestAnimationFrame(() => window.dispatchEvent(new Event('resize')));
  }
  seg('modeSeg', (v) => {
    const kind = v === 'patterns' ? 'patterns' : v === 'scales' ? 'scales' : null;
    if (kind) v = 'scales';
    stopPlayback(); state.mode = v; state.playKey = null;
    if (kind) state.scaleKind = kind;
    applyMode();
    if (kind) setScaleKind(kind);
    if (v !== 'scales') loadBank('piano').catch((err) => console.error(err));
    if (v === 'prog' && !$('progFrom').options.length) fillBarRange();
    if (v === 'chords') wheelToChordRoot();
    refreshAll();
    if (v === 'prog') requestAnimationFrame(() => drawStave());
    schedulePrune();
  });
  (function fillHarmony() {
    const add = (sel, value, text) => { const o = document.createElement('option'); o.value = value; o.textContent = text; sel.appendChild(o); return o; };
    ROOT_NAMES.forEach((_, pc) => {
      const sp = chordRootSp(pc);
      add($('chordRoot'), pc, `${spName(sp)} (concert ${spName(toConcertSp(sp))})`);
      add($('progKey'), pc, '');
    });
    labelProgKeys();
    $('chordRoot').value = state.chordRoot; $('progKey').value = state.progKey;
    Object.entries(QUAL).forEach(([k, q]) => add($('chordQual'), k, `${q.label}${q.sym ? ' · C' + q.sym : ''}`));
    $('chordQual').value = state.chordQual;
    Object.entries(PROGS).forEach(([k, p]) => add($('progSel'), k, p.label));
    Object.entries(DRUMS).forEach(([k, d]) => { const o = add($('drumSel'), k, d.label); if (d.title) o.title = d.title; });
    $('drumSel').value = state.drumStyle;
    buildBeatAccentUi();   // v36
  })();
  function labelProgKeys() {
    [...$('progKey').options].forEach((o) => { const k = progKeySp(+o.value); o.textContent = `${keyLabel(k)} (concert ${keyLabel(concertKey(k))})`; });
  }
  function fillBarRange() {
    const n = buildScore().bars.length;
    ['progFrom', 'progTo'].forEach((id) => { const sel = $(id); sel.innerHTML = ''; for (let i = 0; i < n; i++) { const o = document.createElement('option'); o.value = i; o.textContent = i + 1; sel.appendChild(o); } });
    state.progFrom = Math.min(state.progFrom, n - 1); state.progTo = n - 1;
    $('progFrom').value = state.progFrom; $('progTo').value = state.progTo;
  }
  function updateHarmonyReadouts() {
    syncDrillUi();
    if (state.mode === 'chords' && state.drill) {
      const sc = buildScore(), k = sc.pages[0].key;
      const names = [...new Set(sc.bars.slice(sc.pages[0].a, sc.pages[0].b).map((b) => b.chords[0]).filter(Boolean).map((c) => jazzSym(c.root, c.q)))].join(' – ');
      $('chordReadout').innerHTML = `<strong>${DRILLS[state.drill].label}</strong> in written <strong>${keyLabel(k)}</strong> (concert ${keyLabel(concertKey(k))}): ${names}`
        + (sc.pages.length > 1 && state.drillThru !== 'one' ? ` · then through all 12 keys, ${state.drillThru === 'flats' ? 'adding flats' : 'adding sharps'} (${sc.bars.length} bars)` : ` · ${sc.bars.length} bars`) + ' · Repeat loops it';
    } else if (state.mode === 'chords') {
      const root = chordRootSp(state.chordRoot), q = state.chordQual, inv = Math.min(state.chordInv, coreCount(q) - 1);
      const tones = chordTones(root, q).map(spName).join(' – ');
      const v = clampVoicing(voiceChord(root, q, inv, LOW + mod(state.chordRoot - LOW, 12))).map((t) => spName(t)).join(' ');
      const c = toConcertSp(root);
      $('chordReadout').innerHTML = `Written <strong>${symbolOf(root, q)}</strong> (${tones}) sounds as concert <strong>${symbolOf(c, q)}</strong>`
        + ` · ${['root position', '1st inversion', '2nd inversion', '3rd inversion'][inv]}: ${v} (bottom to top)` + (state.chordInv > inv ? ' · (a triad has no 3rd inversion)' : '');
      $('invSeg').querySelector('[data-v="3"]').disabled = coreCount(q) < 4;
    } else if (state.mode === 'prog') {
      const sc = buildScore(), k = sc.key, ck = k && concertKey(k);
      $('progReadout').innerHTML = state.prog === 'custom' && !(state.customChords && state.customChords.length) ? 'Type a progression below and press Use.'
        : `Written key <strong>${keyLabel(k)}</strong> (${sigText(k)}) = concert <strong>${keyLabel(ck)}</strong> · ${sc.bars.length} bars of ${sc.bpb}/4 · comping: ${compStyle()}`
        + (state.drumsOn ? ` · drums: ${DRUMS[state.drumStyle].label}` : '');
    }
  }
  const harmonyChanged = () => { stopPlayback(); if (state.mode === 'prog') fillBarRange(); refreshAll(); };
  $('chordRoot').addEventListener('change', (e) => { state.chordRoot = +e.target.value; wheelToChordRoot(); harmonyChanged(); });
  $('chordQual').addEventListener('change', (e) => { state.chordQual = e.target.value; harmonyChanged(); });
  seg('invSeg', (v) => { state.chordInv = +v; if (state.mode === 'chords' && state.chordPlay !== 'matrix') chordSel = +v; harmonyChanged(); });
  $('chordArp').addEventListener('change', (e) => { state.chordArp = e.target.checked; harmonyChanged(); });
  $('chordLoop').addEventListener('change', (e) => { state.chordLoop = e.target.checked; });
  if ($('chordUpDown')) $('chordUpDown').addEventListener('change', (e) => { state.chordUpDown = e.target.checked; harmonyChanged(); });
  try {
    const v = localStorage.getItem('saxStudio.chordBoxAcc');
    if (v === '0') state.chordBoxAcc = false;
    else if (v === '1') state.chordBoxAcc = true;
  } catch (e) { /* storage blocked */ }
  function persistChordBoxAcc() {
    try { localStorage.setItem('saxStudio.chordBoxAcc', state.chordBoxAcc ? '1' : '0'); } catch (err) { /* storage blocked */ }
  }
  function setChordBoxAcc(on) {
    state.chordBoxAcc = !!on;
    persistChordBoxAcc();
    if ($('chordBoxAcc') && $('chordBoxAcc').checked !== state.chordBoxAcc) $('chordBoxAcc').checked = state.chordBoxAcc;
    if (state.mode === 'chords' && !state.drill) { renderChordBoard(); drawChordMain(); }
  }
  if ($('chordBoxAcc')) {
    $('chordBoxAcc').checked = !!state.chordBoxAcc;
    $('chordBoxAcc').addEventListener('change', (e) => setChordBoxAcc(e.target.checked));
  }
  function syncChordPlayUi() {
    const show = state.mode === 'chords' && !state.drill;
    if (show && state.chordPlay === 'one') state.chordPlay = 'inversions';
    ['playInvBtn', 'playMtxBtn'].forEach((id) => { const b = $(id); if (b) b.hidden = !show; });
    if ($('playBtn')) $('playBtn').hidden = !!show;
    if (document.body.classList.contains('chord-cards')) document.body.classList.remove('chord-cards');
    if (document.body.classList.contains('chord-win') !== show) document.body.classList.toggle('chord-win', show);
    if (show) document.body.dataset.chordPlay = state.chordPlay === 'matrix' ? 'matrix' : 'inversions';
    else delete document.body.dataset.chordPlay;
    if ($('playInvBtn')) $('playInvBtn').classList.toggle('on', show && state.chordPlay !== 'matrix');
    if ($('playMtxBtn')) $('playMtxBtn').classList.toggle('on', show && state.chordPlay === 'matrix');
    if ($('chordUpDown')) $('chordUpDown').checked = !!state.chordUpDown;
    if ($('chordBoxAccCtl')) $('chordBoxAccCtl').hidden = !show;
    if ($('chordBoxAcc')) $('chordBoxAcc').checked = !!state.chordBoxAcc;
    if ($('chordBoard')) $('chordBoard').hidden = true;
    if ($('chordInvCard')) $('chordInvCard').hidden = !show;
    if (show) { bindChordBoard(); renderChordBoard(); }
  }
  function syncDrillUi() {
    syncChordPlayUi();
    const d = state.drill;
    const d1 = state.mode === 'chords' && d === 'diat';
    if (document.body.classList.contains('drill-diat') !== d1) document.body.classList.toggle('drill-diat', d1);
    if ($('drillHead').hidden === d1) { $('drillHead').hidden = !d1; $('drillPlay').hidden = !d1; }
    document.querySelectorAll('#chordsCard .drill-opt').forEach((el) => { const v = !d || (el.dataset.d !== 'all' && el.dataset.d !== d) || (el.contains($('drillPiano')) && d === 'diat'); if (el.hidden !== v) el.hidden = v; });
    document.querySelectorAll('#chordsCard .chord-single').forEach((el) => {
      const hide = !!d || el.classList.contains('chord-legacy');
      if (el.hidden !== hide) el.hidden = hide;
    });
    const lab = $('chordRootLabel'), txt = d ? 'Key (written)' : 'Root (written)';
    if (lab.textContent !== txt) { lab.textContent = txt; lab.title = $('chordRoot').title = d ? 'Major key of the drill, written for tenor sax' : 'Root note of the chord, written for tenor sax'; }
  }
  const drillChanged = () => { state.drillPage = 0; titleChord = null; harmonyChanged(); };
  $('drillSel').addEventListener('change', (e) => { state.drill = e.target.value; if (state.drill) loadBank('piano').catch((err) => console.error(err)); drillChanged(); });
  $('drillStart4').addEventListener('change', (e) => { state.drillStart4 = e.target.checked; drillChanged(); });
  $('drillSmooth').addEventListener('change', (e) => { state.drillSmooth = e.target.checked; drillChanged(); });
  $('drillThru').addEventListener('change', (e) => { state.drillThru = e.target.value; drillChanged(); });
  $('drillPiano').addEventListener('change', (e) => { state.drillPiano = e.target.checked; drillChanged(); });
  $('progSel').addEventListener('change', (e) => {
    state.prog = e.target.value; state.progFrom = 0; progRowSel = 0; labelProgKeys();
    $('customRow').hidden = state.prog !== 'custom';
    if (state.prog === 'custom' && !state.customChords) applyCustom();
    harmonyChanged();
  });
  $('progKey').addEventListener('change', (e) => { state.progKey = +e.target.value; harmonyChanged(); });
  $('compSel').addEventListener('change', (e) => { state.comp = e.target.value; harmonyChanged(); });
  seg('progSaxSeg', (v) => { state.progSax = v; harmonyChanged(); });
  $('showScales').addEventListener('change', (e) => { state.showScales = e.target.checked; drawStave(); });
  $('pianoOn').addEventListener('change', (e) => { state.pianoOn = e.target.checked; harmonyChanged(); });
  $('progLoop').addEventListener('change', (e) => { state.progLoop = e.target.checked; });
  $('progFrom').addEventListener('change', (e) => { state.progFrom = +e.target.value; stopPlayback(); const r = progRowOfBar(state.progFrom); if (r >= 0) selectProgRow(r); });
  $('progTo').addEventListener('change', (e) => { state.progTo = +e.target.value; stopPlayback(); });
  function applyCustom() {
    const r = parseCustom($('customProg').value, state.customAs);
    if (r.error) { $('customMsg').textContent = r.error; $('customMsg').classList.add('err'); return false; }
    state.customChords = r.chords; $('customMsg').classList.remove('err');
    $('customMsg').textContent = `${r.chords.length} chords read (${state.customAs} symbols).`;
    return true;
  }
  $('customApply').addEventListener('click', () => { if (applyCustom()) harmonyChanged(); });
  $('customProg').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); if (applyCustom()) harmonyChanged(); } });
  seg('customAsSeg', (v) => { state.customAs = v; if (applyCustom()) harmonyChanged(); });
  $('drumSel').addEventListener('change', (e) => { setDrumStyle(e.target.value); if (state.mode === 'prog') harmonyChanged(); });
  $('drumsOn').addEventListener('change', (e) => {
    state.drumsOn = e.target.checked;
    if (state.drumsOn) loadBank('drums').catch((err) => console.error(err)); else schedulePrune();
    if (state.mode === 'prog') harmonyChanged(); else setDrumStyle(state.drumStyle);
  });
  $('drumVol').addEventListener('input', (e) => { state.drumVol = +e.target.value; drumVol.volume.rampTo(state.drumVol, 0.05); });
  applyMode();

  // ---------- start ----------
  // Default view on first open: Scales & Patterns, C major, straight scale (the key wheel follows the Key menu).
  // The key is not saved between visits, so every fresh load starts here.
  if (!state.key) {
    $('keySel').value = 'major:0:0';
    applyKeyValue('major:0:0');
  }
  refreshAll();
  initMidi();
  const readyPromise = loadTone(state.tone).then(() => {
    state.ready = true;
    setStatus('Ready – sax samples loaded', 'ready');
  }).catch((err) => { setStatus('Could not load samples', 'error'); console.error(err); throw err; });

  // ---------- tuner ribbon (microphone pitch, shown in written tenor pitch) ----------
  // YIN pitch detection (de Cheveigné & Kawahara 2002) on the analyser's time-domain data. The analyser
  // mixes every input channel to mono, so a mono mic on input 2 of a stereo interface still reads.
  function yinPitch(buf, sr) {
    const n = buf.length, W = Math.floor(n / 2);
    const tauMin = Math.max(2, Math.floor(sr / 1500)), tauMax = Math.min(W - 2, Math.floor(sr / 70));
    let rms = 0; for (let i = 0; i < n; i++) rms += buf[i] * buf[i]; rms = Math.sqrt(rms / n);
    if (rms < 0.003) return null;
    const c = new Float32Array(tauMax + 2); c[0] = 1;
    let run = 0;
    for (let tau = 1; tau <= tauMax + 1; tau++) {
      let sum = 0; for (let i = 0; i < W; i++) { const x = buf[i] - buf[i + tau]; sum += x * x; }
      run += sum; c[tau] = run ? sum * tau / run : 1;
    }
    let tau = -1;
    for (let t = tauMin; t <= tauMax; t++) if (c[t] < 0.12) { while (t < tauMax && c[t + 1] < c[t]) t++; tau = t; break; }
    if (tau < 0) { let best = Infinity; for (let t = tauMin; t <= tauMax; t++) if (c[t] < best) { best = c[t]; tau = t; } if (best > 0.3) return null; }
    const a = c[tau - 1], b = c[tau], g = c[tau + 1], den = a - 2 * b + g;
    const shift = den > 0 ? Math.max(-1, Math.min(1, 0.5 * (a - g) / den)) : 0;
    return { freq: sr / (tau + shift), clarity: 1 - b, rms };
  }
  const tuner = { on: false, stream: null, src: null, an: null, buf: null, timer: null, hist: [], cents: null, note: null, lastHeard: 0 };
  // The microphone works on a secure page (https, or http://localhost / 127.0.0.1). It does not work from a file:// window.
  const micNeedsSecure = () => location.protocol === 'file:' || (typeof isSecureContext === 'boolean' && !isSecureContext);
  const micHint = (kind) => {
    if (!micNeedsSecure()) return '';
    const how = 'Open the app from https (this site\u2019s published page) or from http://localhost (in the app folder run python -m http.server 8000, then open that address).';
    if (kind === 'tuner') return location.protocol === 'file:'
      ? ' \u2014 this file:// page cannot use the microphone. ' + how
      : ' \u2014 this page is not a secure context, so the microphone is blocked. ' + how;
    return location.protocol === 'file:'
      ? 'The microphone cannot run in a file:// window. ' + how + ' The timer and drone still work here.'
      : 'The microphone needs a secure page (https or localhost). ' + how + ' The timer and drone still work here.';
  };
  const tunerMsg = (t, cls = '') => { const m = $('tunerMsg'); if (m.textContent !== t) m.textContent = t; m.className = 'tn-msg' + (cls ? ' ' + cls : ''); };
  function tunerShow(r) {
    const R = $('tunerRibbon');
    if (!r) {
      if (performance.now() - tuner.lastHeard > 600) { R.classList.remove('tn-live', 'tn-in'); $('tunerNeedle').style.left = '50%'; }
      return;
    }
    tuner.lastHeard = performance.now();
    document.dispatchEvent(new CustomEvent('sax:pitch', { detail: { freq: r.freq, clarity: r.clarity, rms: r.rms } }));   // v38: the intonation monitor listens
    tuner.hist.push(r.freq); if (tuner.hist.length > 5) tuner.hist.shift();
    const f = [...tuner.hist].sort((x, y) => x - y)[Math.floor(tuner.hist.length / 2)];
    const mf = 69 + 12 * Math.log2(f / 440), n = Math.round(mf);
    if (n !== tuner.note) { tuner.note = n; tuner.cents = null; tuner.inTune = false; }
    const raw = (mf - n) * 100;
    tuner.cents = tuner.cents === null ? raw : tuner.cents + 0.18 * (raw - tuner.cents);
    const w = n - TRANSPOSE;   // written = concert + a major 9th
    $('tunerNote').textContent = spelledName(writtenSpell(w));
    // v37: Hz padded to a fixed width (figure spaces) so the meter does not move when the digits change
    const hz = f.toFixed(1);
    $('tunerConcert').textContent = `concert ${spelledName(concertSpell(w))} · ${'\u2007'.repeat(Math.max(0, 6 - hz.length))}${hz} Hz`;
    const c = Math.max(-50, Math.min(50, tuner.cents));
    $('tunerNeedle').style.left = (50 + c) + '%';
    // v37: fixed signed format (always a sign), so the slot never changes width
    const rc = Math.round(c);
    $('tunerCents').textContent = (rc > 0 ? '+' : rc < 0 ? '−' : '±') + Math.abs(rc) + ' ¢';
    // ±10 cents counts as in tune; hysteresis (leave at 12, come back at 8) so the hint doesn't flicker at the edge
    const ac = Math.abs(tuner.cents);
    tuner.inTune = tuner.inTune ? ac <= 12 : ac <= 8;
    R.classList.add('tn-live'); R.classList.toggle('tn-in', tuner.inTune);
    tunerMsg(tuner.inTune ? 'In tune' : tuner.cents > 0 ? 'Sharp · pull mouthpiece out' : 'Flat · push mouthpiece in', tuner.inTune ? 'ok' : '');
  }
  async function tunerStart() {
    const fileHint = micHint('tuner');
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { tunerMsg('Microphone not available in this browser here' + (fileHint || ' (it needs a secure page)'), 'err'); return false; }
    tunerMsg('Asking for the microphone…');
    try {
      tuner.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
    } catch (err) {
      const n = err && err.name;
      tunerMsg(n === 'NotAllowedError' || n === 'SecurityError' ? 'Microphone blocked' + (fileHint || ' — allow it from the padlock in the address bar') : n === 'NotFoundError' ? 'No microphone found — check the Scarlett is plugged in and chosen as the input' : 'Microphone unavailable (' + (n || 'error') + ')' + fileHint, 'err');
      return false;
    }
    if (!tuner.on) { tunerStop(); return false; }
    try { await Tone.start(); } catch (e) { /* resumed on the next click */ }
    const ctx = Tone.getContext().rawContext;
    tuner.src = ctx.createMediaStreamSource(tuner.stream);
    tuner.an = ctx.createAnalyser(); tuner.an.fftSize = 2048; tuner.buf = new Float32Array(tuner.an.fftSize);
    tuner.src.connect(tuner.an);   // not connected to the speakers
    tunerMsg('Listening · play a long note');
    tuner.timer = setInterval(() => { tuner.an.getFloatTimeDomainData(tuner.buf); tunerShow(yinPitch(tuner.buf, ctx.sampleRate)); }, 60);
    return true;
  }
  async function tunerEnsure() {
    if (tuner.an) return true;
    tuner.on = true;
    if ($('tunerOn')) { $('tunerOn').checked = true; $('tunerRibbon').classList.add('tn-on'); }
    return tunerStart();
  }
  function tunerSample() {
    if (!tuner.an || !tuner.buf) return null;
    tuner.an.getFloatTimeDomainData(tuner.buf);
    const sr = Tone.getContext().rawContext.sampleRate;
    const r = yinPitch(tuner.buf, sr);
    return r ? { freq: r.freq, clarity: r.clarity, rms: r.rms, db: r.rms > 1e-8 ? 20 * Math.log10(r.rms) : -80 } : { freq: null, clarity: 0, rms: 0, db: -80 };
  }
  function tunerStop() {
    clearInterval(tuner.timer); tuner.timer = null;
    if (tuner.src) tuner.src.disconnect();
    if (tuner.stream) tuner.stream.getTracks().forEach((t) => t.stop());
    tuner.stream = tuner.src = tuner.an = null; tuner.hist = []; tuner.note = null;
    $('tunerRibbon').classList.remove('tn-live', 'tn-in');
    $('tunerNote').textContent = '–'; $('tunerConcert').textContent = ''; $('tunerCents').textContent = ''; $('tunerNeedle').style.left = '50%';
  }
  $('tunerOn').addEventListener('change', (e) => {
    tuner.on = e.target.checked; $('tunerRibbon').classList.toggle('tn-on', tuner.on);
    try { localStorage.setItem('saxStudio.tuner', tuner.on ? '1' : '0'); } catch (err) { /* private mode */ }
    if (tuner.on) tunerStart(); else { tunerStop(); tunerMsg('Off · tick the box to tune up (uses your microphone)'); }
  });
  // remembered as on: the microphone is only asked for once you click or press a key on the page
  try {
    if (localStorage.getItem('saxStudio.tuner') === '1') {
      $('tunerOn').checked = true; tuner.on = true; $('tunerRibbon').classList.add('tn-on');
      tunerMsg('Tuner on · click anywhere to start listening');
      const go = () => { window.removeEventListener('pointerdown', go, true); window.removeEventListener('keydown', go, true); if (tuner.on && !tuner.stream) tunerStart(); };
      window.addEventListener('pointerdown', go, true); window.addEventListener('keydown', go, true);
    }
  } catch (err) { /* no storage */ }

  // Settings → Sound & stave → "Smoother sound on tablets": saved at once, used the next time the app starts
  (function bindSmoothAudio() {
    const cb = $('smoothAudio'); if (!cb) return;
    const note = $('smoothNote'), btn = $('smoothRestart');
    cb.checked = SMOOTH;
    const sync = () => {
      const want = !!(SM && SM.on()), differs = want !== SMOOTH;
      if (btn) btn.hidden = !differs;
      if (note) note.textContent = differs ? 'Saved. It starts working when the app is restarted.'
        : SMOOTH ? 'On. Steadier on a slow tablet; keys you tap on the screen may answer a little later.'
        : 'Off. Turn it on if the sound crackles or the timing drags on a tablet.';
    };
    cb.addEventListener('change', () => { if (SM) SM.set(cb.checked); sync(); });
    if (btn) btn.addEventListener('click', () => { try { (window.top || window).location.reload(); } catch (e) { location.reload(); } });
    sync();
  })();

  // decoded audio held in memory, in bytes (32-bit float per sample): sax tones, piano, drums
  function memInfo() {
    const bytes = (b) => (b && b.length ? b.length * b.numberOfChannels * 4 : 0);
    const sum = (o) => Object.values(o || {}).reduce((a, b) => a + bytes(b && b.get ? b.get() : b), 0);
    const cnt = (o) => Object.keys(o || {}).length;
    const out = { smooth: SMOOTH, tones: {}, banks: {}, total: 0 };
    new Set([...Object.keys(trimmed), ...Object.keys(rawBufs)]).forEach((n) => {
      out.tones[n] = { n: cnt(trimmed[n]), trimmed: sum(trimmed[n]), raw: sum(rawBufs[n]) };
      out.total += out.tones[n].trimmed + out.tones[n].raw;
    });
    Object.keys(banks).forEach((n) => { out.banks[n] = { n: cnt(banks[n].bufs), bytes: sum(banks[n].bufs) }; out.total += out.banks[n].bytes; });
    return out;
  }

  // ---------- "Chords in this key" pop-up ----------
  const MIN_DIAT7 = [
    { st: 0, deg: 0, q: 'm7', rn: 'i' },
    { st: 2, deg: 1, q: 'm7b5', rn: 'ii\u00f8' },
    { st: 3, deg: 2, q: 'maj7', rn: '\u266dIII' },
    { st: 5, deg: 3, q: 'm7', rn: 'iv' },
    { st: 7, deg: 4, q: 'dom7', rn: 'V', harm: true },
    { st: 8, deg: 5, q: 'maj7', rn: '\u266dVI' },
    { st: 10, deg: 6, q: 'dom7', rn: '\u266dVII' },
  ];
  const MAJ_DIAT_RN = ['I', 'ii', 'iii', 'IV', 'V', 'vi', 'vii'];
  function isMinorPracticeKey(k) {
    return !!(k && (k.mode === 'minor' || k.mode === 'dorian' || k.mode === 'blues' || k.mode === 'minpent'));
  }
  function currentPracticeKey() {
    if (state.mode === 'prog') {
      const pk = progKeySp();
      if (pk) return pk;
    }
    if (state.mode === 'chords' && state.drill) {
      try {
        const sc = scoreCache && scoreCache.pages ? scoreCache : buildScore();
        const pg = sc && sc.pages && sc.pages[Math.min(state.drillPage || 0, sc.pages.length - 1)];
        if (pg && pg.key) return pg.key;
      } catch (e) {}
    }
    if (state.key && state.key.mode !== 'chrom' && state.key.mode !== 'dim' && state.key.mode !== 'whole') return state.key;
    const root = chordRootSp(state.chordRoot);
    const minor = /^(min|m7|m9|m6|mMaj7)$/.test(state.chordQual);
    return { letter: root.letter, acc: root.acc, mode: minor ? 'minor' : 'major' };
  }
  function keyDiatonic7ths(k) {
    if (!k) return [];
    if (isMinorPracticeKey(k)) {
      return MIN_DIAT7.map((row) => {
        const letter = mod(k.letter + row.deg, 7);
        const pc = mod(LETTER_PC[k.letter] + k.acc + row.st, 12);
        const root = { letter, acc: mod(pc - LETTER_PC[letter] + 6, 12) - 6 };
        return { root, q: row.q, rn: row.rn, harm: !!row.harm, deg: row.deg, key: k };
      });
    }
    const kk = { letter: k.letter, acc: k.acc, mode: 'major' };
    return [0, 1, 2, 3, 4, 5, 6].map((d) => Object.assign(degChord(kk, d, DIAT_Q[d]), { rn: MAJ_DIAT_RN[d], key: kk }));
  }
  function keyChordsHTML(k) {
    const E = (x) => String(x).replace(/&/g, '&amp;').replace(/</g, '&lt;');
    const minor = isMinorPracticeKey(k);
    const ck = concertKey(k);
    const wr = keyLabel({ letter: k.letter, acc: k.acc, mode: minor ? 'minor' : 'major' });
    const cr = keyLabel({ letter: ck.letter, acc: ck.acc, mode: minor ? 'minor' : 'major' });
    const rows = keyDiatonic7ths(k);
    const grid = rows.map((c, i) => {
      const sym = symbolOf(c.root, c.q);
      const notes = chordTones(c.root, c.q).slice(0, 4).map(spName).join(' ');
      const tag = c.harm ? ' <span class="kc-harm">(harmonic)</span>' : '';
      return '<button type="button" class="kc-row" data-i="' + i + '" title="Click to hear ' + E(sym) + ' on the piano">'
        + '<span class="kc-rn">' + E(c.rn) + tag + '</span>'
        + '<span class="kc-sym">' + E(sym) + '</span>'
        + '<span class="kc-notes">' + E(notes) + '</span>'
        + '<span class="kc-mini" data-i="' + i + '" aria-hidden="true"></span>'
        + '<span class="kc-play" aria-hidden="true">\u25b6</span>'
        + '</button>';
    }).join('');
    const note = minor
      ? 'In a minor key the V chord is usually played as a dominant 7 (taken from the harmonic minor), so it pulls strongly back to i. The other six are the natural-minor chords.'
      : 'Build a 7th chord on every note of the major scale and you always get this same pattern: I and IV are major 7, ii, iii and vi are minor 7, V is a dominant 7, and vii is half-diminished (m7\u266d5).';
    const openNote = (k.mode && k.mode !== 'major' && k.mode !== 'minor')
      ? '<p class="kc-note">The wheel is on ' + E(keyLabel(k)) + '. The chords below treat ' + E(tonicName(k)) + ' as a ' + (minor ? 'minor' : 'major') + ' tonic.</p>'
      : '';
    return '<h2 id="kcTitle">Chords in ' + E(wr) + ' <span class="kc-concert">concert ' + E(cr) + '</span></h2>'
      + '<p class="kc-lead">Written for tenor. The concert name is shown small. Click any chord to hear it.</p>'
      + openNote
      + (minor ? '<p class="kc-note">' + E(note) + '</p>' : '')
      + '<div class="kc-grid">' + grid + '</div>'
      + (minor ? '' : '<p class="kc-note">' + E(note) + '</p>')
      + '<h3>Why it matters</h3>'
      + '<div class="kc-why">'
      + '<p>These are the seven chords most tunes in this key use.</p>'
      + '<p>A ii\u2013V\u2013I, the most common jazz cadence, is just the 2nd, 5th and 1st of this family' + (minor ? ' (in a minor key that is ii\u00f8\u2013V7\u2013i).' : '.') + '</p>'
      + '<p>Learn them as a set and you will recognise them in almost any standard in this key.</p>'
      + '</div>'
      + '<p class="ch-foot">Press Esc or click outside to close.</p>';
  }
  // Root at midRoot so spellings (F♯, E♯, B♯, flats) land on the right staff octave.
  // This VexFlow build has addModifier, not the older addAccidental.
  function voicedKeyChord(c) {
    return clampVoicing(voiceChord(c.root, c.q, 0, midRoot(c)));
  }
  function drawKeyChordMini(el, c) {
    if (!el || !c || typeof VF === 'undefined') return;
    el.innerHTML = '';
    const v = voicedKeyChord(c);
    const keys = v.map((t) => LETTERS[t.letter].toLowerCase() + '/' + spellOct(t));
    try {
      const renderer = new VF.Renderer(el, VF.Renderer.Backends.SVG);
      renderer.resize(220, 70);
      const ctx = renderer.getContext();
      const stave = new VF.Stave(0, 0, 216);
      stave.addClef('treble').setContext(ctx).draw();
      const note = new VF.StaveNote({ clef: 'treble', keys, duration: 'w' });
      v.forEach((t, i) => {
        if (t.acc) note.addModifier(new VF.Accidental(ACC_VF[t.acc]), i);
      });
      VF.Formatter.FormatAndDraw(ctx, stave, [note]);
      const svg = el.querySelector('svg');
      if (svg && svg.getBBox) {
        const bb = svg.getBBox();
        if (bb.width && bb.height) {
          svg.setAttribute('viewBox', (bb.x - 2) + ' ' + (bb.y - 2) + ' ' + (bb.width + 4) + ' ' + (bb.height + 4));
          svg.setAttribute('width', '100%');
          svg.setAttribute('height', '100%');
          svg.style.width = '100%';
          svg.style.height = '100%';
          svg.removeAttribute('preserveAspectRatio');
          svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
        }
      }
    } catch (err) { console.warn('key-chord mini stave', err); }
  }
  let keyChordsCache = [];
  function previewKeyChord(c) {
    if (!c) return;
    const v = voicedKeyChord(c);
    const midis = v.map((t) => t.midi + TRANSPOSE); // piano is concert
    // Piano only — do not call loadTone() with no name (that tried to load "undefined").
    return loadBank('piano').then(async (bk) => {
      await ensureAudio();
      if (!bk || !bk.sampler) return { midis, played: 0 };
      const now = Tone.now() + 0.02;
      let played = 0;
      midis.forEach((m) => {
        try { bk.sampler.triggerAttackRelease(Tone.Frequency(m, 'midi').toNote(), 1.4, now, 0.7); played++; } catch (e) { console.warn(e); }
      });
      return { midis, played };
    });
  }
  function openKeyChordsHelp() {
    const dlg = $('keyChordsHelp'), body = $('keyChordsBody');
    if (!dlg || !body) return;
    const k = currentPracticeKey();
    keyChordsCache = keyDiatonic7ths(k);
    body.innerHTML = keyChordsHTML(k);
    if (dlg.showModal) { if (!dlg.open) dlg.showModal(); } else dlg.setAttribute('open', '');
    requestAnimationFrame(() => {
      body.querySelectorAll('.kc-mini').forEach((el) => {
        const i = +el.getAttribute('data-i');
        if (keyChordsCache[i]) drawKeyChordMini(el, keyChordsCache[i]);
      });
    });
  }
  (function bindKeyChordsHelp() {
    const dlg = $('keyChordsHelp'); if (!dlg) return;
    const open = (e) => { if (e) { e.preventDefault(); e.stopPropagation(); } openKeyChordsHelp(); };
    ['keyChordsBtn', 'keyChordsSideBtn'].forEach((id) => {
      const b = $(id); if (b) b.addEventListener('click', open);
    });
    const close = dlg.querySelector('.ch-close');
    if (close) close.addEventListener('click', () => dlg.close());
    dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
    dlg.addEventListener('click', (e) => {
      const row = e.target.closest && e.target.closest('.kc-row');
      if (!row || !dlg.contains(row)) return;
      const i = +row.getAttribute('data-i');
      dlg.querySelectorAll('.kc-row').forEach((r) => r.classList.toggle('playing', r === row));
      previewKeyChord(keyChordsCache[i]);
    });
  })();

  // ---------- chord help pop-up (drill 1) ----------
  (function () {
    const dlg = $('chordHelp'); if (!dlg) return;
    const open = () => { if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', ''); };
    $('chordHelpBtn').addEventListener('click', open);
  })();
  // "What's going on" pop-up for the chord drills: written fresh for the key on the stave each time it opens
  (function () {
    const dlg = $('progHelp'), btn = $('progHelpBtn'); if (!dlg || !btn) return;
    const openHelp = () => openTips(state.mode === 'chords' && !state.drill ? 'inv' : state.mode === 'prog' ? 'prog' : 'drill');
    btn.addEventListener('click', (e) => { e.stopPropagation(); openHelp(); });
    const why = $('progWhyBtn');
    if (why) why.addEventListener('click', (e) => { e.stopPropagation(); openHelp(); });
    const bindWhy = (id, which) => { const b = $(id); if (b && !b.dataset.bound) { b.dataset.bound = '1'; b.addEventListener('click', (e) => { e.stopPropagation(); openTips(which); }); } };
    bindWhy('scaleWhyBtn', 'scales');
    bindWhy('ionianWhyBtn', 'ionian');
    bindWhy('ltWhyBtn', 'longtones');
    bindWhy('wheelWhyBtn', 'wheel');
    dlg.querySelector('.ch-close').addEventListener('click', () => dlg.close());
    dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });   // click outside the card
  })();

  // hooks for automated testing
  window.__sax = {
    state, samplers, ready: readyPromise, noteOn, noteOff, loadTone, startPlayback, stopPlayback,
    applyKeyValue, setScaleKind, syncModeButtons, setPlayLabel, syncPatternPick, patternOverlay, syncThru, thruKeyList, refreshAll, MODE_INFO, keyChoice, rootPcOf, tonicName, tonicLabel, LOW, HIGH, TRANSPOSE, tunerEnsure, tunerSample, startOnInfo, startOnInfoFor, startOnPc, fillStartOn, setStartDeg, scaleDegrees, scaleTitle, MAJOR_MODE_CYCLE, ALTER_FROM_MAJOR, alterList, alterSubtitle, degreeAlterations,
    seqSecs: () => { try { return scaleSequence().all.length; } catch (e) { return 0; } },
    scaleSequence, endingSequence, stepsToNearestRoot, shouldHoldLast, applyHoldLast, vfBeats, segIndex, sameSeg, setPattern, alterList, concertKey, PATTERNS, RHYTHMS, exSpelling, keyLabel, writtenSpell, concertSpell, spelledName, sigText,
    zoneSlices: () => zoneSlices(scaleSequence().all), currentLoopSegs: () => currentLoopSegs(), loopClickEdit: (d) => loopClickEdit(d), loopCycle: (S, segs) => loopCycle(S, segs), zonesNow, setZone, zones: () => ({ ...state.zones }), makeIterator, loopRange,
    staveNotes: () => staveNoteEls, openTips, micHint, micNeedsSecure, scalesHelpHTML, ltHelpHTML, wheelHelpHTML, chordScaleTableHTML, wireRowList, repsSelectHTML, progRows: () => progRows, selectProgRow, playProgRow, playProgAll, moveProgRow, progPlayPlan, buildProgPlayScore, collectProgRows, progHelpHTML, invHelpHTML, progFormHTML, progRole, updateProgExplain, revealProgBar, markBar, chordFn, drawStats, buildScore, buildInvScore, buildMatrixScore, matrixPerms, setChordBoxAcc, patternBoxOf, coreTones, startChordKind, collectChordItems, selectedChordScore, buildCardPlayScore, renderChordBoard, selectChordRow, playChordCard, playChordAll, moveChordRow, currentPracticeKey, keyDiatonic7ths, openKeyChordsHelp, previewKeyChord, voicedKeyChord, memInfo, pruneBanks, pruneTones, smooth: () => SMOOTH, visualLag, audioContext: () => mainCtx.rawContext, drillText, tunerDetect: (buf, sr) => yinPitch(buf, sr), tunerStart: () => tunerStart(), chordTones, voiceChord, symbolOf, toConcertSp, spName, progChords, progKeySp, parseCustom, QUAL, PROGS7: PROGS, DRUMS, loadBank, banks, drumBeat, createScoreRun, scoreTest: (o) => scoreTest(o), applyMode, togglePlayback, timingTest, sampleOnsets, displayEvents, rhythmOf, startMetronome, stopMetronome, setTempo, setLoopPoint, isPlaying, playStateNow: () => playState, jumpToSeg: (ref) => !!(loop && loop.queueSegJump && (loop.queueSegJump(ref), true)),   // v34
    stopAtBar: () => !!(loop && loop.queueStop && (loop.queueStop(), true)),   // v34
    clearLoop, loopRange, scaleSpelling,
    setBeatAccents: (list) => setBeatAccents(list), beatAccents: () => state.beatAccents.slice(),   // v36
    tunerSample, tunerEnsure, tunerObj: () => tuner, audioCtx: () => Tone.getContext().rawContext,   // v39
  };
})();
