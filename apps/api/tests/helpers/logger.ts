import { Writable } from 'node:stream';

import pino, { type Logger } from 'pino';

export interface CapturingLogger {
  entries: Record<string, unknown>[];
  logger: Logger;
}

export function createCapturingLogger(): CapturingLogger {
  const entries: Record<string, unknown>[] = [];
  const stream = new Writable({
    write(chunk, _encoding, callback) {
      entries.push(JSON.parse(chunk.toString()) as Record<string, unknown>);
      callback();
    },
  });

  return { entries, logger: pino(stream) };
}
