export interface MemorySnapshot {
  rssMB: number;
  heapUsedMB: number;
  heapTotalMB: number;
  externalMB: number;
  arrayBuffersMB: number;
}

const toMB = (bytes: number): number => Math.round((bytes / 1024 / 1024) * 10) / 10;

export function getMemorySnapshot(): MemorySnapshot {
  const m = process.memoryUsage();
  return {
    rssMB: toMB(m.rss),
    heapUsedMB: toMB(m.heapUsed),
    heapTotalMB: toMB(m.heapTotal),
    externalMB: toMB(m.external),
    arrayBuffersMB: toMB(m.arrayBuffers),
  };
}

/**
 * Logs concise, structured process memory metrics without any PII or query text.
 */
export function logMemory(event: string, meta?: Record<string, string | number | boolean>): void {
  const snap = getMemorySnapshot();
  console.log(
    JSON.stringify({
      tag: 'MEMORY',
      event,
      ...snap,
      ...(meta ? { meta } : {}),
    })
  );
}

/**
 * Starts a low-overhead periodic memory logger (default: every 5 minutes).
 * Unref'd so it never prevents clean process exit.
 */
export function startMemoryMonitor(intervalMs = Number(process.env.MEMORY_LOG_INTERVAL_MS) || 5 * 60 * 1000): NodeJS.Timeout {
  const timer = setInterval(() => {
    logMemory('periodic_heartbeat');
  }, Math.max(30_000, intervalMs));
  timer.unref();
  return timer;
}
