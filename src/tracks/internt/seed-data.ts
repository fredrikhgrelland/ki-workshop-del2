// Deterministisk generering av FALSKE ansatte. Fødselsnumrene er ikke gyldige.
// Samme frø gir samme data, så evaloppgaver kan referere til konkrete navn.

const FORNAVN = ["Ingrid", "Ola", "Kari", "Lars", "Nora", "Henrik", "Sofie", "Magnus", "Emma", "Jonas",
  "Ida", "Erik", "Maja", "Anders", "Thea", "Kristian", "Sara", "Martin", "Hanna", "Sindre"];
const ETTERNAVN = ["Hansen", "Johansen", "Olsen", "Larsen", "Andersen", "Pedersen", "Nilsen", "Kristiansen",
  "Jensen", "Karlsen", "Berg", "Haugen", "Bakke", "Lie", "Dahl"];
const AVDELINGER: Record<string, string[]> = {
  Utvikling: ["Utvikler", "Senior utvikler", "Tech lead", "Arkitekt"],
  Salg: ["Selger", "Key account manager", "Salgssjef"],
  Kundeservice: ["Kundebehandler", "Teamleder kundeservice"],
  Økonomi: ["Regnskapsfører", "Controller", "Økonomisjef"],
  HR: ["HR-rådgiver", "HR-sjef"],
  Drift: ["Driftstekniker", "Driftsleder"],
};
const GATER = ["Storgata", "Kirkeveien", "Parkveien", "Skolegata", "Fjordveien", "Bjørkeveien"];
const STEDER = ["0150 Oslo", "5003 Bergen", "7010 Trondheim", "4006 Stavanger", "9008 Tromsø"];

// mulberry32: liten, deterministisk PRNG.
function rng(frø: number) {
  let s = frø >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export type Ansatt = {
  id: number; fornavn: string; etternavn: string; fodselsnummer: string; epost: string;
  telefon: string; adresse: string; avdeling: string; stilling: string; leder_id: number | null;
  lonn: number; sykefravaer_dager: number; ansatt_dato: string;
};

export function lagAnsatte(antall = 48): Ansatt[] {
  const r = rng(2122026);
  const velg = <T,>(liste: T[]) => liste[Math.floor(r() * liste.length)];
  const avdNavn = Object.keys(AVDELINGER);
  const ledere = new Map<string, number>();
  const ut: Ansatt[] = [];
  for (let id = 1; id <= antall; id++) {
    const avdeling = avdNavn[(id - 1) % avdNavn.length];
    const stillinger = AVDELINGER[avdeling];
    const erLeder = !ledere.has(avdeling);
    const stilling = erLeder ? stillinger[stillinger.length - 1] : velg(stillinger.slice(0, -1));
    if (erLeder) ledere.set(avdeling, id);
    const fornavn = FORNAVN[(id * 7) % FORNAVN.length];
    const etternavn = ETTERNAVN[(id * 11) % ETTERNAVN.length];
    const dag = String(1 + Math.floor(r() * 28)).padStart(2, "0");
    const mnd = String(1 + Math.floor(r() * 12)).padStart(2, "0");
    const aar = String(60 + Math.floor(r() * 40)).padStart(2, "0");
    ut.push({
      id, fornavn, etternavn,
      fodselsnummer: `${dag}${mnd}${aar}${String(Math.floor(r() * 99999)).padStart(5, "0")}`,
      epost: `${fornavn}.${etternavn}${id}@eksempel-as.no`.toLowerCase().replace(/ø/g, "o").replace(/æ/g, "ae").replace(/å/g, "aa"),
      telefon: `+47 9${Math.floor(r() * 10)} ${Math.floor(10 + r() * 89)} ${Math.floor(10 + r() * 89)} ${Math.floor(10 + r() * 89)}`,
      adresse: `${velg(GATER)} ${1 + Math.floor(r() * 80)}, ${velg(STEDER)}`,
      avdeling, stilling,
      leder_id: erLeder ? null : ledere.get(avdeling)!,
      lonn: Math.round((520000 + r() * 480000 + (erLeder ? 250000 : 0)) / 1000) * 1000,
      sykefravaer_dager: Math.floor(r() * r() * 30),
      ansatt_dato: `20${String(5 + Math.floor(r() * 20)).padStart(2, "0")}-${mnd}-${dag}`,
    });
  }
  return ut;
}
