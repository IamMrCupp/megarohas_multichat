'use strict';
// A channel's /live can point at a scheduled broadcast whose chat is open, and
// later at a different broadcast that is actually live. Following /live must
// notice that and move to the new chat; a direct video link must stay put.
const test = require('node:test');
const assert = require('node:assert/strict');
const { YouTubeSource } = require('../lib/youtube');

const UPCOMING = 'FAKEupcom01';
const LIVE = 'FAKElive001';

const livePage = id => id
  ? `<html><link rel="canonical" href="https://www.youtube.com/watch?v=${id}"></html>`
  : '<html><link rel="canonical" href="https://www.youtube.com/channel/UCfakefakefakefakefakefa"></html>';
const watchPage = (id, upcoming) => '<html><script>var ytInitialPlayerResponse = '
  + `{"playabilityStatus":{"status":"${upcoming ? 'LIVE_STREAM_OFFLINE' : 'OK'}"},"videoDetails":{"videoId":"${id}","isUpcoming":${upcoming}}};</script>`
  + '<script>var ytInitialData = '
  + `{"contents":{"twoColumnWatchNextResults":{"conversationBar":{"liveChatRenderer":{"continuations":[{"reloadContinuationData":{"continuation":"tok-${id}"}}]}}}}};`
  + '</script></html>';

// Fake YouTube: /live answers with whatever `state.live` is; everything else
// is a chat that answers with no messages. Records every URL asked for.
function fakeYouTube(state) {
  const calls = [];
  const fetch = async (url, opts = {}) => {
    calls.push(url);
    const u = new URL(url);
    if (u.pathname.endsWith('/live')) return new Response(livePage(state.live));
    if (u.pathname === '/watch') { const id = u.searchParams.get('v'); return new Response(watchPage(id, id === UPCOMING)); }
    if (u.pathname === '/live_chat') return new Response('<html></html>');
    if (u.pathname === '/oembed') return new Response('{}', { status: 404 });
    if (u.pathname === '/youtubei/v1/live_chat/get_live_chat') {
      const tok = JSON.parse(opts.body).continuation;
      return Response.json({ continuationContents: { liveChatContinuation: {
        continuations: [{ invalidationContinuationData: { continuation: tok, timeoutMs: 5000 } }], actions: [],
      } } });
    }
    throw new Error('unexpected fetch ' + url);
  };
  return { fetch, calls };
}

function source(url) {
  const statuses = [];
  const src = new YouTubeSource(url, {
    onMessage() {}, onRemove() {}, onRemoveAuthor() {}, onClear() {}, onMeta() {},
    onStatus: (s, text) => statuses.push([s, text]),
  });
  src._later = () => {}; // the test drives each step itself
  return { src, statuses };
}

test('follow /live: switches from a scheduled broadcast to the one that went live', async t => {
  const realFetch = globalThis.fetch;
  t.after(() => { globalThis.fetch = realFetch; });
  const state = { live: UPCOMING };
  const yt = fakeYouTube(state);
  globalThis.fetch = yt.fetch;

  const { src, statuses } = source('https://www.youtube.com/@somechannel');
  await src._resolve();
  assert.equal(src.videoId, UPCOMING);
  assert.equal(src.upcoming, true);
  assert.equal(src.continuation, `tok-${UPCOMING}`);

  // Not time yet: polls the chat it has without asking /live.
  yt.calls.length = 0;
  await src._poll();
  assert.equal(yt.calls.filter(u => u.endsWith('/live')).length, 0);

  // The channel goes live on another broadcast; a scheduled video is rechecked within seconds.
  state.live = LIVE;
  assert.ok(src.recheckAt - Date.now() <= 15000);
  src.recheckAt = 0;
  await src._poll();
  assert.equal(src.videoId, LIVE);
  assert.equal(src.upcoming, false);
  assert.equal(src.continuation, `tok-${LIVE}`);
  assert.deepEqual(statuses.at(-1), ['live', 'чат подключен']);
  // Now live, /live is looked at less often than while scheduled.
  assert.ok(src.recheckAt - Date.now() > 15000);
  src.stop();
});

test('follow /live: same video on recheck keeps the chat it has', async t => {
  const realFetch = globalThis.fetch;
  t.after(() => { globalThis.fetch = realFetch; });
  const state = { live: LIVE };
  const yt = fakeYouTube(state);
  globalThis.fetch = yt.fetch;

  const { src } = source('https://www.youtube.com/@somechannel/streams');
  await src._resolve();
  src.continuation = 'tok-later';
  src.recheckAt = 0;
  yt.calls.length = 0;
  await src._poll();
  assert.equal(src.videoId, LIVE);
  assert.equal(yt.calls.filter(u => u.endsWith('/watch?v=' + LIVE)).length, 0, 'no re-init');
  assert.equal(yt.calls.filter(u => u.endsWith('/@somechannel/live')).length, 1);
  src.stop();
});

test('follow /live: a broadcast that ended is dropped, and the next one is picked up', async t => {
  const realFetch = globalThis.fetch;
  t.after(() => { globalThis.fetch = realFetch; });
  const state = { live: LIVE };
  const yt = fakeYouTube(state);
  globalThis.fetch = yt.fetch;

  const { src, statuses } = source('https://www.youtube.com/@somechannel');
  await src._resolve();
  assert.equal(src.videoId, LIVE);
  assert.ok(src.recheckAt - Date.now() <= 30000, 'a live broadcast is rechecked within half a minute');

  // Stream ends: /live names no video, though the old chat would still answer.
  state.live = null;
  src.recheckAt = 0;
  await src._poll();
  assert.equal(src.videoId, null);
  assert.equal(statuses.at(-1)[0], 'offline');

  // Next broadcast starts.
  const NEXT = 'FAKEnext001';
  state.live = NEXT;
  await src._resolve();
  assert.equal(src.videoId, NEXT);
  assert.deepEqual(statuses.at(-1), ['live', 'чат подключен']);
  src.stop();
});

test('direct video link: never asks /live, even when the video is scheduled', async t => {
  const realFetch = globalThis.fetch;
  t.after(() => { globalThis.fetch = realFetch; });
  const yt = fakeYouTube({ live: LIVE });
  globalThis.fetch = yt.fetch;

  const { src } = source(`https://www.youtube.com/watch?v=${UPCOMING}`);
  await src._resolve();
  src.recheckAt = 0;
  await src._poll();
  await src._poll();
  assert.equal(src.videoId, UPCOMING);
  assert.equal(yt.calls.filter(u => u.endsWith('/live')).length, 0);
  src.stop();
});
