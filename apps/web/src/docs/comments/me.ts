import { useEffect, useState } from "react";
import { authClient } from "@/lib/auth-client";
import type { By } from "./store";

const KEY = "arture:device";
function device() {
  const known = localStorage.getItem(KEY);
  if (known) return known;
  const made = crypto.randomUUID();
  localStorage.setItem(KEY, made);
  return made;
}

// a guest has no name to show, only this browser to be known by
export function useMe(): By {
  const [me, setMe] = useState<By>(() => ({ device: device(), name: "" }));
  useEffect(() => {
    let on = true;
    authClient
      .getSession()
      .then(({ data }) => {
        const { user } = data ?? {};
        if (on && user && !user.isAnonymous)
          setMe((m) => ({ ...m, user: user.id, name: user.name || user.email }));
      })
      .catch(() => {});
    return () => {
      on = false;
    };
  }, []);
  return me;
}

export const isMe = (me: By, by: By) =>
  me.device === by.device || (!!me.user && me.user === by.user);
export const nameOf = (me: By, by: By) => (isMe(me, by) ? "You" : by.name || "Guest");
