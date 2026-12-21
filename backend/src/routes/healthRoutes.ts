import { Router, Request, Response } from 'express';
import {
  getLoggingDiagnostics,
  getCircuitState,
  getBufferSize,
  initLogging,
} from '../services/logger';
import {
  getRedisDiagnostics,
  isRedisConnected,
  getCircuitState as getRedisCircuitState,
  getMemCacheSize,
  initRedis,
} from '../services/redis';

const router = Router();

// ── Basic liveness ─────────────────────────────────────────────────
router.get('/', (_req: Request, res: Response) => {
  res.json({
    status:    'healthy',
    service:   'smartcampus-api',
    timestamp: new Date().toISOString(),
    uptime:    Math.round(process.uptime()),
  });
});

// ── DEP-015: Logging health ───────────────────────────────────────
router.get('/logging', (_req: Request, res: Response) => {
  const start = Date.now();
  const diag  = getLoggingDiagnostics();
  res.status(diag.connected ? 200 : 503).json({
    status:         diag.connected ? 'healthy' : 'unhealthy',
    provider:       diag.provider,
    connected:      diag.connected,
    latency:        diag.latencyMs !== undefined ? `${diag.latencyMs}ms` : 'n/a',
    circuitBreaker: getCircuitState(),
    bufferedLogs:   getBufferSize(),
    checkedAt:      diag.checkedAt,
    ...(diag.error ? { reason: diag.error } : {}),
    responseMs:     Date.now() - start,
  });
});

router.get('/logging/probe', async (_req: Request, res: Response): Promise<void> => {
  const start = Date.now();
  try {
    const diag = await initLogging();
    res.status(diag.connected ? 200 : 503).json({
      status:     diag.connected ? 'healthy' : 'unhealthy',
      provider:   diag.provider,
      connected:  diag.connected,
      latency:    diag.latencyMs !== undefined ? `${diag.latencyMs}ms` : 'n/a',
      ...(diag.error ? { reason: diag.error } : {}),
      responseMs: Date.now() - start,
    });
  } catch (err) {
    res.status(500).json({ status: 'error', connected: false, reason: (err as Error).message, responseMs: Date.now() - start });
  }
});

// ── DEP-289: Redis health ─────────────────────────────────────────
router.get('/redis', (_req: Request, res: Response) => {
  const start = Date.now();
  const diag  = getRedisDiagnostics();
  res.status(diag.connected ? 200 : 503).json({
    status:         diag.connected ? 'healthy' : 'unhealthy',
    provider:       diag.provider   ?? 'memory',
    connected:      diag.connected,
    latency:        diag.pingMs   !== undefined ? `${diag.pingMs}ms`   : 'n/a',
    writeLatency:   diag.writeMs  !== undefined ? `${diag.writeMs}ms`  : 'n/a',
    readLatency:    diag.readMs   !== undefined ? `${diag.readMs}ms`   : 'n/a',
    deleteLatency:  diag.deleteMs !== undefined ? `${diag.deleteMs}ms` : 'n/a',
    memoryUsage:    diag.memoryUsage    ?? 'n/a',
    evictionPolicy: diag.evictionPolicy ?? 'n/a',
    maxMemory:      diag.maxMemory      ?? 'n/a',
    keyCount:       diag.keyCount       ?? 0,
    evictedKeys:    diag.evictedKeys    ?? 0,
    expiredKeys:    diag.expiredKeys    ?? 0,
    circuitBreaker: getRedisCircuitState(),
    fallbackActive: !isRedisConnected(),
    fallbackKeys:   getMemCacheSize(),
    checkedAt:      diag.checkedAt,
    ...(diag.error ? { reason: diag.error } : {}),
    responseMs:     Date.now() - start,
  });
});

router.get('/redis/probe', async (_req: Request, res: Response): Promise<void> => {
  const start = Date.now();
  try {
    const diag = await initRedis();
    res.status(diag.connected ? 200 : 503).json({
      status:         diag.connected ? 'healthy' : 'unhealthy',
      provider:       diag.provider   ?? 'memory',
      connected:      diag.connected,
      latency:        diag.pingMs   !== undefined ? `${diag.pingMs}ms`   : 'n/a',
      writeLatency:   diag.writeMs  !== undefined ? `${diag.writeMs}ms`  : 'n/a',
      readLatency:    diag.readMs   !== undefined ? `${diag.readMs}ms`   : 'n/a',
      evictionPolicy: diag.evictionPolicy ?? 'n/a',
      memoryUsage:    diag.memoryUsage    ?? 'n/a',
      circuitBreaker: getRedisCircuitState(),
      fallbackActive: !isRedisConnected(),
      checkedAt:      diag.checkedAt,
      ...(diag.error ? { reason: diag.error } : {}),
      responseMs:     Date.now() - start,
    });
  } catch (err) {
    res.status(500).json({ status: 'error', connected: false, reason: (err as Error).message, responseMs: Date.now() - start });
  }
});

// ── export MUST be last so all routes above are registered ────────
export default router;
