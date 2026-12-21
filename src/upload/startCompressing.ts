/**
 * What the "Compress Now" and "Start Compressing" buttons do: compress the chosen files,
 * or open the file picker when there are none yet.
 * Returns false when the page has no compressor. Call it directly from a click.
 */
export function startCompressing(): boolean {
  const workspace = document.getElementById('compressor-workspace');
  if (!workspace) return false;

  workspace.scrollIntoView({ behavior: 'smooth', block: 'start' });
  const button = workspace.querySelector<HTMLButtonElement>('.settings-cta__btn, #dropzone-select-files');
  // It is hidden while compressing and on the download screen
  if (button?.offsetParent) button.click();
  return true;
}

/** The logo leads to a fresh start, also when the home page is open already and shows a result. */
export const RESTART = 'aiocompress:restart';
export const restartCompressor = () => { window.dispatchEvent(new Event(RESTART)); };
