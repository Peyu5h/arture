// a failed turn said plainly; retry is offered only when trying again can help
export function explain(e: { message?: string }): { text: string; retry: boolean } {
  const m = e.message ?? "";
  if (/hourly limit/i.test(m))
    return {
      text: "This design used its agent turns for the hour. Try again later.",
      retry: false,
    };
  if (/\b401\b|ticket|unauthori[sz]ed/i.test(m))
    return { text: "Your session expired. Reload the page to reconnect.", retry: false };
  if (/not (set|configured)|\b503\b/i.test(m))
    return { text: "Ask Arture is not set up on this server yet.", retry: false };
  if (/fetch|network|socket|timed? ?out|connection/i.test(m))
    return { text: "Could not reach Arture. Check your connection and try again.", retry: true };
  return { text: "Arture could not finish that one.", retry: true };
}
