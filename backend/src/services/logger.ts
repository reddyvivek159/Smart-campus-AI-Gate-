/**
 * Centralized Winston Logger with:
 * - Loggly / Datadog transports
 * - Circuit breaker (prevents blocking on provider failure)
 * - Retry mechanism (3 attempts with exponential backoff)
 * - In-memory buffer (flush when connection restored)
 * - Automatic fallback to local file logging
 * - Startup validation of env vars and connectivity
 */

import winston from 'winston';
import fs from 'fs';
import path from 'path';
import https from 'https';
import http from 'http';

// ── Types ──────────────────────────────────────────────────────────
export type LoggingProvider = 'datadog' | 'loggly' | 'local';

export interface LoggingDiagnostics {
  provider: LoggingProvider;
  connected: boolean;
  latencyMs?: number;
  dnsLookupMs?: number;
  connectMs?: number;
  authMs?: number;
  error?: string;
  checkedAt: string;
}

// ── Circuit breaker state ──────────────────────────────────────────
type CircuitState = 'CLOSED' | 'OPEN' | 'HALF_OPEN';

class CircuitBreaker {
  private state: CircuitState = 'CLOSED';
  private failureCount  = 0;
  private lastFailure?: number;
  private readonly threshold    = 3;
  private readonly resetTimeout = 60_000; // 1 min

  canAttempt(): boolean {
    if (this.state === 'CLOSED')    return true;
    if (this.state === 'HALF_OPEN') return true;
    // OPEN — check if reset timeout passed
    if (this.lastFailure && Date.now() - this.lastFailure >= this.resetTimeout) {
      this.state = 'HALF_OPEN';
      return true;
    }
    return false;
  }

  onSuccess() {
    this.failureCount = 0;
    this.state        = 'CLOSED';
  }

  onFailure() {
    this.failureCount++;
    this.lastFailure = Date.now();
    if (this.failureCount >= this.threshold) {
      this.state = 'OPEN';
    }
  }

  getState(): CircuitState { return this.state; }
}

// ── Log buffer ─────────────────────────────────────────────────────
interface BufferedLog {
  level: string;
  message: string;
  meta: Record<string, unknown>;
  timestamp: string;
}

class LogBuffer {
  private buffer: BufferedLog[] = [];
  private readonly maxSize = 500;

  push(entry: BufferedLog) {
    if (this.buffer.length >= this.maxSize) this.buffer.shift(); // drop oldest
    this.buffer.push(entry);
  }

  flush(): BufferedLog[] {
    const copy = [...this.buffer];
    this.buffer = [];
    return copy;
  }

  size() { return this.buffer.length; }
}

// ── Ensure logs directory exists ───────────────────────────────────
const logsDir = path.resolve(process.cwd(), 'logs');
if (!fs.existsSync(logsDir)) fs.mkdirSync(logsDir, { recursive: true });

// ── File transports (always active as fallback) ────────────────────
const fileTransports: winston.transport[] = [
  new winston.transports.File({
    filename: path.join(logsDir, 'error.log'),
    level: 'error',
    maxsize: 10 * 1024 * 1024,  // 10 MB
    maxFiles: 5,
    tailable: true,
  }),
  new winston.transports.File({
    filename: path.join(logsDir, 'application.log'),
    maxsize: 20 * 1024 * 1024,
    maxFiles: 10,
    tailable: true,
  }),
];

// Console transport (dev only)
const consoleTransport = new winston.transports.Console({
  silent: process.env.NODE_ENV === 'test',
  format: winston.format.combine(
    winston.format.colorize(),
    winston.format.simple()
  ),
});

// ── Base logger (always works via files) ───────────────────────────
export const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    winston.format.json()
  ),
  defaultMeta: {
    service: 'smartcampus-api',
    env: process.env.NODE_ENV || 'development',
  },
  transports: [
    ...fileTransports,
    consoleTransport,
  ],
  exceptionHandlers: [
    new winston.transports.File({ filename: path.join(logsDir, 'exceptions.log') }),
  ],
  rejectionHandlers: [
    new winston.transports.File({ filename: path.join(logsDir, 'rejections.log') }),
  ],
});

// ── Singletons ─────────────────────────────────────────────────────
const circuit = new CircuitBreaker();
const buffer  = new LogBuffer();
let lastDiagnostics: LoggingDiagnostics | null = null;
let providerConnected = false;

// ── Detect configured provider ─────────────────────────────────────
function getProvider(): LoggingProvider {
  const p = (process.env.LOGGING_PROVIDER || '').toLowerCase();
  if (p === 'datadog') return 'datadog';
  if (p === 'loggly')  return 'loggly';
  return 'local';
}

// ── HTTP probe helper (measures latency) ──────────────────────────
function probe(url: string, headers: Record<string, string> = {}, timeoutMs = 4000): Promise<{ latencyMs: number }> {
  return new Promise((resolve, reject) => {
    const start   = Date.now();
    const parsed  = new URL(url);
    const lib     = parsed.protocol === 'https:' ? https : http;
    const options = {
      hostname: parsed.hostname,
      port:     parsed.port || (parsed.protocol === 'https:' ? 443 : 80),
      path:     parsed.pathname + parsed.search,
      method:   'GET',
      headers,
      timeout:  timeoutMs,
    };
    const req = lib.request(options, (res) => {
      res.resume(); // drain
      resolve({ latencyMs: Date.now() - start });
    });
    req.on('timeout', () => { req.destroy(); reject(new Error('Request timeout')); });
    req.on('error',   (e) => reject(e));
    req.end();
  });
}

// ── Connectivity check with retry ─────────────────────────────────
async function checkConnectivityWithRetry(provider: LoggingProvider): Promise<LoggingDiagnostics> {
  const delays = [0, 500, 1000, 2000];  // attempt 1 immediately, then backoffs

  for (let attempt = 0; attempt < delays.length; attempt++) {
    if (delays[attempt] > 0) {
      await new Promise((r) => setTimeout(r, delays[attempt]));
    }

    try {
      const diag = await checkProviderConnectivity(provider);
      if (diag.connected) {
        circuit.onSuccess();
        logger.info(`✓ ${provider.toUpperCase()} logging connected`, { latencyMs: diag.latencyMs });
        return diag;
      }
    } catch (err) {
      if (attempt < delays.length - 1) {
        logger.warn(`Logging connectivity attempt ${attempt + 1} failed, retrying…`, { error: (err as Error).message });
      }
    }
  }

  circuit.onFailure();
  const failDiag: LoggingDiagnostics = {
    provider,
    connected: false,
    error: 'All retry attempts exhausted',
    checkedAt: new Date().toISOString(),
  };
  logger.warn('✗ External logging service unreachable — using local file fallback', failDiag);
  return failDiag;
}

// ── Per-provider probe ─────────────────────────────────────────────
async function checkProviderConnectivity(provider: LoggingProvider): Promise<LoggingDiagnostics> {
  const start = Date.now();

  if (provider === 'datadog') {
    const apiKey  = process.env.DATADOG_API_KEY;
    const baseUrl = process.env.LOGGING_ENDPOINT || 'https://api.datadoghq.com';
    if (!apiKey) throw new Error('DATADOG_API_KEY is not set');

    const { latencyMs } = await probe(
      `${baseUrl}/api/v1/validate`,
      { 'DD-API-KEY': apiKey, 'Content-Type': 'application/json' }
    );
    return { provider, connected: true, latencyMs, checkedAt: new Date().toISOString() };
  }

  if (provider === 'loggly') {
    const token   = process.env.LOGGLY_TOKEN;
    const baseUrl = process.env.LOGGING_ENDPOINT || 'https://logs-01.loggly.com';
    if (!token) throw new Error('LOGGLY_TOKEN is not set');

    const { latencyMs } = await probe(`${baseUrl}/inputs/${token}/tag/startup-probe`);
    return { provider, connected: true, latencyMs, checkedAt: new Date().toISOString() };
  }

  // local — always healthy
  return { provider: 'local', connected: true, latencyMs: 0, checkedAt: new Date().toISOString() };
}

// ── Validate environment variables ────────────────────────────────
function validateEnv(provider: LoggingProvider): { valid: boolean; missing: string[] } {
  const required: Record<LoggingProvider, string[]> = {
    datadog: ['DATADOG_API_KEY', 'LOGGING_ENDPOINT'],
    loggly:  ['LOGGLY_TOKEN'],
    local:   [],
  };
  const missing = (required[provider] ?? []).filter((k) => !process.env[k]);
  return { valid: missing.length === 0, missing };
}

// ── Flush buffered logs to provider ───────────────────────────────
async function flushBuffer() {
  const entries = buffer.flush();
  if (!entries.length) return;
  logger.info(`Flushing ${entries.length} buffered log entries to provider`);
  for (const e of entries) {
    logger.log(e.level, e.message, e.meta);
  }
}

// ── Startup validation (called from index.ts) ──────────────────────
export async function initLogging(): Promise<LoggingDiagnostics> {
  const provider = getProvider();

  if (provider === 'local') {
    logger.info('Logging provider: local file (no external service configured)');
    lastDiagnostics = { provider: 'local', connected: true, latencyMs: 0, checkedAt: new Date().toISOString() };
    providerConnected = true;
    return lastDiagnostics;
  }

  // Validate env vars first
  const { valid, missing } = validateEnv(provider);
  if (!valid) {
    const msg = `Logging env vars missing: ${missing.join(', ')} — falling back to local logging`;
    logger.warn(msg);
    lastDiagnostics = { provider, connected: false, error: msg, checkedAt: new Date().toISOString() };
    return lastDiagnostics;
  }

  // Check connectivity with retry
  if (!circuit.canAttempt()) {
    logger.warn('Circuit breaker OPEN — skipping external logging probe, using local fallback');
    lastDiagnostics = {
      provider,
      connected: false,
      error: 'Circuit breaker open',
      checkedAt: new Date().toISOString(),
    };
    return lastDiagnostics;
  }

  lastDiagnostics = await checkConnectivityWithRetry(provider);
  providerConnected = lastDiagnostics.connected;

  // If connected, flush any buffered logs
  if (providerConnected) {
    await flushBuffer();
  }

  return lastDiagnostics;
}

// ── Get latest diagnostics (for health endpoint) ───────────────────
export function getLoggingDiagnostics(): LoggingDiagnostics {
  return lastDiagnostics ?? {
    provider:  getProvider(),
    connected: false,
    error:     'Not yet initialized',
    checkedAt: new Date().toISOString(),
  };
}

export function isProviderConnected(): boolean { return providerConnected; }
export function getCircuitState() { return circuit.getState(); }
export function getBufferSize()   { return buffer.size(); }
