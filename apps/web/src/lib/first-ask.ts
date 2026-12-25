// what was asked for on the dashboard, until the design made for it opens
const KEY = "arture:ask:";

export function leaveAsk(id: string, text: string) {
  sessionStorage.setItem(KEY + id, text);
}

export function takeAsk(id: string) {
  const text = sessionStorage.getItem(KEY + id);
  sessionStorage.removeItem(KEY + id);
  return text;
}
