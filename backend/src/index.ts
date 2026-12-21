// ── Load .env FIRST before any other module reads process.env ────
import dotenv from 'dotenv';
dotenv.config();

import http from 'http';
import app from './app';
import { config } from './config';
import connectDB from './config/database';
import { initSocket } from './sockets';
import { verifyGmailConnection } from './services/smtpService';
import { initLogging, logger } from './services/logger';
import { initRedis, closeRedis } from './services/redis';

const startServer = async (): Promise<void> => {
  await connectDB();

  // ── Centralized logging startup validation (DEP-015) ──────────────
  const loggingDiag = await initLogging();
  if (loggingDiag.connected) {
    logger.info(`✓ Logging provider connected: ${loggingDiag.provider} (${loggingDiag.latencyMs ?? 0}ms)`);
  } else {
    logger.warn(`✗ Logging service unreachable: ${loggingDiag.error ?? 'unknown'}. Using local file fallback.`);
  }

  // ── Redis startup validation (DEP-289) ───────────────────────────
  const redisDiag = await initRedis();
  if (redisDiag.connected) {
    logger.info(`✓ Redis connected — ping:${redisDiag.pingMs}ms, eviction:${redisDiag.evictionPolicy}, mem:${redisDiag.memoryUsage}`);
  } else {
    logger.warn(`✗ Redis unavailable: ${redisDiag.error ?? 'unknown'}. In-memory fallback active.`);
  }

  if (config.emailProvider === 'gmail') {
    const ok = await verifyGmailConnection();
    logger.info(ok ? 'Gmail SMTP ready' : 'Gmail SMTP not configured or invalid credentials');
  }

  const httpServer = http.createServer(app);
  initSocket(httpServer);

  httpServer.listen(config.port, '0.0.0.0', () => {
    logger.info(`Server running on port ${config.port} in ${config.nodeEnv} mode`);
    logger.info(`Email provider: ${config.emailProvider}`);
    logger.info(`Swagger docs: ${config.backendUrl}/api/docs`);
  });

  // Graceful shutdown
  const shutdown = async (signal: string) => {
    logger.info(`${signal} received — shutting down gracefully`);
    await closeRedis();
    process.exit(0);
  };
  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT',  () => shutdown('SIGINT'));
};

startServer().catch((error) => {
  logger.error('Failed to start server', { error: (error as Error).message, stack: (error as Error).stack });
  process.exit(1);
});
