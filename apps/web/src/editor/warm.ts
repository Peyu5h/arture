const idle = (f: () => void) =>
  window.requestIdleCallback?.(f, { timeout: 4000 }) ?? setTimeout(f, 300);

// fetches the parts nobody has opened yet, one per idle moment, so opening them feels instant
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
  next(parts);
  return () => {
    on = false;
  };
}
