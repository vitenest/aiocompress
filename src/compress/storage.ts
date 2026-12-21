/** Very large results are written to the browser's own private storage on this device, because they don't fit in memory. */

const PREFIX = 'result-';
const MAX_AGE = 12 * 3600 * 1000;

type Folder = FileSystemDirectoryHandle & { keys(): AsyncIterable<string> };
const folder = async () => (await navigator.storage.getDirectory()) as Folder;

export async function createStored() {
  const name = `${PREFIX}${Date.now()}-${Math.random().toString(36).slice(2)}`;
  const handle = await (await folder()).getFileHandle(name, { create: true });
  return { writable: await handle.createWritable(), getFile: () => handle.getFile() };
}

/** Deletes one stored result. Does nothing for results that are only in memory. */
export async function removeStored(blob: Blob) {
  if (blob instanceof File && blob.name.startsWith(PREFIX)) {
    await (await folder()).removeEntry(blob.name).catch(() => {});
  }
}

/** Deletes results that were left behind when a tab was closed. Recent ones may belong to another open tab. */
export async function removeOldStored() {
  if (!navigator.storage?.getDirectory) return;
  const dir = await folder();
  for await (const name of dir.keys()) {
    if (name.startsWith(PREFIX) && Date.now() - parseInt(name.slice(PREFIX.length), 10) > MAX_AGE) {
      await dir.removeEntry(name).catch(() => {});
    }
  }
}
