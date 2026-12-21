/**
 * Redis Service — DEP-289
 *
 * Provider priority:
 *   1. Upstash (UPSTASH_REDIS_REST_URL + UPSTASH_REDIS_REST_TOKEN) — HTTPS, works everywhere
 *   2. IORedis  (REDIS_HOST or REDIS_URL)                           — TCP, requires Redis server
 *   3. In-memory fallback                                           — always available
 *
 * Features: circuit breaker, retry, fallback, eviction validation,
 *           full diagnostics, health endpoint data
 */

import { logger } from './logger';

// ── Types ──────────────────────────────────────────────────────────
export interface RedisDiagnostics {
  connected:       boolean;
  provider?:       'upstash' | 'ioredis' | 'memory';
  latencyMs?:      number;
  pingMs?:         number;
  writeMs?:        number;
  readMs?:         number;
  deleteMs?:       number;
  memoryUsage?:    string;
  evictionPolicy?: string;
  maxMemory?:      string;
  keyCount?:       number;
  evictedKeys?:    number;
  expiredKeys?:    number;
  reconnectAttempts?: number;
  error?:          string;
  checkedAt:       string;
}

// ── Circuit breaker ────────────────────────────────────────────────
type CircuitState = 'CLOSED' | 'OPEN' | 'HALF_OPEN';

class CircuitBreaker {
  private state: CircuitState = 'CLOSED';
  private failures = 0;
  private lastFailAt?: number;
  private readonly threshold = 3;
  private readonly resetMs   = 60_000;

  canAttempt(): boolean {
    if (this.state !== 'OPEN') return true;
    if (this.lastFailAt && Date.now() - this.lastFailAt >= this.resetMs) {
      this.state = 'HALF_OPEN';
      return true;
    }
    return false;
  }
  onSuccess() { this.failures = 0; this.state = 'CLOSED'; }
  onFailure() {
    this.failures++;
    this.lastFailAt = Date.now();
    if (this.failures >= this.threshold) this.state = 'OPEN';
  }
  getState(): CircuitState { return this.state; }
}

// ── In-memory fallback ─────────────────────────────────────────────
class MemoryCache {
  private store = new Map<string, { value: string; exp?: number }>();

  set(key: string, value: string, ttl?: number) {
    this.store.set(key, { value, exp: ttl ? Date.now() + ttl * 1000 : undefined });
  }
  get(key: string): string | null {
    const e = this.store.get(key);
    if (!e) return null;
    if (e.exp && Date.now() > e.exp) { this.store.delete(key); return null; }
    return e.value;
  }
  del(key: string) { this.store.delete(key); }
  size() { return this.store.size; }
}

// ── Singletons ─────────────────────────────────────────────────────
const circuit       = new CircuitBreaker();
const memCache      = new MemoryCache();
let lastDiag:       RedisDiagnostics | null = null;
let _isConnected    = false;
let _provider:      'upstash' | 'ioredis' | 'memory' = 'memory';
let reconnAttempts  = 0;

// Lazy-loaded clients
let ioClient: import('ioredis').Redis | null = null;
let upClient: import('@upstash/redis').Redis | null = null;

// ── Detect which provider to use ──────────────────────────────────
function detectProvider(): 'upstash' | 'ioredis' | 'none' {
  if (process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN) return 'upstash';
  if (process.env.REDIS_HOST || process.env.REDIS_URL) return 'ioredis';
  return 'none';
}

// ── Upstash probe & client ─────────────────────────────────────────
async function initUpstash(): Promise<RedisDiagnostics> {
  const { Redis: UpstashRedis } = await import('@upstash/redis');
  upClient = new UpstashRedis({
    url:   process.env.UPSTASH_REDIS_REST_URL!,
    token: process.env.UPSTASH_REDIS_REST_TOKEN!,
  });

  // PING
  const pingStart = Date.now();
  const pong = await upClient.ping();
  const pingMs = Date.now() - pingStart;
  if (pong !== 'PONG') throw new Error(`Expected PONG, got ${pong}`);

  // Write / Read / Delete
  const testKey = `dep289:health:${Date.now()}`;
  const writeStart = Date.now();
  await upClient.set(testKey, 'ok', { ex: 10 });
  const writeMs = Date.now() - writeStart;

  const readStart = Date.now();
  const readVal = await upClient.get<string>(testKey);
  const readMs = Date.now() - readStart;
  if (readVal !== 'ok') throw new Error(`Read mismatch: expected "ok", got "${readVal}"`);

  const delStart = Date.now();
  await upClient.del(testKey);
  const deleteMs = Date.now() - delStart;

  return {
    connected:  true,
    provider:   'upstash',
    pingMs,
    writeMs,
    readMs,
    deleteMs,
    memoryUsage:    'Upstash managed',
    maxMemory:      'Upstash managed',
    evictionPolicy: 'allkeys-lru',  // Upstash default
    keyCount:       0,
    evictedKeys:    0,
    expiredKeys:    0,
    checkedAt:      new Date().toISOString(),
  };
}

// ── IORedis probe & client ─────────────────────────────────────────
async function initIoRedis(): Promise<RedisDiagnostics> {
  const { default: Redis } = await import('ioredis');

  const options: import('ioredis').RedisOptions = {
    host:             process.env.REDIS_HOST     || '127.0.0.1',
    port:             parseInt(process.env.REDIS_PORT || '6379', 10),
    password:         process.env.REDIS_PASSWORD || undefined,
    db:               parseInt(process.env.REDIS_DB   || '0', 10),
    connectTimeout:   parseInt(process.env.REDIS_CONNECT_TIMEOUT || '3000', 10),
    commandTimeout:   parseInt(process.env.REDIS_COMMAND_TIMEOUT || '2000', 10),
    retryStrategy: (times: number) => {
      reconnAttempts = times;
      if (times > 3) return null;
      return Math.min(500 * Math.pow(2, times - 1), 2000);
    },
    maxRetriesPerRequest: 1,
    lazyConnect:      true,
    enableOfflineQueue: false,
    tls: process.env.REDIS_TLS === 'true' ? {} : undefined,
  };

  ioClient = process.env.REDIS_URL
    ? new Redis(process.env.REDIS_URL)
    : new Redis(options);

  ioClient.on('error',  (e: Error) => {
    _isConnected = false;
    circuit.onFailure();
    logger.warn('Redis IORedis error', { error: e.message });
  });
  ioClient.on('connect', () => { _isConnected = true; circuit.onSuccess(); });

  await ioClient.connect();

  const pingStart = Date.now();
  const pong = await ioClient.ping();
  const pingMs = Date.now() - pingStart;
  if (pong !== 'PONG') throw new Error(`Expected PONG, got ${pong}`);

  const testKey = `dep289:health:${Date.now()}`;
  const writeStart = Date.now(); await ioClient.set(testKey, 'ok', 'EX', 10); const writeMs = Date.now() - writeStart;
  const readStart  = Date.now(); const readVal = await ioClient.get(testKey);  const readMs  = Date.now() - readStart;
  if (readVal !== 'ok') throw new Error(`Read mismatch: "${readVal}"`);
  const delStart   = Date.now(); await ioClient.del(testKey); const deleteMs = Date.now() - delStart;

  // Memory/eviction info
  let memoryUsage = 'n/a', maxMemory = 'n/a', evictionPolicy = 'n/a';
  let keyCount = 0, evictedKeys = 0, expiredKeys = 0;
  try {
    const info  = await ioClient.info('all');
    const lines = info.split('\r\n');
    const get   = (k: string) => lines.find((l) => l.startsWith(`${k}:`))?.split(':')[1]?.trim() ?? 'n/a';
    const used  = parseInt(get('used_memory'), 10);
    const max   = parseInt(get('maxmemory'), 10);
    memoryUsage    = max > 0 ? `${Math.round((used / max) * 100)}%` : `${Math.round(used / 1024 / 1024)}MB`;
    maxMemory      = max > 0 ? `${Math.round(max / 1024 / 1024)}MB` : 'unlimited';
    evictionPolicy = get('maxmemory_policy');
    evictedKeys    = parseInt(get('evicted_keys'), 10) || 0;
    expiredKeys    = parseInt(get('expired_keys'),  10) || 0;
    const dbLine   = lines.find((l) => l.startsWith('db0:'));
    keyCount = dbLine ? parseInt(dbLine.split('keys=')[1]?.split(',')[0] ?? '0', 10) : 0;
    if (evictionPolicy === 'noeviction') {
      logger.warn('Redis eviction policy is "noeviction" — consider allkeys-lru');
    }
  } catch { /* non-fatal */ }

  return {
    connected: true, provider: 'ioredis',
    pingMs, writeMs, readMs, deleteMs,
    memoryUsage, maxMemory, evictionPolicy,
    keyCount, evictedKeys, expiredKeys,
    reconnectAttempts: reconnAttempts,
    checkedAt: new Date().toISOString(),
  };
}

// ── Init with retry ────────────────────────────────────────────────
export async function initRedis(): Promise<RedisDiagnostics> {
  const provider = detectProvider();

  if (provider === 'none') {
    const msg = 'No Redis configured (UPSTASH_REDIS_REST_URL or REDIS_HOST not set) — using in-memory fallback';
    logger.warn(msg);
    _provider    = 'memory';
    _isConnected = false;
    lastDiag     = { connected: false, provider: 'memory', error: msg, checkedAt: new Date().toISOString() };
    return lastDiag;
  }

  const delays = [0, 500, 1000, 2000];

  for (let attempt = 0; attempt < delays.length; attempt++) {
    if (delays[attempt] > 0) await new Promise((r) => setTimeout(r, delays[attempt]));
    logger.info(`Redis connection attempt ${attempt + 1}/${delays.length} via ${provider}…`);
    try {
      const diag = provider === 'upstash' ? await initUpstash() : await initIoRedis();
      _isConnected = true;
      _provider    = diag.provider!;
      circuit.onSuccess();
      lastDiag     = diag;
      logger.info(
        `✓ Redis connected via ${diag.provider}\n  Host: ${process.env.UPSTASH_REDIS_REST_URL ?? process.env.REDIS_HOST}\n  Port: ${process.env.REDIS_PORT ?? 'N/A (HTTPS)'}\n  Ping: ${diag.pingMs}ms | Write: ${diag.writeMs}ms | Read: ${diag.readMs}ms\n  Eviction: ${diag.evictionPolicy} | Memory: ${diag.memoryUsage}`
      );
      return diag;
    } catch (err) {
      const msg = (err as Error).message;
      logger.warn(`Redis attempt ${attempt + 1} failed: ${msg}`);
      if (attempt < delays.length - 1) {
        logger.info(`  ↳ Retrying in ${delays[attempt + 1]}ms…`);
      }
    }
  }

  circuit.onFailure();
  const failDiag: RedisDiagnostics = {
    connected: false, provider: 'memory',
    error: 'All retry attempts exhausted — using in-memory fallback',
    reconnectAttempts: reconnAttempts,
    checkedAt: new Date().toISOString(),
  };
  logger.warn('✗ Redis unreachable — in-memory fallback active', failDiag);
  _isConnected = false;
  _provider    = 'memory';
  lastDiag     = failDiag;
  return failDiag;
}

// ── Unified cache helpers (Redis → fallback transparent) ──────────
export async function cacheSet(key: string, value: string, ttlSec = 3600): Promise<void> {
  if (!circuit.canAttempt()) { memCache.set(key, value, ttlSec); return; }
  try {
    if (upClient)      { await upClient.set(key, value, { ex: ttlSec }); circuit.onSuccess(); return; }
    if (ioClient && _isConnected) { await ioClient.set(key, value, 'EX', ttlSec); circuit.onSuccess(); return; }
    memCache.set(key, value, ttlSec);
  } catch { circuit.onFailure(); memCache.set(key, value, ttlSec); }
}

export async function cacheGet(key: string): Promise<string | null> {
  if (!circuit.canAttempt()) return memCache.get(key);
  try {
    if (upClient)      { const v = await upClient.get<string>(key); circuit.onSuccess(); return v; }
    if (ioClient && _isConnected) { const v = await ioClient.get(key); circuit.onSuccess(); return v; }
    return memCache.get(key);
  } catch { circuit.onFailure(); return memCache.get(key); }
}

export async function cacheDel(key: string): Promise<void> {
  if (!circuit.canAttempt()) { memCache.del(key); return; }
  try {
    if (upClient)      { await upClient.del(key); circuit.onSuccess(); return; }
    if (ioClient && _isConnected) { await ioClient.del(key); circuit.onSuccess(); return; }
    memCache.del(key);
  } catch { circuit.onFailure(); memCache.del(key); }
}

// ── Accessors ─────────────────────────────────────────────────────
export function getRedisDiagnostics(): RedisDiagnostics {
  return lastDiag ?? { connected: false, provider: 'memory', error: 'Not initialized', checkedAt: new Date().toISOString() };
}
export function isRedisConnected():  boolean      { return _isConnected; }
export function getCircuitState():   CircuitState  { return circuit.getState(); }
export function getMemCacheSize():   number        { return memCache.size(); }
export function getRedisProvider():  string        { return _provider; }

export async function closeRedis(): Promise<void> {
  if (ioClient) { await ioClient.quit().catch(() => ioClient?.disconnect()); ioClient = null; }
  upClient     = null;
  _isConnected = false;
  logger.info('Redis connection closed');
}
