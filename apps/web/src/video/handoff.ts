// files dropped on the dashboard, waiting for the editor they were opened in
const waiting = new Map<string, File[]>();

export const isFootage = (f: File) => /^(video|audio)\//.test(f.type);

export const isWriting = (f: File) => /\.(docx|md|markdown|txt)$/i.test(f.name);

export const isPdf = (f: File) => f.type === "application/pdf" || /\.pdf$/i.test(f.name);

export function handOver(id: string, files: File[]) {
  waiting.set(id, files);
}

export function takeOver(id: string) {
  const files = waiting.get(id) ?? [];
  waiting.delete(id);
  return files;
}
