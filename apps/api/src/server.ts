import "dotenv/config";

import { buildApp } from "./app";
import { loadConfig } from "./config/env";

async function main(): Promise<void> {
  const config = loadConfig();
  const app = buildApp(config);

  const shutdown = (signal: string): void => {
    app.log.info({ signal }, "Cerrando AskDB API");
    void app.close().then(() => process.exit(0));
  };

  process.on("SIGINT", () => shutdown("SIGINT"));
  process.on("SIGTERM", () => shutdown("SIGTERM"));

  try {
    await app.listen({ port: config.PORT, host: "0.0.0.0" });
  } catch (error) {
    app.log.error(error, "No se pudo iniciar el servidor");
    process.exit(1);
  }
}

void main();
