{
  midi: 60,           // Altura MIDI (0–127)
  startBeat: 0,       // Posição temporal em tempos (beats), ex.: 0, 0.5, 1, 2.25
  durationBeats: 1,   // Duração em tempos (beats), ex.: 0.25 (1/16), 0.5 (1/8), 1 (1/4)
  velocity: 100,      // Intensidade (1–127)
  channel: 0          // Canal MIDI (0–15; 9 = bateria padrão GM)
}

{
  name: "Lead Principal",
  channel: 0,
  program: 0,         // Opcional (instrumento GM 0–127)
  notes: [ /* lista de NoteEvent */ ]
}

{
  bpm: 128,
  timeSignature: "4/4",
  ppq: 480,
  tracks: [ /* 1 ou mais TrackData */ ]
}
