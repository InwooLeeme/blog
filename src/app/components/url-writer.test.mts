import assert from 'node:assert/strict';
import test from 'node:test';
import { createUrlWriter } from './url-writer.ts';

function fakeHost({ fails = false } = {}) {
  const timers = new Map<number, () => void>();
  const writes: string[] = [];
  let id = 0;
  const host = {
    location: { href: 'https://blog.test/blog?utm=1' },
    history: {
      state: null,
      replaceState(_state: unknown, _unused: string, url: URL) {
        if (fails) throw new Error('SecurityError');
        writes.push(url.search);
        host.location.href = url.href;
      },
    },
    setTimeout(handler: () => void) { timers.set(++id, handler); return id; },
    clearTimeout(timer: number) { timers.delete(timer); },
  };
  const tick = () => [...timers.values()].forEach((run) => run());
  return { host, writes, tick };
}

test('연달아 예약하면 마지막 값만 한 번 적는다', () => {
  const { host, writes, tick } = fakeHost();
  const writer = createUrlWriter(() => host, 250);
  for (const q of ['b', 'bf', 'bfs']) writer.schedule(() => `q=${q}`);
  assert.deepEqual(writes, []);
  tick();
  writer.flush();
  assert.deepEqual(writes, ['?q=bfs']);
});

test('replaceState가 예외를 던져도 밖으로 새지 않는다', () => {
  const { host } = fakeHost({ fails: true });
  const writer = createUrlWriter(() => host, 250);
  writer.schedule(() => 'q=a');
  assert.doesNotThrow(writer.flush);
});

test('그사이 주소가 바뀌었거나 취소했으면 적지 않는다', () => {
  const { host, writes, tick } = fakeHost();
  const writer = createUrlWriter(() => host, 250);
  writer.schedule(() => 'q=a');
  host.location.href = 'https://blog.test/notes';
  tick();
  writer.schedule(() => 'q=b');
  writer.cancel();
  tick();
  assert.deepEqual(writes, []);
});
