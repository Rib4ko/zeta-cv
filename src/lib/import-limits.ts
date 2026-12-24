/** What the app may send to have a CV read. Shared by the page and the server. */

/** Kinds of file Google's AI reads itself. */
export const IMPORT_FILE_TYPES = ["application/pdf", "image/jpeg", "image/png", "image/webp"] as const;

export const MIN_IMPORT_TEXT = 10;
export const MAX_IMPORT_TEXT = 60_000;
/** A longer or larger PDF is sent as pictures of its first pages. */
export const MAX_PDF_PAGES = 10;
export const MAX_PDF_BYTES = 3_000_000;
export const MAX_IMPORT_PICTURES = 4;
