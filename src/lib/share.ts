/** Whether this device can hand a PDF to its share menu, with WhatsApp, email and so on. */
export function canSharePdf(): boolean {
  if (typeof navigator === "undefined" || !navigator.canShare) return false;
  return navigator.canShare({ files: [new File([""], "cv.pdf", { type: "application/pdf" })] });
}

/**
 * Opens the share menu. Browsers allow that only just after a tap, so when making the PDF took
 * too long the answer is "tap-again".
 */
export async function shareFile(file: File): Promise<"done" | "tap-again" | "failed"> {
  try {
    await navigator.share({ files: [file] });
    return "done";
  } catch (e) {
    const name = e instanceof Error ? e.name : "";
    // The user closed the menu.
    if (name === "AbortError") return "done";
    return name === "NotAllowedError" ? "tap-again" : "failed";
  }
}
