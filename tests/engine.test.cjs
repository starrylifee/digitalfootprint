'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const E = require('../engine.js');
const D = require('../game-data.js');

function seed(n) {
  // Warm up the generator so consecutive small seeds cover the first choice, too.
  for (let i = 0; i < 4; i++) n = (n * 16807) % 2147483647;
  return () => (n = (n * 16807) % 2147483647) / 2147483647;
}
const state = idx => E.begin('별빛', { random: seed(idx || 132), now: 0 });
function board(s, miss = 0) {
  const group = E.currentBoard(s);
  assert.ok(group);
  assert.equal(E.advance(s), false);
  group.items.forEach((item, i) => {
    if (!item.hide && miss-- > 0) {
      assert.equal(E.mark(s, i), true);
      assert.equal(E.mark(s, i), false);
    }
  });
  group.items.forEach((item, i) => { if (item.hide) E.mark(s, i); });
  assert.equal(E.inspect(group).found, 3);
  assert.equal(E.mark(s, group.items.findIndex(x => !x.hide)), false);
}
function chatState(s) {
  board(s);
  assert.ok(E.advance(s));
  return s;
}
function answer(s, mistakes = 0) {
  const c = s.chats[s.cursor];
  assert.equal(E.advance(s), false);
  c.options.forEach((o, index) => {
    if (o.safe || mistakes-- <= 0) return;
    assert.ok(E.reply(s, index));
    assert.equal(E.advance(s), false);
    assert.equal(E.reply(s, c.options.findIndex(x => x.safe)), false);
    assert.ok(E.retry(s));
    assert.equal(E.reply(s, index), false);
    assert.equal(E.retry(s), false);
  });
  const correct = c.options.findIndex(x => x.safe);
  assert.ok(E.reply(s, correct));
  assert.equal(E.retry(s), false);
  assert.equal(E.reply(s, correct), false);
  assert.ok(E.advance(s));
}
function finish(s, wrong = [], delay = 65000, miss = 0) {
  board(s, miss);
  E.advance(s);
  for (let i = 0; i < 5; i++) answer(s, wrong[i] || 0);
  assert.equal(s.stage, 'pledge');
  assert.equal(E.advance(s), false);
  assert.equal(E.sign(s, '내정보는 내가 지킨다'), false);
  assert.equal(E.sign(s, D.pledge + ' '), false);
  assert.ok(E.sign(s, D.pledge.normalize('NFD')));
  assert.equal(E.sign(s, D.pledge), false);
  E.advance(s);
  for (let i = 0; i < 3; i++) {
    board(s, i === 1 ? miss : 0);
    E.advance(s, delay);
  }
  assert.equal(s.stage, 'result');
  assert.equal(E.advance(s), false);
  assert.equal(E.mark(s, 0), false);
  assert.equal(E.sign(s, D.pledge), false);
  return E.stats(s);
}
test('Every contact has three scenes and three distinct outcomes per scene', () => {
  assert.equal(D.conversations.length, 5);
  D.conversations.forEach(c => {
    assert.equal(c.variants.length, 3);
    c.variants.forEach(v => {
      assert.equal(v.options.filter(o => o.safe).length, 1);
      assert.equal(new Set(v.options.map(o => o.action)).size, 3);
      assert.equal(new Set(v.options.map(o => o.reply)).size, 3);
    });
  });
});
test('All first choices right give 100 even when the clock advances', () => {
  const fast = finish(state());
  const slow = finish(state(), [], 5012000);
  assert.equal(fast.time, '01:05');
  assert.equal(slow.time, '83:32');
  assert.deepEqual({ ...fast, time: '' }, { ...slow, time: '' });
  assert.equal(fast.score, 100);
  assert.equal(fast.first, 5);
  assert.equal(fast.percent, 100);
  assert.equal(fast.retried + fast.mistakes, 0);
});
test('Two wrong actions per chat count as ten mistakes and five retries', () => {
  const s = finish(state(), [2, 2, 2, 2, 2]);
  assert.deepEqual([s.first, s.retried, s.wrong, s.percent, s.score], [0, 5, 10, 0, 75]);
});
test('First try accuracy stays 60% after two fixes. The same field counts only once', () => {
  const s = finish(state(), [1, 0, 0, 1], 62700, 1);
  assert.deepEqual([s.first, s.retried, s.wrong, s.percent, s.score, s.mistakes], [3, 2, 2, 60, 88, 4]);
  assert.deepEqual(s.parts.map(p => p.score), [14, 40, 5, 29]);
});
test('Manual inbox switches keep failed attempts and wrap back to unanswered items', () => {
  const s = chatState(state());
  const x = s.chats[0].options.findIndex(o => !o.safe);
  E.reply(s, x);
  assert.ok(E.openChat(s, 4));
  answer(s);
  assert.equal(s.cursor, 0);
  assert.ok(s.chats[0].pending);
  assert.ok(E.retry(s));
  assert.equal(E.reply(s, x), false);
  assert.equal(E.openChat(s, 4), false);
  assert.ok(E.openChat(s, 3));
  answer(s);
  answer(s);
  answer(s);
  assert.equal(s.stage, 'chat');
  assert.equal(s.cursor, 2);
  answer(s);
  assert.equal(s.stage, 'pledge');
  assert.equal(E.stats(s).retried, 1);
});
test('Nothing can be picked outside the active stage', () => {
  const s = state();
  for (const index of [-1, '0', 6, NaN, null]) assert.equal(E.mark(s, index), false);
  assert.equal(E.reply(s, 0), false);
  assert.equal(E.openChat(s, 2), false);
  assert.equal(E.sign(s, D.pledge), false);
  chatState(s);
  assert.equal(E.mark(s, 0), false);
  assert.equal(E.openChat(s, 6), false);
  for (const index of [-1, 3, '0', NaN]) assert.equal(E.reply(s, index), false);
});
test('Repeated play changes the five conversations and all 18 posts in one run are distinct', () => {
  const seen = new Set();
  for (let i = 1; i <= 500; i++) {
    const s = state(i);
    const previous = s.chats.map(c => c.variant);
    const r = E.begin('  ', { random: seed(i + 9137), previous });
    assert.ok(r.name);
    r.chats.forEach((c, j) => {
      assert.notEqual(c.variant, previous[j]);
      seen.add(c.id + c.variant);
    });
    assert.equal(new Set(s.rounds.flatMap(b => b.items.map(x => x.text))).size, 18);
    assert.ok(s.rounds.every(b => b.goal === 3 && b.items.length === 6));
    assert.equal(finish(s, [0, 1, 2, 1, 0]).score, 85);
  }
  assert.equal(seen.size, 15);
});

test('Old records stay unchanged, new records only contain the last ten finishes', () => {
  const old = JSON.stringify([{name:'봄',score:8123,level:4,time:'07:45',date:'2025-03-05'}]);
  const rows = new Map([['dfh_history_v1',old]]);
  const storage = { getItem(k) { return rows.get(k) ?? null; }, setItem(k,v) { rows.set(k,v); } };
  for (let i = 0; i < 14; i++) {
    const s = state(i + 1);
    s.name = '구름' + i;
    assert.equal(E.save(storage,s), false);
    finish(s);
    assert.ok(E.save(storage,s));
    assert.equal(E.save(storage,s), false);
  }
  assert.equal(E.records(storage,true)[0].score, 8123);
  assert.equal(rows.get('dfh_history_v1'), old);
  assert.equal(E.records(storage).length, 10);
  assert.equal(E.records(storage)[0].name, '구름4');
  assert.deepEqual(Object.keys(E.records(storage)[0]).sort(), ['date','name','score','time']);
});
test('Storage denial, corrupt JSON and quota errors never block completion', () => {
  const s = state();
  finish(s);
  const deny = () => { throw new Error('failed'); };
  for (const o of [undefined, {getItem:deny}, {getItem:()=>'{', setItem:deny},
      {getItem:()=>'null', setItem:deny}, {getItem:()=>null, setItem:deny}]) {
    assert.equal(E.save(o,s), false);
    assert.equal(E.stats(s).score, 100);
  }
});
