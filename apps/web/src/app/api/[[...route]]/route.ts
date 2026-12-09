import { api } from "@/server/api";

export const runtime = "nodejs";

const handle = (req: Request) => api.fetch(req);

export { handle as DELETE, handle as GET, handle as PATCH, handle as POST };
