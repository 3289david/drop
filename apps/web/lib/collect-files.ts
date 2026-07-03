export interface CollectedFile {
  file: File;
  relativePath: string;
}

type DataTransferItemWithEntry = DataTransferItem & {
  webkitGetAsEntry?(): FileSystemEntry | null;
};

/** Recursively walks dropped items, so a dropped folder is flattened into
 * files whose relativePath preserves the folder structure (e.g.
 * "Project/src/index.js"). Falls back to flat files when the browser
 * doesn't expose the (Chromium-only) webkitGetAsEntry API. */
export async function collectFilesFromDataTransfer(dataTransfer: DataTransfer): Promise<CollectedFile[]> {
  const items = Array.from(dataTransfer.items) as DataTransferItemWithEntry[];
  const canWalk = items.length > 0 && typeof items[0].webkitGetAsEntry === "function";

  if (!canWalk) {
    return Array.from(dataTransfer.files).map((file) => ({ file, relativePath: file.name }));
  }

  const entries = items.map((item) => item.webkitGetAsEntry?.()).filter((entry): entry is FileSystemEntry => entry !== null && entry !== undefined);

  const results: CollectedFile[] = [];
  for (const entry of entries) await walkEntry(entry, "", results);
  return results;
}

async function walkEntry(entry: FileSystemEntry, prefix: string, out: CollectedFile[]): Promise<void> {
  if (entry.isFile) {
    const fileEntry = entry as FileSystemFileEntry;
    const file = await new Promise<File>((resolve, reject) => fileEntry.file(resolve, reject));
    out.push({ file, relativePath: `${prefix}${entry.name}` });
    return;
  }
  if (entry.isDirectory) {
    const dirEntry = entry as FileSystemDirectoryEntry;
    const reader = dirEntry.createReader();
    const children: FileSystemEntry[] = [];
    // Chromium caps readEntries at ~100 results per call — keep calling until empty.
    while (true) {
      const batch = await new Promise<FileSystemEntry[]>((resolve, reject) => reader.readEntries(resolve, reject));
      if (batch.length === 0) break;
      children.push(...batch);
    }
    for (const child of children) await walkEntry(child, `${prefix}${entry.name}/`, out);
  }
}

export function collectFilesFromFileList(fileList: FileList): CollectedFile[] {
  return Array.from(fileList).map((file) => ({
    // Chrome/Firefox set webkitRelativePath when picked via a directory input.
    file,
    relativePath: (file as File & { webkitRelativePath?: string }).webkitRelativePath || file.name,
  }));
}
