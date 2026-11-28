import type { Express } from "express";
import { type Server } from "http";

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  // Application runs client-side with LocalStorage.
  app.get("/api/health", (_req, res) => {
    res.json({ status: "ok", mode: "local-storage" });
  });

  return httpServer;
}
