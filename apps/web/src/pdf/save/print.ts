import { forPrint } from "./save";

// the browser prints the file itself, from a frame nobody sees
export async function print(...args: Parameters<typeof forPrint>) {
  const url = URL.createObjectURL(await forPrint(...args));
  const frame = document.createElement("iframe");
  frame.title = "Print";
  frame.style.cssText = "position:fixed;width:0;height:0;border:0";
  frame.src = url;
  const done = () => {
    frame.remove();
    URL.revokeObjectURL(url);
  };
  await new Promise<void>((resolve) => {
    frame.onload = () => resolve();
    document.body.append(frame);
  });
  const win = frame.contentWindow;
  if (!win) return done();
  win.focus();
  win.print();
  // it may be read for as long as the window for printing is open
  window.addEventListener("focus", () => setTimeout(done, 60_000), { once: true });
}
