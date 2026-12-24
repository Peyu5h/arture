const idle = (f: () => void) =>
  window.requestIdleCallback?.(f, { timeout: 4000 }) ?? setTimeout(f, 300);

const QUIET = 5000;

// fetches the parts nobody has opened yet, so opening them feels instant: after the design has
// been open for a while, one per idle moment
export function warm(parts: (() => Promise<unknown>)[]) {
  let on = true;
  const next = ([first, ...rest]: (() => Promise<unknown>)[]) =>
    idle(() => {
      // a part that fails now is fetched again when it is opened
      if (on && first)
        void first()
          .catch(() => {})
          .then(() => next(rest));
    });
  const start = setTimeout(() => next(parts), QUIET);
  return () => {
    on = false;
    clearTimeout(start);
  };
}
