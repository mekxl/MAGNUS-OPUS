import { MusicalContextEngine } from "./musicalContext.js";
import { getRelationshipGuidance, INSTRUMENT_ROLES } from "./relationshipEngine.js";
import { mapMusicalControlsToParams } from "./musicalControls.js";

export function runMicPhase3Tests() {
  const results = [];

  function test(name, fn) {
    try {
      fn();
      results.push({ name, passed: true, detail: "OK" });
    } catch (err) {
      results.push({ name, passed: false, detail: err.message });
    }
  }

  test("Existem 9 Instrument Roles configuráveis", () => {
    if (Object.keys(INSTRUMENT_ROLES).length < 9) {
      throw new Error("Esperado pelo menos 9 Instrument Roles.");
    }
  });

  test("RelationshipEngine evita sobreposição entre Lead e Bass", () => {
    const ctx = new MusicalContextEngine();
    ctx.registerLayer("bass", {
      track: {
        notes: [
          { midi: 58, startBeat: 0, durationBeats: 1, velocity: 100 },
          { midi: 60, startBeat: 1, durationBeats: 1, velocity: 100 }
        ]
      }
    });
    const guidance = getRelationshipGuidance("lead", ctx);
    if (guidance.recommendedRegister.minMidi <= 60) {
      throw new Error(`Lead não foi elevado acima do Bass (minMidi=${guidance.recommendedRegister.minMidi}).`);
    }
  });

  test("MusicalControls mapeia o mesmo controle de forma diferente por instrumento", () => {
    const controls = { density: 50, movement: 80, repetition: 60, complexity: 70, tension: 65, space: 40, energy: 90 };
    const bass = mapMusicalControlsToParams("bass", controls);
    const lead = mapMusicalControlsToParams("lead", controls);
    const pad = mapMusicalControlsToParams("pad", controls);

    if (bass.groove === undefined || lead.rests === undefined || pad.chordDuration === undefined) {
      throw new Error("Mapeamentos específicos por instrumento não foram gerados.");
    }
  });

  return results;
}
