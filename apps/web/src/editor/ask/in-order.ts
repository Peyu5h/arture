// one call at a time, in the order the agent made them, so a look sees the edit before it
export function inOrder() {
  let last: Promise<unknown> = Promise.resolve();
  return <T>(work: () => Promise<T>) => {
    const next = last.then(work).catch((e: unknown) => ({ ok: false as const, error: String(e) }));
    last = next;
    return next;
  };
}
