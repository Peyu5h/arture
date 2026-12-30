const TURN = 10;

// long work a few ms at a time, with the page free in between; null when it was given up
export async function inTurns<T>(work: Generator<void, T>, stop: () => boolean): Promise<T | null> {
  let until = performance.now() + TURN;
  for (;;) {
    const step = work.next();
    if (step.done) return step.value;
    if (performance.now() < until) continue;
    await new Promise((go) => setTimeout(go));
    if (stop()) return null;
    until = performance.now() + TURN;
  }
}
