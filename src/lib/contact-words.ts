import type { CvEdit } from "./cv-edits";
import { shownLink } from "./edit-resume";
import { plain } from "./utils";

const PHONE = /(?:\+|00)?\d(?:[\s.\-/]?\d){8,13}/g;
const EMAIL = /[\p{L}\p{N}._%+-]+@[\p{L}\p{N}.-]+\.\p{L}{2,}/giu;
const LINK = /\b(?:https?:\/\/\S+|(?:www\.|(?:[a-z]{2}\.)?linkedin\.com\/|github\.com\/|behance\.net\/)\S+)/gi;
/** "Je m'appelle Salma Benali" and the like. Up to four words, and nothing that goes on with the sentence. */
const NAME =
  /(?:mon nom (?:complet )?(?:est|c['’]est)|je m['’]appelle|smi?y?ti(?: hiya| howa)?|my (?:full )?name is|اسمي(?: هو)?|سميتي(?: هي)?)\s*:?\s+((?:(?!(?:et|o|w|ou|and|f|men|mn|من|في)\b)[\p{L}'’-]+)(?: (?!(?:et|o|w|ou|and|f|men|mn|من|في) )[\p{L}'’-]+){0,3})/iu;

/** What people write around a number or an address, and that asks for nothing more. */
const AROUND = new Set(
  plain(`mon ma le la un une est c et svp stp numero num tel telephone phone gsm portable whatsapp wtsp mobile email mail e adresse voici met mets mettre change changer
  modifie corrige remplace par ajoute ajouter beddel bdel badel dir diri zid zidi nmra nemra ra9m raqm dyali diali dyal howa houwa howa hiya ha hada hadi nouveau nouvelle jdid jdida
  new my is number address to the set update add please lien link linkedin profil github
  رقم رقمي الهاتف هاتفي هاتف ديالي ديال هو هي بدل زيد غير النمرة نمرتي نمرة التيليفون تيليفون بريدي البريد الإلكتروني ايميل إيميل الايميل الإيميل رابط حسابي هذا هاد الجديد جديد`).split(" ")
);

/**
 * Takes the phone number, e-mail, links and name out of a message, so they go on the CV without being sent
 * to an AI. `rest` is what remains to be read, and empty when there was nothing else in it.
 */
export function readContact(message: string): { edits: CvEdit[]; rest: string } {
  const edits: CvEdit[] = [];
  const take = (field: "name" | "phone" | "email" | "link", text: string) => edits.push({ do: "contact", field, text });
  let rest = message
    .replace(EMAIL, (found) => {
      take("email", found);
      return " [e-mail] ";
    })
    .replace(LINK, (found) => {
      take("link", shownLink(found.replace(/[.,;)]+$/, "")));
      return " [link] ";
    })
    .replace(PHONE, (found) => {
      // Two years next to each other, such as "2019 - 2021", are no phone number.
      const digits = found.replace(/\D/g, "");
      if (digits.length < 9 || /^((19|20)\d\d){2,}$/.test(digits)) return found;
      take("phone", found.trim());
      return " [phone] ";
    });
  const name = rest.match(NAME)?.[1]?.trim();
  if (name) {
    take("name", name.replace(/(^|[\s'’-])\p{Ll}/gu, (x) => x.toUpperCase()));
    rest = rest.replace(NAME, " [name] ");
  }
  if (!edits.length) return { edits, rest: message.trim() };
  const asks = plain(rest.replace(/\[[a-z-]+\]/g, " ")).split(" ").some((word) => word && !AROUND.has(word));
  return { edits, rest: asks ? rest.replace(/\s+/g, " ").trim() : "" };
}
