/**
 * ASTROVOX NG — Symphonic Space-Opera Adaptive Music Engine
 *
 * Original orchestral soundtrack synthesized in real time via Web Audio API,
 * inspired by classic golden-age space-opera scores (soaring brass French horns,
 * lush string swells, shimmering celesta/harp arpeggios, timpani, military snares,
 * and dramatic minor-key chromatic-mediant danger marches).
 *
 * Moods:
 *  - 'title'   : Heroic Space-Opera Overture (Bb Major / Mixolydian)
 *  - 'explore' : Twin-Suns Frontier & Planetary Wonder (D Dorian / F Major)
 *  - 'orbit'   : Deep-Space Cosmic Symphony (C Minor / Eb Major)
 *  - 'danger'  : High-Stakes Combat & Danger March (G Minor / Chromatic Mediants)
 */

export type MusicMood = 'title' | 'explore' | 'orbit' | 'danger' | 'silent';

interface NoteStep {
  /** Semitone MIDI note number, or null for rest */
  midi: number | null;
  /** Duration in 16th-note steps */
  len: number;
  /** Velocity 0..1 */
  vel?: number;
}

interface ChordEvent {
  /** 16th-note step index within loop (0..loopSteps-1) */
  step: number;
  notes: number[];
  /** Duration in 16th-note steps */
  len: number;
  vel?: number;
}

interface TrackDefinition {
  bpm: number;
  loopSteps: number; // number of 16th-note steps per full phrase
  brassMelody: Array<{ step: number; midi: number; len: number; vel: number }>;
  counterVoice: Array<{ step: number; midi: number; len: number; vel: number; kind: 'flute' | 'harp' | 'horn' }>;
  stringChords: ChordEvent[];
  bassOstinato: Array<{ step: number; midi: number; len: number; vel: number; staccato?: boolean }>;
  timpani: Array<{ step: number; midi: number; vel: number }>;
  snare: Array<{ step: number; vel: number; roll?: boolean }>;
  choirChords?: ChordEvent[];
}

function midiToHz(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

/** Convert sequential NoteStep[] into absolute step events */
function seqToEvents(
  steps: NoteStep[],
  defaultVel = 0.72,
): Array<{ step: number; midi: number; len: number; vel: number }> {
  const out: Array<{ step: number; midi: number; len: number; vel: number }> = [];
  let cursor = 0;
  for (const s of steps) {
    if (s.midi !== null) {
      out.push({ step: cursor, midi: s.midi, len: s.len, vel: s.vel ?? defaultVel });
    }
    cursor += s.len;
  }
  return out;
}

// ============================================================================
// 1. TITLE — "Abertura Galáctica" (Bb Major / Heroic Space-Opera Fanfare, 108 BPM, 64 steps = 4 bars)
//    Original heroic leaps of perfect 5ths & 4ths, Mixolydian flat-VII cadence (Ab -> Bb)
// ============================================================================
const TITLE_TRACK: TrackDefinition = {
  bpm: 108,
  loopSteps: 128, // 8 bars of 4/4 (16 steps/bar)
  brassMelody: seqToEvents(
    [
      // Bar 1-2: Heroic rising 5th fanfare (F4 -> Bb4 -> F5 -> Eb5 -> D5 -> C5 -> Bb4)
      { midi: 65, len: 4, vel: 0.78 },
      { midi: 70, len: 6, vel: 0.92 },
      { midi: 77, len: 6, vel: 0.96 },
      { midi: 75, len: 4, vel: 0.82 },
      { midi: 74, len: 4, vel: 0.84 },
      { midi: 72, len: 4, vel: 0.8 },
      { midi: 70, len: 4, vel: 0.86 },

      // Bar 3-4: Soaring Mixolydian lift (Ab4 -> C5 -> Eb5 -> F5 -> G5 -> F5)
      { midi: 68, len: 6, vel: 0.85 },
      { midi: 72, len: 2, vel: 0.78 },
      { midi: 75, len: 4, vel: 0.88 },
      { midi: 77, len: 4, vel: 0.92 },
      { midi: 79, len: 8, vel: 0.96 },
      { midi: 77, len: 6, vel: 0.84 },
      { midi: null, len: 2 },

      // Bar 5-6: Noble second theme (D5 -> F5 -> Bb5 -> A5 -> G5 -> F5 -> Eb5)
      { midi: 74, len: 4, vel: 0.82 },
      { midi: 77, len: 4, vel: 0.88 },
      { midi: 82, len: 8, vel: 0.95 },
      { midi: 81, len: 4, vel: 0.84 },
      { midi: 79, len: 4, vel: 0.82 },
      { midi: 77, len: 4, vel: 0.8 },
      { midi: 75, len: 4, vel: 0.78 },

      // Bar 7-8: Grand cosmic resolution (C5 -> D5 -> Eb5 -> F5 -> Bb4)
      { midi: 72, len: 4, vel: 0.8 },
      { midi: 74, len: 4, vel: 0.84 },
      { midi: 75, len: 4, vel: 0.88 },
      { midi: 77, len: 4, vel: 0.9 },
      { midi: 70, len: 12, vel: 0.92 },
      { midi: null, len: 4 },
    ],
    0.85,
  ),
  counterVoice: [
    // Shimmering harp arpeggios across the 8 bars
    ...[0, 4, 8, 12].map((s, i) => ({ step: s, midi: [58, 62, 65, 70][i], len: 6, vel: 0.48, kind: 'harp' as const })),
    ...[16, 20, 24, 28].map((s, i) => ({ step: s, midi: [55, 58, 62, 67][i], len: 6, vel: 0.46, kind: 'harp' as const })),
    ...[32, 36, 40, 44].map((s, i) => ({ step: s, midi: [56, 60, 63, 68][i], len: 6, vel: 0.5, kind: 'harp' as const })),
    ...[48, 52, 56, 60].map((s, i) => ({ step: s, midi: [53, 57, 60, 65][i], len: 6, vel: 0.48, kind: 'harp' as const })),
    ...[64, 68, 72, 76].map((s, i) => ({ step: s, midi: [58, 62, 65, 70][i], len: 6, vel: 0.5, kind: 'harp' as const })),
    ...[80, 84, 88, 92].map((s, i) => ({ step: s, midi: [51, 55, 58, 63][i], len: 6, vel: 0.48, kind: 'harp' as const })),
    ...[96, 100, 104, 108].map((s, i) => ({ step: s, midi: [53, 57, 60, 65][i], len: 6, vel: 0.5, kind: 'harp' as const })),
    ...[112, 116, 120, 124].map((s, i) => ({ step: s, midi: [58, 62, 65, 70][i], len: 8, vel: 0.52, kind: 'harp' as const })),
  ],
  stringChords: [
    { step: 0, notes: [46, 53, 58, 62], len: 16, vel: 0.56 }, // Bb major
    { step: 16, notes: [43, 50, 55, 58], len: 16, vel: 0.52 }, // Gm
    { step: 32, notes: [44, 51, 56, 60], len: 16, vel: 0.58 }, // Ab major (Mixolydian color!)
    { step: 48, notes: [41, 48, 53, 57], len: 16, vel: 0.54 }, // F major
    { step: 64, notes: [46, 53, 58, 62], len: 16, vel: 0.58 }, // Bb major
    { step: 80, notes: [39, 46, 51, 55], len: 16, vel: 0.55 }, // Eb major
    { step: 96, notes: [41, 48, 53, 60], len: 16, vel: 0.58 }, // Fsus / F
    { step: 112, notes: [46, 53, 58, 62], len: 16, vel: 0.6 }, // Bb major
  ],
  bassOstinato: [
    { step: 0, midi: 34, len: 12, vel: 0.65 },
    { step: 16, midi: 31, len: 12, vel: 0.6 },
    { step: 32, midi: 32, len: 12, vel: 0.65 },
    { step: 48, midi: 29, len: 12, vel: 0.6 },
    { step: 64, midi: 34, len: 12, vel: 0.66 },
    { step: 80, midi: 27, len: 12, vel: 0.62 },
    { step: 96, midi: 29, len: 12, vel: 0.65 },
    { step: 112, midi: 34, len: 14, vel: 0.68 },
  ],
  timpani: [
    { step: 0, midi: 34, vel: 0.72 },
    { step: 12, midi: 41, vel: 0.42 },
    { step: 32, midi: 32, vel: 0.68 },
    { step: 48, midi: 29, vel: 0.6 },
    { step: 64, midi: 34, vel: 0.75 },
    { step: 96, midi: 29, vel: 0.64 },
    { step: 108, midi: 29, vel: 0.48 },
    { step: 112, midi: 34, vel: 0.8 },
  ],
  snare: [
    { step: 14, vel: 0.22 },
    { step: 62, vel: 0.25 },
    { step: 110, vel: 0.28 },
  ],
};

// ============================================================================
// 2. EXPLORE — "Horizonte dos Sóis Gêmeos" (D Dorian / F Major, 78 BPM, 128 steps = 8 bars)
//    Soulful French horn gazing across alien horizons + warm strings + harp & flute
// ============================================================================
const EXPLORE_TRACK: TrackDefinition = {
  bpm: 78,
  loopSteps: 128,
  brassMelody: seqToEvents(
    [
      // Bar 1-2: Expressive French horn solo (A4 -> D5 -> E5 -> F5 -> G5 -> F5 -> E5 -> D5)
      { midi: 69, len: 4, vel: 0.68 },
      { midi: 74, len: 8, vel: 0.8 },
      { midi: 76, len: 4, vel: 0.74 },
      { midi: 77, len: 6, vel: 0.82 },
      { midi: 79, len: 2, vel: 0.76 },
      { midi: 77, len: 4, vel: 0.74 },
      { midi: 76, len: 4, vel: 0.7 },

      // Bar 3-4: Wistful Dorian leap (D5 -> A4 -> C5 -> G4 -> A4)
      { midi: 74, len: 8, vel: 0.76 },
      { midi: 69, len: 4, vel: 0.66 },
      { midi: 72, len: 4, vel: 0.72 },
      { midi: 67, len: 6, vel: 0.68 },
      { midi: 69, len: 8, vel: 0.74 },
      { midi: null, len: 2 },

      // Bar 5-6: Hopeful sunrise lift into F major / G major (A4 -> C5 -> F5 -> E5 -> D5 -> B4 -> C5)
      { midi: 69, len: 4, vel: 0.72 },
      { midi: 72, len: 4, vel: 0.76 },
      { midi: 77, len: 8, vel: 0.86 },
      { midi: 76, len: 4, vel: 0.78 },
      { midi: 74, len: 4, vel: 0.76 },
      { midi: 71, len: 4, vel: 0.74 }, // Dorian natural 6th (B natural)!
      { midi: 72, len: 4, vel: 0.78 },

      // Bar 7-8: Peaceful horizon cadence (E5 -> D5 -> C5 -> A4 -> D4)
      { midi: 76, len: 6, vel: 0.8 },
      { midi: 74, len: 4, vel: 0.76 },
      { midi: 72, len: 6, vel: 0.72 },
      { midi: 69, len: 6, vel: 0.66 },
      { midi: 62, len: 8, vel: 0.64 },
      { midi: null, len: 2 },
    ],
    0.74,
  ),
  counterVoice: [
    // Gentle celestial harp pulse + airy flute echo
    ...[0, 4, 8, 12].map((s, i) => ({ step: s, midi: [50, 57, 62, 65][i], len: 8, vel: 0.4, kind: 'harp' as const })),
    ...[16, 20, 24, 28].map((s, i) => ({ step: s, midi: [48, 55, 60, 64][i], len: 8, vel: 0.38, kind: 'harp' as const })),
    { step: 26, midi: 81, len: 6, vel: 0.42, kind: 'flute' },
    ...[32, 36, 40, 44].map((s, i) => ({ step: s, midi: [46, 53, 58, 62][i], len: 8, vel: 0.4, kind: 'harp' as const })),
    ...[48, 52, 56, 60].map((s, i) => ({ step: s, midi: [45, 52, 57, 60][i], len: 8, vel: 0.38, kind: 'harp' as const })),
    { step: 58, midi: 79, len: 6, vel: 0.42, kind: 'flute' },
    ...[64, 68, 72, 76].map((s, i) => ({ step: s, midi: [53, 57, 60, 65][i], len: 8, vel: 0.42, kind: 'harp' as const })),
    ...[80, 84, 88, 92].map((s, i) => ({ step: s, midi: [55, 59, 62, 67][i], len: 8, vel: 0.44, kind: 'harp' as const })),
    { step: 88, midi: 83, len: 6, vel: 0.44, kind: 'flute' },
    ...[96, 100, 104, 108].map((s, i) => ({ step: s, midi: [48, 55, 60, 64][i], len: 8, vel: 0.4, kind: 'harp' as const })),
    ...[112, 116, 120, 124].map((s, i) => ({ step: s, midi: [50, 57, 62, 66][i], len: 10, vel: 0.42, kind: 'harp' as const })),
  ],
  stringChords: [
    { step: 0, notes: [50, 57, 62, 65], len: 16, vel: 0.48 }, // Dm
    { step: 16, notes: [48, 55, 60, 64], len: 16, vel: 0.46 }, // C
    { step: 32, notes: [46, 53, 58, 62], len: 16, vel: 0.46 }, // Bb
    { step: 48, notes: [45, 52, 57, 60], len: 16, vel: 0.45 }, // Am
    { step: 64, notes: [41, 48, 53, 57], len: 16, vel: 0.5 }, // F
    { step: 80, notes: [43, 50, 55, 59], len: 16, vel: 0.52 }, // G (Dorian bright lift!)
    { step: 96, notes: [48, 55, 60, 64], len: 16, vel: 0.48 }, // C
    { step: 112, notes: [50, 57, 62, 65], len: 16, vel: 0.48 }, // Dm
  ],
  bassOstinato: [
    { step: 0, midi: 38, len: 14, vel: 0.5 },
    { step: 16, midi: 36, len: 14, vel: 0.48 },
    { step: 32, midi: 34, len: 14, vel: 0.48 },
    { step: 48, midi: 33, len: 14, vel: 0.46 },
    { step: 64, midi: 29, len: 14, vel: 0.52 },
    { step: 80, midi: 31, len: 14, vel: 0.52 },
    { step: 96, midi: 36, len: 14, vel: 0.48 },
    { step: 112, midi: 38, len: 14, vel: 0.5 },
  ],
  timpani: [
    { step: 0, midi: 38, vel: 0.44 },
    { step: 64, midi: 29, vel: 0.48 },
    { step: 80, midi: 31, vel: 0.45 },
    { step: 112, midi: 38, vel: 0.46 },
  ],
  snare: [],
};

// ============================================================================
// 3. ORBIT — "Nebulosa de Polaris" (Deep-Space Cosmic Symphony, C Minor / Ab Major, 68 BPM)
//    Vast zero-G string pads, distant mysterious brass, and starry harp glints
// ============================================================================
const ORBIT_TRACK: TrackDefinition = {
  bpm: 68,
  loopSteps: 128,
  brassMelody: seqToEvents(
    [
      // Slow majestic cosmic horn theme
      { midi: null, len: 4 },
      { midi: 60, len: 8, vel: 0.65 }, // C4
      { midi: 67, len: 12, vel: 0.76 }, // G4
      { midi: 68, len: 8, vel: 0.72 }, // Ab4

      { midi: 63, len: 8, vel: 0.7 }, // Eb4
      { midi: 65, len: 8, vel: 0.74 }, // F4
      { midi: 67, len: 12, vel: 0.76 }, // G4
      { midi: null, len: 4 },

      { midi: 72, len: 10, vel: 0.8 }, // C5
      { midi: 70, len: 6, vel: 0.74 }, // Bb4
      { midi: 68, len: 8, vel: 0.72 }, // Ab4
      { midi: 67, len: 8, vel: 0.7 }, // G4

      { midi: 65, len: 8, vel: 0.68 }, // F4
      { midi: 63, len: 8, vel: 0.66 }, // Eb4
      { midi: 62, len: 6, vel: 0.64 }, // D4
      { midi: 60, len: 10, vel: 0.68 }, // C4
    ],
    0.7,
  ),
  counterVoice: [
    // Starlight celesta/harp twinkles
    { step: 0, midi: 72, len: 10, vel: 0.36, kind: 'harp' },
    { step: 8, midi: 79, len: 10, vel: 0.38, kind: 'harp' },
    { step: 20, midi: 75, len: 10, vel: 0.36, kind: 'harp' },
    { step: 32, midi: 80, len: 10, vel: 0.4, kind: 'harp' },
    { step: 44, midi: 75, len: 10, vel: 0.36, kind: 'harp' },
    { step: 56, midi: 79, len: 10, vel: 0.38, kind: 'flute' },
    { step: 64, midi: 84, len: 10, vel: 0.4, kind: 'harp' },
    { step: 76, midi: 79, len: 10, vel: 0.38, kind: 'harp' },
    { step: 92, midi: 77, len: 10, vel: 0.36, kind: 'flute' },
    { step: 108, midi: 74, len: 10, vel: 0.34, kind: 'harp' },
    { step: 118, midi: 72, len: 10, vel: 0.36, kind: 'harp' },
  ],
  stringChords: [
    { step: 0, notes: [48, 55, 60, 63], len: 32, vel: 0.5 }, // Cm
    { step: 32, notes: [44, 51, 56, 60], len: 32, vel: 0.52 }, // Ab major
    { step: 64, notes: [41, 48, 53, 56], len: 32, vel: 0.5 }, // Fm
    { step: 96, notes: [43, 50, 55, 59], len: 16, vel: 0.48 }, // G
    { step: 112, notes: [48, 55, 60, 63], len: 16, vel: 0.5 }, // Cm
  ],
  bassOstinato: [
    { step: 0, midi: 36, len: 28, vel: 0.48 },
    { step: 32, midi: 32, len: 28, vel: 0.5 },
    { step: 64, midi: 29, len: 28, vel: 0.48 },
    { step: 96, midi: 31, len: 14, vel: 0.46 },
    { step: 112, midi: 36, len: 14, vel: 0.48 },
  ],
  timpani: [
    { step: 0, midi: 36, vel: 0.38 },
    { step: 32, midi: 32, vel: 0.4 },
    { step: 64, midi: 29, vel: 0.38 },
    { step: 96, midi: 31, vel: 0.42 },
  ],
  snare: [],
};

// ============================================================================
// 4. DANGER / COMBAT — "Assalto Imperial" (G Minor + Chromatic Mediants, 132 BPM, 64 steps = 4 bars)
//    Relentless Imperial brass march + staccato low strings + military snare + dramatic choir!
// ============================================================================
const DANGER_TRACK: TrackDefinition = {
  bpm: 132,
  loopSteps: 64,
  brassMelody: seqToEvents(
    [
      // Bar 1: Heavy ominous brass march in G minor (G4 - G4 - G4 - Eb4 -> Bb4)
      { midi: 67, len: 4, vel: 0.94 },
      { midi: 67, len: 4, vel: 0.92 },
      { midi: 63, len: 3, vel: 0.88 },
      { midi: 70, len: 1, vel: 0.82 },
      { midi: 67, len: 4, vel: 0.96 },

      // Bar 2: Dark chromatic mediant surge (Ebm -> G -> F#dim tension: Gb4 - Bb4 - Db5 - C5 -> A4)
      { midi: 66, len: 4, vel: 0.9 },
      { midi: 70, len: 4, vel: 0.92 },
      { midi: 73, len: 4, vel: 0.95 },
      { midi: 72, len: 2, vel: 0.88 },
      { midi: 69, len: 2, vel: 0.86 },

      // Bar 3: Duel-style urgent high brass call (D5 -> Eb5 -> D5 -> C5 -> Bb4 -> A4)
      { midi: 74, len: 4, vel: 0.96 },
      { midi: 75, len: 2, vel: 0.9 },
      { midi: 74, len: 2, vel: 0.88 },
      { midi: 72, len: 4, vel: 0.92 },
      { midi: 70, len: 2, vel: 0.88 },
      { midi: 69, len: 2, vel: 0.86 },

      // Bar 4: Menacing Phrygian turnaround (G4 - Ab4 - G4 - F#4 - D4)
      { midi: 67, len: 4, vel: 0.95 },
      { midi: 68, len: 3, vel: 0.92 },
      { midi: 67, len: 1, vel: 0.86 },
      { midi: 66, len: 4, vel: 0.94 },
      { midi: 62, len: 4, vel: 0.92 },
    ],
    0.92,
  ),
  counterVoice: [
    // Urgent high horn / string counter-stabs
    { step: 0, midi: 79, len: 2, vel: 0.62, kind: 'horn' },
    { step: 8, midi: 75, len: 2, vel: 0.6, kind: 'horn' },
    { step: 16, midi: 78, len: 2, vel: 0.62, kind: 'horn' },
    { step: 24, midi: 81, len: 2, vel: 0.65, kind: 'horn' },
    { step: 32, midi: 86, len: 4, vel: 0.7, kind: 'horn' },
    { step: 40, midi: 84, len: 4, vel: 0.66, kind: 'horn' },
    { step: 48, midi: 79, len: 4, vel: 0.68, kind: 'horn' },
    { step: 56, midi: 78, len: 4, vel: 0.72, kind: 'horn' },
  ],
  stringChords: [
    { step: 0, notes: [43, 50, 55, 58], len: 16, vel: 0.62 }, // Gm
    { step: 16, notes: [39, 46, 51, 54], len: 16, vel: 0.64 }, // Ebm (iconic space-opera villain chromatic mediant!)
    { step: 32, notes: [48, 55, 60, 63], len: 16, vel: 0.62 }, // Cm
    { step: 48, notes: [38, 45, 50, 54], len: 16, vel: 0.68 }, // D major (dominant tension)
  ],
  choirChords: [
    { step: 0, notes: [55, 62, 67], len: 16, vel: 0.42 },
    { step: 16, notes: [54, 58, 63], len: 16, vel: 0.48 },
    { step: 32, notes: [60, 63, 67], len: 16, vel: 0.46 },
    { step: 48, notes: [54, 62, 66], len: 16, vel: 0.54 },
  ],
  // Driving 8th-note staccato low cello/contrabass ostinato
  bassOstinato: Array.from({ length: 32 }, (_, idx) => {
    const step = idx * 2;
    const bar = Math.floor(step / 16);
    const root = bar === 0 ? 31 : bar === 1 ? 27 : bar === 2 ? 36 : 26; // G1, Eb1, C2, D1
    const fifth = root + 7;
    const accent = idx % 4 === 0 ? 0.82 : idx % 2 === 0 ? 0.68 : 0.56;
    return {
      step,
      midi: idx % 4 === 3 ? fifth : root,
      len: 2,
      vel: accent,
      staccato: true,
    };
  }),
  // Relentless timpani war drums
  timpani: [
    { step: 0, midi: 31, vel: 0.92 },
    { step: 4, midi: 31, vel: 0.78 },
    { step: 8, midi: 31, vel: 0.86 },
    { step: 12, midi: 38, vel: 0.72 },
    { step: 16, midi: 27, vel: 0.94 },
    { step: 20, midi: 27, vel: 0.78 },
    { step: 24, midi: 34, vel: 0.86 },
    { step: 28, midi: 27, vel: 0.76 },
    { step: 32, midi: 36, vel: 0.9 },
    { step: 36, midi: 36, vel: 0.76 },
    { step: 40, midi: 31, vel: 0.84 },
    { step: 44, midi: 36, vel: 0.74 },
    { step: 48, midi: 26, vel: 0.95 },
    { step: 52, midi: 26, vel: 0.82 },
    { step: 56, midi: 33, vel: 0.88 },
    { step: 60, midi: 26, vel: 0.88 },
    { step: 62, midi: 26, vel: 0.76 },
  ],
  // Crisp military snare march pattern
  snare: [
    { step: 2, vel: 0.34 },
    { step: 4, vel: 0.52 },
    { step: 10, vel: 0.38 },
    { step: 12, vel: 0.55 },
    { step: 14, vel: 0.44, roll: true },
    { step: 18, vel: 0.34 },
    { step: 20, vel: 0.54 },
    { step: 26, vel: 0.38 },
    { step: 28, vel: 0.56 },
    { step: 30, vel: 0.46, roll: true },
    { step: 34, vel: 0.36 },
    { step: 36, vel: 0.55 },
    { step: 42, vel: 0.4 },
    { step: 44, vel: 0.58 },
    { step: 46, vel: 0.48, roll: true },
    { step: 50, vel: 0.38 },
    { step: 52, vel: 0.58 },
    { step: 56, vel: 0.54 },
    { step: 58, vel: 0.46 },
    { step: 60, vel: 0.64 },
    { step: 62, vel: 0.6, roll: true },
  ],
};

const TRACKS: Record<Exclude<MusicMood, 'silent'>, TrackDefinition> = {
  title: TITLE_TRACK,
  explore: EXPLORE_TRACK,
  orbit: ORBIT_TRACK,
  danger: DANGER_TRACK,
};

export class SymphonicMusicEngine {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private masterGain: GainNode | null = null;
  private dryGain: GainNode | null = null;
  private wetGain: GainNode | null = null;
  private moodBus: GainNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;

  private mood: MusicMood = 'silent';
  private enabled = true;
  private muted = false;
  private pausedDuck = false;
  private volume = 0.62; // 0..1 user music volume

  private schedulerTimer: number | null = null;
  private stepIndex = 0;
  private nextStepTime = 0;
  private started = false;

  public attach(ctx: AudioContext, noiseBuffer: AudioBuffer | null, outputNode?: AudioNode | null) {
    if (this.ctx === ctx && this.masterGain) return;
    this.ctx = ctx;
    this.noiseBuffer = noiseBuffer;

    // Warm orchestral hall chain: moodBus -> (dry + hall reverb) -> compressor -> masterGain -> outputNode
    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -16;
    compressor.knee.value = 18;
    compressor.ratio.value = 3.2;
    compressor.attack.value = 0.012;
    compressor.release.value = 0.22;

    const masterGain = ctx.createGain();
    masterGain.gain.value = 0;

    const dryGain = ctx.createGain();
    dryGain.gain.value = 0.78;

    const wetGain = ctx.createGain();
    wetGain.gain.value = 0.34;

    const convolver = ctx.createConvolver();
    convolver.buffer = this.createConcertHallIR(ctx, 2.0, 2.7);

    const reverbInput = ctx.createGain();
    reverbInput.gain.value = 1;
    reverbInput.connect(convolver);
    convolver.connect(wetGain);

    const moodBus = ctx.createGain();
    moodBus.gain.value = 1;
    moodBus.connect(dryGain);
    moodBus.connect(reverbInput);

    dryGain.connect(compressor);
    wetGain.connect(compressor);
    compressor.connect(masterGain);
    masterGain.connect(outputNode ?? ctx.destination);

    this.compressor = compressor;
    this.masterGain = masterGain;
    this.dryGain = dryGain;
    this.wetGain = wetGain;
    this.reverbInput = reverbInput;
    this.moodBus = moodBus;

    this.applyMasterVolume(0.3);
    this.startScheduler();
  }

  private createConcertHallIR(ctx: AudioContext, durationSec: number, decay: number): AudioBuffer {
    const length = Math.floor(ctx.sampleRate * durationSec);
    const buffer = ctx.createBuffer(2, length, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = buffer.getChannelData(ch);
      let lp = 0;
      for (let i = 0; i < length; i++) {
        const env = Math.pow(1 - i / length, decay);
        const white = Math.random() * 2 - 1;
        // Soft low-pass smoothing so hall reverb sounds warm and orchestral, not metallic
        lp = lp * 0.72 + white * 0.28;
        data[i] = lp * env;
      }
    }
    return buffer;
  }

  public setEnabled(enabled: boolean) {
    this.enabled = enabled;
    this.applyMasterVolume(0.25);
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  public setMuted(muted: boolean) {
    this.muted = muted;
    this.applyMasterVolume(0.08);
  }

  public setVolume(vol: number) {
    this.volume = Math.max(0, Math.min(1, vol));
    this.applyMasterVolume(0.12);
  }

  public getVolume(): number {
    return this.volume;
  }

  public getMood(): MusicMood {
    return this.mood;
  }

  public setState(nextMood: MusicMood, pausedDuck = false) {
    const moodChanged = nextMood !== this.mood;
    const duckChanged = pausedDuck !== this.pausedDuck;
    this.pausedDuck = pausedDuck;

    if (moodChanged) {
      const prevMood = this.mood;
      this.mood = nextMood;

      if (this.ctx && this.moodBus) {
        const now = this.ctx.currentTime;
        const fastTransition = nextMood === 'danger';
        const fadeOut = fastTransition ? 0.16 : 0.75;

        // Smoothly crossfade old mood bus out and swap in a fresh bus so lingering chords don't clash
        const oldBus = this.moodBus;
        oldBus.gain.cancelScheduledValues(now);
        oldBus.gain.setValueAtTime(oldBus.gain.value, now);
        oldBus.gain.linearRampToValueAtTime(0.0001, now + fadeOut);
        window.setTimeout(() => {
          try {
            oldBus.disconnect();
          } catch {
            // ignore
          }
        }, Math.ceil((fadeOut + 0.15) * 1000));

        const freshBus = this.ctx.createGain();
        freshBus.gain.setValueAtTime(0.0001, now);
        freshBus.gain.linearRampToValueAtTime(1, now + (fastTransition ? 0.22 : 1.1));
        if (this.dryGain) freshBus.connect(this.dryGain);
        if (this.reverbInput) freshBus.connect(this.reverbInput);
        this.moodBus = freshBus;

        // Reset phrase to step 0 on mood shift so the theme starts dramatically on beat 1!
        this.stepIndex = 0;
        this.nextStepTime = now + (fastTransition ? 0.08 : 0.25);

        if (nextMood === 'danger' && prevMood !== 'danger' && prevMood !== 'silent') {
          this.playDangerStinger(now + 0.02);
        }
      } else {
        this.stepIndex = 0;
      }
      this.applyMasterVolume(nextMood === 'danger' ? 0.18 : 0.65);
    } else if (duckChanged) {
      this.applyMasterVolume(0.25);
    }
  }

  private reverbInput: GainNode | null = null;

  private applyMasterVolume(rampSec: number) {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const active = this.enabled && !this.muted && this.mood !== 'silent';
    const duckMult = this.pausedDuck ? 0.34 : 1.0;
    const moodGain = this.mood === 'danger' ? 0.3 : this.mood === 'title' ? 0.27 : 0.23;
    const target = active ? this.volume * moodGain * duckMult : 0.0001;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setTargetAtTime(target, now, Math.max(0.03, rampSec * 0.45));
  }

  private startScheduler() {
    if (this.started) return;
    this.started = true;
    if (this.ctx) {
      this.nextStepTime = this.ctx.currentTime + 0.15;
    }
    this.schedulerTimer = window.setInterval(() => this.tickScheduler(), 45);
  }

  private tickScheduler() {
    if (!this.ctx || !this.moodBus || this.ctx.state !== 'running') return;
    if (!this.enabled || this.muted || this.mood === 'silent') {
      this.nextStepTime = this.ctx.currentTime + 0.1;
      return;
    }

    const track = TRACKS[this.mood];
    if (!track) return;

    const stepDur = 60 / track.bpm / 4; // 16th note duration in seconds
    const lookAhead = 0.2;

    if (this.nextStepTime < this.ctx.currentTime - 0.5) {
      this.nextStepTime = this.ctx.currentTime + 0.06;
    }

    while (this.nextStepTime < this.ctx.currentTime + lookAhead) {
      this.scheduleStep(track, this.stepIndex, this.nextStepTime, stepDur);
      this.stepIndex = (this.stepIndex + 1) % track.loopSteps;
      this.nextStepTime += stepDur;
    }
  }

  private scheduleStep(track: TrackDefinition, step: number, time: number, stepDur: number) {
    if (!this.ctx || !this.moodBus) return;
    const bus = this.moodBus;

    for (const ev of track.brassMelody) {
      if (ev.step === step) {
        this.playBrass(bus, midiToHz(ev.midi), time, ev.len * stepDur, ev.vel * 0.46, this.mood === 'danger');
      }
    }

    for (const ev of track.counterVoice) {
      if (ev.step === step) {
        if (ev.kind === 'harp') {
          this.playHarp(bus, midiToHz(ev.midi), time, ev.len * stepDur, ev.vel * 0.34);
        } else if (ev.kind === 'flute') {
          this.playFlute(bus, midiToHz(ev.midi), time, ev.len * stepDur, ev.vel * 0.3);
        } else {
          this.playBrass(bus, midiToHz(ev.midi), time, ev.len * stepDur, ev.vel * 0.28, true);
        }
      }
    }

    for (const ch of track.stringChords) {
      if (ch.step === step) {
        this.playStringChord(bus, ch.notes.map(midiToHz), time, ch.len * stepDur, (ch.vel ?? 0.5) * 0.22);
      }
    }

    if (track.choirChords) {
      for (const ch of track.choirChords) {
        if (ch.step === step) {
          this.playChoirChord(bus, ch.notes.map(midiToHz), time, ch.len * stepDur, (ch.vel ?? 0.45) * 0.22);
        }
      }
    }

    for (const b of track.bassOstinato) {
      if (b.step === step) {
        this.playLowBass(bus, midiToHz(b.midi), time, b.len * stepDur, b.vel * 0.42, Boolean(b.staccato));
      }
    }

    for (const t of track.timpani) {
      if (t.step === step) {
        this.playTimpani(bus, midiToHz(t.midi), time, t.vel * 0.56);
      }
    }

    for (const s of track.snare) {
      if (s.step === step) {
        this.playMilitarySnare(bus, time, s.vel * 0.34, Boolean(s.roll), stepDur);
      }
    }
  }

  /** Dramatic low-brass + timpani impact stinger when entering Danger / Under Attack! */
  private playDangerStinger(time: number) {
    if (!this.ctx || !this.moodBus) return;
    const bus = this.moodBus;
    this.playTimpani(bus, midiToHz(31), time, 0.72);
    this.playBrass(bus, midiToHz(43), time, 0.55, 0.42, true);
    this.playBrass(bus, midiToHz(50), time, 0.55, 0.36, true);
    this.playBrass(bus, midiToHz(58), time + 0.04, 0.52, 0.34, true);
    this.playMilitarySnare(bus, time, 0.32, true, 0.11);
  }

  /** Warm cinematic French horn / symphonic brass section */
  private playBrass(
    dest: AudioNode,
    freq: number,
    time: number,
    dur: number,
    amp: number,
    aggressive: boolean,
  ) {
    if (!this.ctx) return;
    const ctx = this.ctx;
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const sub = ctx.createOscillator();
    osc1.type = 'sawtooth';
    osc2.type = 'sawtooth';
    sub.type = 'triangle';

    osc1.frequency.setValueAtTime(freq, time);
    osc2.frequency.setValueAtTime(freq * 1.0045, time); // subtle orchestral ensemble chorus
    sub.frequency.setValueAtTime(freq * 0.5, time);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.Q.value = aggressive ? 2.2 : 1.4;
    const baseCut = aggressive ? Math.min(2600, freq * 3.8) : Math.min(1850, freq * 2.8);
    const attack = aggressive ? 0.045 : 0.11;
    filter.frequency.setValueAtTime(Math.max(240, freq * 0.9), time);
    filter.frequency.linearRampToValueAtTime(baseCut, time + attack + 0.08);
    filter.frequency.exponentialRampToValueAtTime(Math.max(320, baseCut * 0.62), time + dur + 0.08);

    const gain = ctx.createGain();
    const release = aggressive ? 0.16 : 0.28;
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(amp, time + attack);
    gain.gain.setValueAtTime(amp * 0.86, time + Math.max(attack + 0.02, dur - 0.05));
    gain.gain.exponentialRampToValueAtTime(0.0001, time + dur + release);

    const subGain = ctx.createGain();
    subGain.gain.value = 0.28;

    osc1.connect(filter);
    osc2.connect(filter);
    sub.connect(subGain);
    subGain.connect(filter);
    filter.connect(gain);
    gain.connect(dest);

    osc1.start(time);
    osc2.start(time);
    sub.start(time);
    const stopAt = time + dur + release + 0.04;
    osc1.stop(stopAt);
    osc2.stop(stopAt);
    sub.stop(stopAt);
  }

  /** Lush symphonic string pad chord */
  private playStringChord(
    dest: AudioNode,
    freqs: number[],
    time: number,
    dur: number,
    ampPerVoice: number,
  ) {
    if (!this.ctx) return;
    const ctx = this.ctx;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1350, time);
    filter.Q.value = 0.7;

    const gain = ctx.createGain();
    const attack = Math.min(0.45, dur * 0.35);
    const release = 0.55;
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(ampPerVoice, time + attack);
    gain.gain.setValueAtTime(ampPerVoice * 0.9, time + Math.max(attack, dur - 0.08));
    gain.gain.exponentialRampToValueAtTime(0.0001, time + dur + release);

    filter.connect(gain);
    gain.connect(dest);

    const stopAt = time + dur + release + 0.05;
    for (const f of freqs) {
      const oA = ctx.createOscillator();
      const oB = ctx.createOscillator();
      oA.type = 'sawtooth';
      oB.type = 'triangle';
      oA.frequency.setValueAtTime(f * 0.997, time);
      oB.frequency.setValueAtTime(f * 1.003, time);
      oA.connect(filter);
      oB.connect(filter);
      oA.start(time);
      oB.start(time);
      oA.stop(stopAt);
      oB.stop(stopAt);
    }
  }

  /** Dramatic space-opera choir formant pad (used during high-stakes combat) */
  private playChoirChord(
    dest: AudioNode,
    freqs: number[],
    time: number,
    dur: number,
    amp: number,
  ) {
    if (!this.ctx) return;
    const ctx = this.ctx;
    const formant1 = ctx.createBiquadFilter();
    formant1.type = 'bandpass';
    formant1.frequency.value = 680;
    formant1.Q.value = 3.2;

    const formant2 = ctx.createBiquadFilter();
    formant2.type = 'bandpass';
    formant2.frequency.value = 1180;
    formant2.Q.value = 3.8;

    const gain = ctx.createGain();
    const attack = Math.min(0.32, dur * 0.3);
    const release = 0.42;
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(amp, time + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + dur + release);

    formant1.connect(gain);
    formant2.connect(gain);
    gain.connect(dest);

    const stopAt = time + dur + release + 0.05;
    for (const f of freqs) {
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(f, time);
      osc.connect(formant1);
      osc.connect(formant2);
      osc.start(time);
      osc.stop(stopAt);
    }
  }

  /** Low cellos / contrabass (smooth pedal or urgent combat staccato ostinato) */
  private playLowBass(
    dest: AudioNode,
    freq: number,
    time: number,
    dur: number,
    amp: number,
    staccato: boolean,
  ) {
    if (!this.ctx) return;
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    const sub = ctx.createOscillator();
    osc.type = 'sawtooth';
    sub.type = 'sine';
    osc.frequency.setValueAtTime(freq, time);
    sub.frequency.setValueAtTime(freq, time);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(staccato ? 520 : 320, time);
    filter.Q.value = staccato ? 1.8 : 0.8;

    const gain = ctx.createGain();
    const effectiveDur = staccato ? Math.min(dur * 0.72, 0.16) : dur;
    const attack = staccato ? 0.012 : 0.12;
    const release = staccato ? 0.06 : 0.32;
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(amp, time + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + effectiveDur + release);

    osc.connect(filter);
    sub.connect(filter);
    filter.connect(gain);
    gain.connect(dest);

    const stopAt = time + effectiveDur + release + 0.03;
    osc.start(time);
    sub.start(time);
    osc.stop(stopAt);
    sub.stop(stopAt);
  }

  /** Shimmering orchestral harp / celesta pluck */
  private playHarp(dest: AudioNode, freq: number, time: number, dur: number, amp: number) {
    if (!this.ctx) return;
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    const over = ctx.createOscillator();
    osc.type = 'triangle';
    over.type = 'sine';
    osc.frequency.setValueAtTime(freq, time);
    over.frequency.setValueAtTime(freq * 2, time);

    const overGain = ctx.createGain();
    overGain.gain.value = 0.22;

    const gain = ctx.createGain();
    const decay = Math.max(0.45, Math.min(1.6, dur));
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(amp, time + 0.014);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + decay);

    osc.connect(gain);
    over.connect(overGain);
    overGain.connect(gain);
    gain.connect(dest);

    osc.start(time);
    over.start(time);
    osc.stop(time + decay + 0.03);
    over.stop(time + decay + 0.03);
  }

  /** Airy symphonic flute counter-melody */
  private playFlute(dest: AudioNode, freq: number, time: number, dur: number, amp: number) {
    if (!this.ctx) return;
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, time);

    // Subtle vibrato
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.value = 5.2;
    lfoGain.gain.value = freq * 0.008;
    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(amp, time + 0.14);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + dur + 0.25);

    osc.connect(gain);
    gain.connect(dest);

    const stopAt = time + dur + 0.28;
    osc.start(time);
    lfo.start(time);
    osc.stop(stopAt);
    lfo.stop(stopAt);
  }

  /** Orchestral pitched kettle drum (Timpani) */
  private playTimpani(dest: AudioNode, freq: number, time: number, amp: number) {
    if (!this.ctx) return;
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq * 1.48, time);
    osc.frequency.exponentialRampToValueAtTime(freq, time + 0.085);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(amp, time + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.58);

    osc.connect(gain);
    gain.connect(dest);
    osc.start(time);
    osc.stop(time + 0.62);
  }

  /** Tight military marching snare (single tap or 3-stroke ruff/roll) */
  private playMilitarySnare(
    dest: AudioNode,
    time: number,
    amp: number,
    roll: boolean,
    stepDur: number,
  ) {
    if (!this.ctx || !this.noiseBuffer) return;
    const hits = roll ? [0, stepDur * 0.34, stepDur * 0.68] : [0];
    hits.forEach((offset, idx) => {
      if (!this.ctx || !this.noiseBuffer) return;
      const t = time + offset;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 1850;
      filter.Q.value = 1.3;

      const gain = this.ctx.createGain();
      const v = roll ? amp * (0.55 + idx * 0.22) : amp;
      gain.gain.setValueAtTime(v, t);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.085);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(dest);
      src.start(t);
      src.stop(t + 0.095);
    });
  }

  public dispose() {
    if (this.schedulerTimer !== null) {
      window.clearInterval(this.schedulerTimer);
      this.schedulerTimer = null;
    }
    this.started = false;
    this.ctx = null;
    this.masterGain = null;
    this.dryGain = null;
    this.wetGain = null;
    this.moodBus = null;
    this.reverbInput = null;
    this.compressor = null;
  }
}
