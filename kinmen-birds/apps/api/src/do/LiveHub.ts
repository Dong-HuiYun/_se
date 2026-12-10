import { DurableObject } from "cloudflare:workers";
import type { Bindings } from "../env";

export class LiveHub extends DurableObject<Bindings> {
  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);

    if (request.headers.get("Upgrade") === "websocket") {
      const pair = new WebSocketPair();
      const [client, server] = Object.values(pair);
      this.ctx.acceptWebSocket(server);
      this.broadcastCount();
      return new Response(null, { status: 101, webSocket: client });
    }

    if (request.method === "POST" && url.pathname === "/broadcast") {
      const payload = await request.text();
      this.broadcastRaw(payload);
      return new Response("ok");
    }

    return new Response("Not found", { status: 404 });
  }

  webSocketMessage(ws: WebSocket, message: string | ArrayBuffer) {
    if (message === "ping") {
      try {
        ws.send(JSON.stringify({ type: "pong" }));
      } catch {}
    }
  }

  webSocketClose(ws: WebSocket, code: number, reason: string) {
    try {
      ws.close(code, reason);
    } catch {}
    this.broadcastCount(ws);
  }

  webSocketError(ws: WebSocket) {
    try {
      ws.close();
    } catch {}
    this.broadcastCount(ws);
  }

  private broadcastCount(exclude?: WebSocket) {
    const sockets = this.ctx.getWebSockets().filter((s) => s !== exclude);
    this.broadcastRaw(JSON.stringify({ type: "presence", count: sockets.length }), sockets);
  }

  private broadcastRaw(raw: string, targets = this.ctx.getWebSockets()) {
    for (const ws of targets) {
      try {
        ws.send(raw);
      } catch {
        // 忽略已斷線的連線
      }
    }
  }
}