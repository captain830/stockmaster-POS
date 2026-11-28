import http from 'http';
import app from './app.js';
import { env } from './config/env.js';
import { prisma } from './config/prisma.js';
import { initSocket } from './sockets/index.js';
import { logger } from './utils/logger.js';

async function bootstrap() {
  try {
    await prisma.$connect();
    logger.info('Database connected');

    const server = http.createServer(app);
    initSocket(server);

    server.listen(env.port, () => {
      logger.info(`StockMaster POS API running on http://localhost:${env.port}`);
      logger.info(`Environment: ${env.nodeEnv}`);
    });

    // Graceful shutdown
    const shutdown = async (signal) => {
      logger.info(`${signal} received, shutting down...`);
      server.close(async () => {
        await prisma.$disconnect();
        process.exit(0);
      });
    };
    process.on('SIGINT', () => shutdown('SIGINT'));
    process.on('SIGTERM', () => shutdown('SIGTERM'));
  } catch (err) {
    logger.error('Startup failed:', err);
    process.exit(1);
  }
}

bootstrap();