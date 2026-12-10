const assert = require('node:assert'); const server = require('../server.js');
server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}`, get = p => fetch(base + p);
  try {
    assert.strictEqual((await get('/')).status, 200);
    assert.strictEqual((await get('/audio.js')).status, 200);
    assert.strictEqual((await get('/sounds-data.js')).status, 200);
    const mp3 = await get('/sounds/click.mp3'); assert.strictEqual(mp3.headers.get('content-type'), 'audio/mpeg');
    for (const p of ['/server.js', '/README.md', '/PLAN.md', '/sounds/../server.js', '/%2e%2e/server.js', '/%E0%A4%A']) assert.strictEqual((await get(p)).status, 404, p);
    assert.strictEqual((await fetch(base + '/api/notion/query', { method: 'POST', body: '{}' })).status, 400);
    assert.ok((await get('/')).headers.get('content-security-policy'));
    console.log('smoke tests passed');
  } catch (e) { console.error(e); process.exitCode = 1; } finally { server.close(); }
});
