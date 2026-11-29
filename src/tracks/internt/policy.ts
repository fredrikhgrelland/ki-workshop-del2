// Policygrensen. Tre regler, håndhevet i kode og ikke i en prompt:
//  1. Ingen personopplysninger forlater serveren (maskering under, sikkerhetsnett).
//  2. Aggregater vises bare når gruppen er stor nok (k-anonymitet).
//  3. Hvert kall logges (core/audit.ts).
//
// Maskeringen er et SIKKERHETSNETT. Førstelinjen er at verktøyene aldri henter
// sensitive kolonner. Ikke stol på regex alene.

export const MIN_GRUPPE = 5;

const MONSTRE: [RegExp, string][] = [
  [/\b\d{6}\s?\d{5}\b/g, "[FØDSELSNUMMER FJERNET]"],
  [/[\w.+-]+@[\w-]+(\.[\w-]+)+/g, "[EPOST FJERNET]"],
  [/(\+47[\s-]?)?\b[49]\d(?:[\s-]?\d{2}){3}\b/g, "[TELEFON FJERNET]"],
];

export function masker(tekst: string): string {
  return MONSTRE.reduce((t, [monster, erstatning]) => t.replace(monster, erstatning), tekst);
}
