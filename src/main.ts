#!/usr/bin/env node
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { env, TRANSPORT_HTTP } from '@config/index.js';
import { logger } from '@common/logger.js';
import { createServices } from '@services/index.js';
import { startJobs } from '@jobs/index.js';
import { createServer } from './server.js';

async function main(): Promise<void> {
  const services = createServices();

  if (env.transport === TRANSPORT_HTTP) {
    const { createHttpApp, listen, closeOnSignals, MCP_PATH } =
      await import('@http/index.js');

    const app = createHttpApp({
      // env.ts already requires it for http; an empty one is rejected by createHttpApp.
      authToken: env.authToken ?? '',
      logger,
      createMcpServer: () => createServer(services),
    });
    const { address, port } = await listen(app, env.host, env.port);
    closeOnSignals(app, logger);
    logger.info(
      `MCP server (HTTP) listening on http://${address}:${port}${MCP_PATH}`,
    );
  } else {
    await createServer(services).connect(new StdioServerTransport());
    logger.info('MCP server running via stdio');
  }

  startJobs({ services });
}

main().catch((error: unknown) => {
  logger.fatal(error, 'Failed to start MCP server');
  process.exit(1);
});
