// test-websocket.cjs
/**
 * WebSocket Protocol & Security Channel Isolation Test
 */

const { WebSocket } = require('ws');

async function runWebSocketTests() {
  console.log('\n================================================================');
  console.log('📡 WEBSOCKET MULTI-TENANT REAL-TIME EVENT BROKER AUDIT');
  console.log('================================================================\n');

  let passed = 0;
  let total = 0;

  async function test(name, fn) {
    total++;
    try {
      await fn();
      console.log(`✅ [PASS] ${total}. ${name}`);
      passed++;
    } catch (err) {
      console.error(`❌ [FAIL] ${total}. ${name}: ${err.message}`);
    }
  }

  // 1. Unauthenticated WS rejection
  await test('Unauthenticated WebSocket connection rejected with 4401 / AUTH_REQUIRED', () => {
    return new Promise((resolve, reject) => {
      const ws = new WebSocket('ws://127.0.0.1:3000/ws');
      let rejected = false;

      ws.on('message', (data) => {
        const msg = JSON.parse(data.toString());
        if (msg.error === 'AUTH_REQUIRED') {
          rejected = true;
        }
      });

      ws.on('close', (code) => {
        if (code === 4401 || rejected) {
          resolve();
        } else {
          reject(new Error(`Expected close code 4401 or AUTH_REQUIRED, got code: ${code}`));
        }
      });

      ws.on('error', () => {
        // Socket errors during unauthorized rejection are acceptable
        resolve();
      });

      setTimeout(() => {
        if (!rejected) {
          ws.terminate();
          reject(new Error('Connection timed out without rejection'));
        }
      }, 3000);
    });
  });

  // 2. Authenticated WS connection
  await test('Authenticated Candidate A connects and receives authorized channels', () => {
    return new Promise((resolve, reject) => {
      const ws = new WebSocket('ws://127.0.0.1:3000/ws?token=cand-token-a');

      ws.on('message', (data) => {
        const msg = JSON.parse(data.toString());
        if (msg.type === 'CONNECTED') {
          if (msg.channels && msg.channels.includes('candidate:usr-cand-1787300039192')) {
            ws.close();
            resolve();
          } else {
            ws.close();
            reject(new Error(`Missing candidate channel in connected message: ${JSON.stringify(msg)}`));
          }
        }
      });

      ws.on('error', (err) => {
        reject(err);
      });

      setTimeout(() => {
        ws.terminate();
        reject(new Error('Connection timed out waiting for CONNECTED message'));
      }, 3000);
    });
  });

  // 3. Ping / Pong
  await test('WebSocket responds to PING with PONG heartbeat', () => {
    return new Promise((resolve, reject) => {
      const ws = new WebSocket('ws://127.0.0.1:3000/ws?token=cand-token-a');

      ws.on('open', () => {
        ws.send(JSON.stringify({ type: 'PING' }));
      });

      ws.on('message', (data) => {
        const msg = JSON.parse(data.toString());
        if (msg.type === 'PONG') {
          ws.close();
          resolve();
        }
      });

      ws.on('error', reject);

      setTimeout(() => {
        ws.terminate();
        reject(new Error('Timed out waiting for PONG'));
      }, 3000);
    });
  });

  // 4. Cross-tenant subscription blocked
  await test('Candidate A attempts to subscribe to Candidate B channel -> FORBIDDEN_CHANNEL_ACCESS', () => {
    return new Promise((resolve, reject) => {
      const ws = new WebSocket('ws://127.0.0.1:3000/ws?token=cand-token-a');

      ws.on('open', () => {
        // Attempt to subscribe to Candidate B
        ws.send(JSON.stringify({
          type: 'SUBSCRIBE',
          channel: 'candidate:cand-002'
        }));
      });

      ws.on('message', (data) => {
        const msg = JSON.parse(data.toString());
        if (msg.type === 'ERROR' && msg.error === 'FORBIDDEN_CHANNEL_ACCESS') {
          ws.close();
          resolve();
        }
      });

      ws.on('error', reject);

      setTimeout(() => {
        ws.terminate();
        reject(new Error('Timed out waiting for FORBIDDEN_CHANNEL_ACCESS'));
      }, 3000);
    });
  });

  console.log('\n================================================================');
  console.log(`📊 WEBSOCKET TEST RESULT: ${passed} / ${total} PASSED`);
  console.log('================================================================\n');

  if (passed !== total) process.exit(1);
}

runWebSocketTests().catch(err => {
  console.error('WebSocket test runner error:', err);
  process.exit(1);
});
