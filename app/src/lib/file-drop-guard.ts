/**
 * A file dropped where nothing takes it would replace the app with that file,
 * and the desktop window has no way back. Listens after every drop target, so
 * only what none of them wanted is stopped.
 */
export function guardFileDrops(target: Window): void {
  const stop = (event: DragEvent): void => {
    if (event.defaultPrevented || !event.dataTransfer?.types.includes("Files")) return;
    // The browser fills a file field itself.
    if ((event.target as Element | null)?.closest?.('input[type="file"]')) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = "none";
  };
  target.addEventListener("dragover", stop);
  target.addEventListener("drop", stop);
}
