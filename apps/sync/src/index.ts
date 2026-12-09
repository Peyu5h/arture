import { routePartykitRequest } from "partyserver";
import { YServer } from "y-partyserver";
import * as Y from "yjs";

export interface Env {
  DocRoom: DurableObjectNamespace<DocRoom>;
  APP_URL?: string;
}

// one durable object per document; snapshot lives in the object's own sqlite (free plan)
export class DocRoom extends YServer<Env> {
  static override options = { hibernate: true };
  static override callbackOptions = { debounceWait: 1000, debounceMaxWait: 5000, timeout: 5000 };

  override async onLoad() {
    const sql = this.ctx.storage.sql;
    sql.exec(
      "CREATE TABLE IF NOT EXISTS snapshot (id INTEGER PRIMARY KEY CHECK (id = 1), data BLOB NOT NULL)",
    );
    const row = sql
      .exec<{ data: ArrayBuffer }>("SELECT data FROM snapshot WHERE id = 1")
      .toArray()[0];
    if (row) Y.applyUpdate(this.document, new Uint8Array(row.data));
  }

  override async onSave() {
    const update = Y.encodeStateAsUpdate(this.document);
    this.ctx.storage.sql.exec("INSERT OR REPLACE INTO snapshot (id, data) VALUES (1, ?)", update);
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/health") return Response.json({ ok: true });
    return (await routePartykitRequest(request, env)) ?? new Response("not found", { status: 404 });
  },
} satisfies ExportedHandler<Env>;
