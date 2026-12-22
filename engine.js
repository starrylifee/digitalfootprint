(function (root) {
  'use strict';
  const node = typeof module !== 'undefined' && module.exports;
  const data = node ? require('./game-data.js') : root.HeroData;
  const choose = (items, random) => items[Math.floor(random() * items.length)];
  function shuffle(items, random) {
    const out = items.slice();
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  }
  function nickname(random = Math.random) {
    const adjectives = ['빛나는', '신나는', '빠른', '멋진', '당찬', '용감한', '웃는', '씩씩한', '힘센'];
    const names = ['번개', '토끼', '구름', '고래', '별똥별', '레몬', '푸딩', '젤리', '다람쥐', '라임'];
    return choose(adjectives, random) + choose(names, random);
  }
  function board(items) {
    return { items, selected: [], last: null, goal: items.filter(item => item.hide).length };
  }
  function inspect(b) {
    const found = b.selected.filter(i => b.items[i].hide).length;
    return { found, mistakes: b.selected.length - found, done: found === b.goal };
  }
  function begin(name, { random = Math.random, now = Date.now(), previous = [] } = {}) {
    const chats = data.conversations.map((person, i) => {
      const { variants, ...info } = person;
      const variant = choose(variants.map((_, j) => j).filter(j => j !== previous[i]), random);
      const story = variants[variant];
      return { ...info, variant, ...story, options: shuffle(story.options, random),
        picks: [], pending: false, solved: false };
    });
    const pairs = shuffle(data.pairs, random);
    const rounds = [0, 3, 6].map(start =>
      board(shuffle(pairs.slice(start, start + 3).flat(), random)));
    return {
      name: name.trim().slice(0, 10) || nickname(random), start: now, end: null,
      stage: 'profile', profile: board(shuffle(data.profile, random)),
      chats, cursor: 0, signed: false, rounds, round: 0
    };
  }
  function currentBoard(state) {
    if (state.stage === 'profile') return state.profile;
    if (state.stage === 'cleanup') return state.rounds[state.round];
    return null;
  }
  function mark(state, index) {
    const b = currentBoard(state);
    if (!b || !Number.isInteger(index) || !b.items[index] || inspect(b).done || b.selected.includes(index)) return false;
    b.selected.push(index);
    b.last = index;
    return true;
  }
  function reply(state, index) {
    const chat = state.chats[state.cursor];
    if (state.stage !== 'chat' || chat.pending || chat.solved ||
      !Number.isInteger(index) || !chat.options[index] || chat.picks.includes(index)) return false;
    chat.picks.push(index);
    chat.pending = true;
    chat.solved = chat.options[index].safe;
    return true;
  }
  function retry(state) {
    const chat = state.chats[state.cursor];
    if (state.stage !== 'chat' || !chat.pending || chat.solved) return false;
    chat.pending = false;
    return true;
  }
  function openChat(state, index) {
    if (state.stage !== 'chat' || !Number.isInteger(index) || !state.chats[index] ||
        state.chats[index].solved || index === state.cursor) return false;
    state.cursor = index;
    return true;
  }
  function sign(state, phrase) {
    if (state.stage !== 'pledge' || state.signed || phrase.normalize('NFC') !== data.pledge) return false;
    state.signed = true;
    return true;
  }
  function advance(state, now = Date.now()) {
    switch (state.stage) {
      case 'profile':
        if (!inspect(state.profile).done) return false;
        state.stage = 'chat';
        break;
      case 'chat':
        if (!state.chats[state.cursor].solved) return false;
        // 다른 대화를 먼저 열어도 아직 풀지 않은 상황으로 돌아온다.
        if (state.chats.every(c => c.solved)) state.stage = 'pledge';
        else {
          do { state.cursor = (state.cursor + 1) % state.chats.length; }
          while (state.chats[state.cursor].solved);
        }
        break;
      case 'pledge':
        if (!state.signed) return false;
        state.stage = 'cleanup';
        break;
      case 'cleanup':
        if (!inspect(state.rounds[state.round]).done) return false;
        if (state.round < state.rounds.length - 1) state.round++;
        else {
          state.end = Math.max(now, state.start);
          state.stage = 'result';
        }
        break;
      default: return false;
    }
    return true;
  }
  // 화면과 결과 파일이 같은 기록에서 점수를 계산한다. 시간은 표시용이다.
  function stats(state) {
    const first = state.chats.filter(c => c.solved && c.picks.length === 1).length;
    const retried = state.chats.filter(c => c.solved && c.picks.length > 1).length;
    const wrong = state.chats.reduce((n, c) => n + c.picks.length - Number(c.solved), 0);
    const p = inspect(state.profile);
    const rounds = state.rounds.map(inspect);
    const parts = [
      { name: '프로필', max: 15, score: Math.max(0, 5 * p.found - p.mistakes) },
      { name: '대화', max: 50, score: 10 * first + 5 * retried },
      { name: '약속', max: 5, score: state.signed ? 5 : 0 },
      { name: '발자국', max: 30, score: rounds.reduce((n, b) => n + (b.done ? 10 - b.mistakes : 0), 0) }
    ];
    const seconds = Math.floor((state.end === null ? 0 : state.end - state.start) / 1000);
    const pad = x => String(x).padStart(2, '0');
    const time = pad(Math.floor(seconds / 60)) + ':' + pad(seconds % 60);
    return { first, retried, wrong, time, parts, score: parts.reduce((n, p) => n + p.score, 0),
      percent: Math.round(first / state.chats.length * 100),
      mistakes: p.mistakes + wrong + rounds.reduce((sum, b) => sum + b.mistakes, 0) };
  }

  // 예전 점수는 시간 보너스가 있어 새 순위와 섞지 않는다. 이전 키에는 쓰지 않는다.
  const key = 'dfh_history_v2';
  const oldKey = 'dfh_history_v1';
  function records(storage, legacy = false) {
    try {
      const value = storage.getItem(legacy ? oldKey : key);
      const list = value === null ? [] : JSON.parse(value);
      if (!Array.isArray(list)) return null;
      return list.filter(r => r && typeof r.name === 'string' && Number.isFinite(r.score) &&
          typeof r.time === 'string' && typeof r.date === 'string')
        .map(r => ({ name: r.name.slice(0, 20), score: r.score, date: r.date.slice(0, 24), time: r.time.slice(0, 12) }));
    } catch { return null; }
  }
  function save(storage, state) {
    if (state.stage !== 'result' || state.recorded) return false;
    const list = records(storage);
    if (list === null) return false;
    const { score, time } = stats(state);
    const d = new Date(state.end);
    const date = [d.getFullYear(), d.getMonth() + 1, d.getDate()].join('.');
    try {
      storage.setItem(key, JSON.stringify([...list, { name: state.name, score, time, date }].slice(-10)));
      state.recorded = true;
      return true;
    } catch { return false; }
  }
  const engine = { nickname, begin, currentBoard, inspect, mark, reply, retry, openChat, sign, advance, stats, records, save };
  if (node) module.exports = engine;
  else root.HeroGame = Object.freeze(engine);
})(globalThis);
