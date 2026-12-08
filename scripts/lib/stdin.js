'use strict';

const MAX_STDIN_BYTES = 2 * 1024 * 1024;

/**
 * Read a JSON hook payload from stdin. Resolves to { payload, error }.
 * Oversized or malformed input yields an empty payload plus an error string,
 * so callers can decide whether to fail open (advisory hooks) or closed.
 */
function readPayload(stream = process.stdin) {
  return new Promise(resolve => {
    let data = '';
    let bytes = 0;
    let tooBig = false;
    if (stream.isTTY) {
      resolve({ payload: {}, error: null });
      return;
    }
    stream.setEncoding('utf8');
    stream.on('data', chunk => {
      bytes += Buffer.byteLength(chunk, 'utf8');
      if (bytes > MAX_STDIN_BYTES) { tooBig = true; return; }
      data += chunk;
    });
    stream.on('error', err => resolve({ payload: {}, error: `stdin read failed: ${err.message}` }));
    stream.on('end', () => {
      if (tooBig) { resolve({ payload: {}, error: `stdin exceeded ${MAX_STDIN_BYTES} bytes` }); return; }
      if (!data.trim()) { resolve({ payload: {}, error: null }); return; }
      try {
        resolve({ payload: JSON.parse(data), error: null });
      } catch (err) {
        resolve({ payload: {}, error: `invalid JSON on stdin: ${err.message}` });
      }
    });
  });
}

module.exports = { readPayload, MAX_STDIN_BYTES };
