import { mentions, plain } from "./utils";

/** As they stand on a French or English CV. Offered while typing, and used to correct "fes" to "Fès". */
export const CITIES = [
  "Casablanca", "Rabat", "Salé", "Témara", "Kénitra", "Fès", "Meknès", "Marrakech", "Agadir", "Tanger", "Tétouan", "Oujda",
  "Nador", "Al Hoceïma", "Berkane", "Taza", "Khémisset", "Settat", "Berrechid", "Mohammédia", "El Jadida", "Safi",
  "Essaouira", "Béni Mellal", "Khouribga", "Errachidia", "Ouarzazate", "Taroudant", "Tiznit", "Guelmim", "Laâyoune",
  "Dakhla", "Larache", "Ksar El Kébir", "Inezgane", "Benguerir",
];
const SHORT: Record<string, string> = { casa: "Casablanca", kech: "Marrakech", tanja: "Tanger", fas: "Fès" };

/** Whether a text names this town, also in short, such as "casa". */
export const namesTown = (text: string, town: string): boolean =>
  mentions(text, town) || (text.match(/[\p{L}]+/gu) ?? []).some((word) => cityName(word) === cityName(town));

/** The usual way to write a town, or what was typed when it is not on the list. */
export function cityName(typed: string): string {
  const word = plain(typed);
  return CITIES.find((c) => plain(c) === word) ?? SHORT[word] ?? typed.trim().replace(/^\p{Ll}/u, (x) => x.toUpperCase());
}
