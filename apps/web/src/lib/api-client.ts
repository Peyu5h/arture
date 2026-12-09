import { hc } from "hono/client";
import type { Api } from "@/server/api";

export const apiClient = hc<Api>(
  typeof window === "undefined" ? "http://localhost" : location.origin,
).api;
