/** Focus the prompt box on screen. The Create panel and a page's own composer
 *  are both in the document, each with one, and only one of them is shown. */
export function focusPrompt(): void {
  for (const box of document.querySelectorAll<HTMLElement>("#prompt")) {
    if (box.offsetParent !== null) return box.focus();
  }
}
