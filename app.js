(function () {
  'use strict';
  const E = window.HeroGame;
  const A = window.HeroArt;
  const D = window.HeroData;
  const icon = window.heroIcon;
  const sole = window.heroPrint;
  const $ = selector => document.querySelector(selector);
  const app = $('#app');
  const popup = $('#popup');
  const stages = [['profile', '프로필'], ['chat', '대화'], ['pledge', '약속'], ['cleanup', '발자국']];
  const clean = s => String(s).replace(/[&<>"']/g, ch => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[ch]);
  let run, audio, lastFocus;
  let nick = E.nickname();
  let previous = [];
  let sound = false;
  let composing = false;
  let tiles = null;
  let draft = '';
  let saving = false;
  let storage;
  try { storage = window.localStorage; } catch { /* 차단된 환경에서도 게임을 계속한다. */ }
  const announce = message => { $('#announce').textContent = message; };

  function play(kind = 'hit') {
    if (!sound) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      audio ||= new AC();
      if (audio.state === 'suspended') audio.resume().catch(() => {});
      const notes = { hit: [523, 784], click: [659], try: [440, 370], win: [523, 659, 784, 1047] }[kind];
      notes.forEach((note, i) => {
        const wave = audio.createOscillator();
        const amp = audio.createGain();
        const start = audio.currentTime + i * 0.085;
        wave.frequency.value = note;
        wave.type = 'sine';
        amp.gain.setValueAtTime(0.0001, start);
        amp.gain.exponentialRampToValueAtTime(0.09, start + 0.012);
        amp.gain.exponentialRampToValueAtTime(0.0001, start + 0.25);
        wave.connect(amp).connect(audio.destination);
        wave.start(start);
        wave.stop(start + 0.26);
      });
    } catch { announce('이 기기에서는 효과음을 재생할 수 없어.'); }
  }

  function control(key, glyph, label, show = false, extra = '') {
    return `<button type="button" class="control${show ? ' labeled' : ''}" data-act="${key}" aria-label="${label}" title="${label}" ${extra}>
      ${icon(glyph)}${show ? `<span>${label}</span>` : ''}</button>`;
  }
  const audioButton = () => control('sound', sound ? 'sound' : 'quiet', sound ? '소리 끄기' : '소리 켜기');
  const stepButton = (text, action = 'next', style = '') =>
    `<button type="button" class="primary ${style}" data-act="${action}">${text}${icon('next')}</button>`;
  const mark = () => `<div class="logomark" aria-hidden="true">${sole()}${sole()}</div>`;
  const brand = () => `<div class="brand">${mark()}<span>디지털 발자국 <b>히어로즈</b></span></div>`;
  function header() {
    const index = stages.findIndex(([id]) => id === run.stage);
    return `<header class="mast">
      ${brand()}
      ${index === -1 ? '' : `<ol class="stages" aria-label="미션 진행">
        ${stages.map(([id, label], i) => `<li ${i === index ? 'aria-current="step"' : ''} class="${i < index ? 'done' : ''}">
        <span>${i < index ? icon('check') + '<span class="sr">완료</span>' : i + 1}</span>${label}</li>`).join('')}</ol>`}
      <div class="tools">${audioButton()}${index === -1 ? control('history', 'crown', '기록', true) : control('help', 'question', '도움말')}${control('home', 'home', '첫 화면')}</div>
    </header>`;
  }

  function landing() {
    return `<div class="landing">
      <section class="cover dots">
        <h1 tabindex="-1">디지털 발자국<span>히어로즈</span></h1>
        <img class="shoe" src="assets/shoe.svg" alt="" width="595" height="385">
        <div class="cover-prints" aria-hidden="true">${sole()}${sole()}${sole()}${sole()}</div>
      </section>
      <section class="entry">
        <div class="tools">
          ${control('history', 'crown', '기기 기록', true)}${control('help', 'question', '게임 방법', true)}${audioButton()}
        </div>
        <div id="join" class="join">
          <div class="buddies" aria-hidden="true">${A.friend}${A.family}${A.gamer}<i></i></div>
          <h2>준비됐어, <em>히어로?</em></h2>
          <p>내 정보를 지키는 네 가지 미션에 도전해 봐.</p>
          <div class="nick-line"><label for="nick">나의 별명</label><span id="nick-tip">진짜 이름은 비밀!</span></div>
          <div class="nick-input">
            <input id="nick" type="text" inputmode="text" maxlength="10" spellcheck="false" autocomplete="off" aria-describedby="nick-tip" value="${clean(nick)}" placeholder="별명을 써 줘">
            <button type="button" data-act="random" aria-label="다른 별명 뽑기" title="다른 별명 뽑기">${icon('dice')}</button>
          </div>
          <button type="button" id="start" class="primary jumbo" data-act="start">미션 시작${icon('next')}</button>
        </div>
      </section>
    </div>`;
  }

  function begin() {
    const raw = $('#nick').value.trim();
    nick = raw || E.nickname();
    beginAgain();
  }
  function count(b) {
    const { found } = E.inspect(b);
    return `<span class="counter">${icon('lock')}<b>${found}</b> / ${b.goal}<span class="sr">개 숨김</span></span>`;
  }
  function feedback(b, isProfile) {
    const { done } = E.inspect(b);
    const last = b.items[b.last];
    const finalRound = run.round === run.rounds.length - 1;
    const label = isProfile ? '대화 열기' : finalRound ? '결과 보기' : '다음 판';
    const message = !last ? (isProfile ? '숨길 정보를 누르면 자물쇠가 잠겨.' : '공개하면 안 될 게시물 3개를 눌러 봐.') :
      done ? isProfile ? '세 가지를 다 숨겼어!' :
        finalRound ? '모든 게시물을 확인했어!' : '세 가지를 다 숨겼어!' : last.reason;
    return `<div class="board-note ${done ? 'complete' : ''}">
      <span>${icon(done ? 'check' : 'light')}${message}</span>${done ? stepButton(label) : ''}
    </div>`;
  }
  function profile() {
    const b = run.profile;
    const { done } = E.inspect(b);
    return `<section class="scene profile">
      <div class="mission-title"><h1 tabindex="-1">나를 찾을 <em>단서 3개</em>를 숨겨 봐</h1>${count(b)}</div>
      <div class="profile-box panel">
        <div class="profile-id dots">
          <div class="profile-face"><img src="assets/shoe.svg" alt=""><span>${icon(done ? 'lock' : 'globe')}</span></div>
          <strong>${clean(run.name)}</strong>
          <p>${done ? '개인정보를 숨겼어!' : '누구나 볼 수 있는 프로필'}</p>
        </div>
        <div class="fields">
          ${b.items.map((item, i) => {
            const selected = b.selected.includes(i);
            const hidden = selected && item.hide;
            const kept = (selected || done) && !hidden;
            return `<button type="button" class="field ${hidden ? 'hidden' : kept ? 'kept' : ''}" data-act="item"
              data-i="${i}" ${done || selected ? 'disabled' : ''}>
              ${icon(item.icon)}<span class="label">${item.label}</span>
              <strong>${hidden ? '나만 보기' : item.text}</strong>
              <span class="visibility">${icon(hidden ? 'lock' : 'eye')}<span class="${kept ? '' : 'sr'}">${hidden ? '숨김' : kept ? '공개 유지' : '전체 공개'}</span></span></button>`;
          }).join('')}
        </div>
      </div>${feedback(b, true)}
    </section>`;
  }

  function inbox() {
    const { first, retried } = E.stats(run);
    return `<aside class="inbox" aria-label="대화 순서">
      <div class="inbox-title"><strong>우리 반 메신저</strong><span>${first + retried} / ${run.chats.length} 해결</span></div>
      <ol>${run.chats.map((c, i) => {
        const current = i === run.cursor;
        const status = c.solved ? (c.picks.length > 1 ? '다시 맞힘' : '처음에 맞힘') : current ? '대화 중' : '새 메시지';
        return `<li ${current ? 'aria-current="step"' : ''}>
          <button class="contact" data-act="contact" data-i="${i}" aria-label="${c.name} · ${status}${c.solved ? ' · 다시 보기' : ''}" ${current ? 'disabled' : ''}>
          <div class="avatar">${A[c.id]}</div>
          <span class="preview"><b>${c.name}</b><span>${c.message}</span></span>
          ${c.solved ? `<span class="badge ${c.picks.length > 1 ? 'again' : ''}">${icon(c.picks.length > 1 ? 'retry' : 'check')}</span>` :
            `<span class="unread">${current ? icon('chevron') : ''}</span>`}
          </button></li>`;
      }).join('')}</ol>
      <div class="tally"><span>${icon('check')}처음에 ${first}</span><span>${icon('retry')}다시 ${retried}</span></div>
    </aside>`;
  }
  function chatView() {
    const c = run.chats[run.cursor];
    const pick = c.options[c.picks.at(-1)];
    const isFriend = c.id === 'friend' || c.id === 'family';
    const visual = c.sticker === 'selfie' ?
      `<div class="selfie" role="img" aria-label="공원에서 나비와 토리가 같이 찍은 사진">${A.selfie}</div>` :
      `<span class="chat-sticker">${A[c.sticker]}</span>`;
    const after = c.pending ? `${isFriend ? `<div class="sent bubble">${pick.action}</div>` :
      `<div class="chosen-action"><small>내가 한 행동</small><strong>${pick.action}</strong></div>`}
      <div class="incoming follow"><span class="avatar">${isFriend ? A[c.id] : A.shield}</span>
      <div class="bubble">${!isFriend ? '<small>선택의 결과</small>' : ''}${pick.reply}</div></div>` : '';
    const done = run.chats.filter(chat => chat.solved).length;
    const next = done === run.chats.length ? '약속 쓰기' : '다음 대화';
    const choices = `<div class="answers"><h2>${pick ? '다시 선택해 봐' : isFriend ? '뭐라고 답할까?' : '어떻게 할까?'}</h2>
      ${c.options.map((option, i) => `<button class="answer" data-act="answer" data-i="${i}" ${c.picks.includes(i) ? 'disabled' : ''}>
        <span>${i + 1}</span><b>${option.action}</b>${icon(c.picks.includes(i) ? 'close' : 'chevron')}</button>`).join('')}</div>`;
    return `<section class="scene messenger panel">
      ${inbox()}
      <article class="thread ${c.pending ? 'answered' : ''}">
        <div class="chat-top"><div class="avatar">${A[c.id]}</div><h1 tabindex="-1">${c.name}</h1>
          <span>${c.who}</span><small>${icon('chat')}연습 대화</small><b>${done} / ${run.chats.length} 해결</b>
        </div>
        <div class="stream">
          <div class="incoming original"><span class="avatar">${A[c.id]}</span>
            <div class="media-text">${visual}<div class="bubble">${c.message}</div></div>
          </div>
          ${after}
        </div>
        ${!c.pending ? choices : `<div class="reaction ${c.solved ? 'success' : 'care'}">
          <div><h2 tabindex="-1">${icon(c.solved ? 'check' : 'retry')}${c.solved ? c.picks.length === 1 ? '한 번에 해결했어!' : '다시 골라 해결했어!' : '다른 방법을 찾아볼까?'}</h2><p>${c.tip}</p></div>
          ${c.solved ? stepButton(next) : `<button class="primary" data-act="retry">${icon('retry')}다시 고르기</button>`}
        </div>`}
      </article>
    </section>`;
  }

  const parts = D.pledge.split(' ');
  const tileOrder = [2, 0, 3, 1];
  function pledge() {
    const correct = run.signed;
    return `<section class="scene promise">
      <div class="mission-title"><h1 tabindex="-1">${correct ? '나와의 약속을 완성했어!' : '내 정보를 지키는 약속을 써 봐'}</h1></div>
      <div class="paper panel ${correct ? 'signed' : ''}">
        <div class="paper-head">${A.shield}<div><b>${clean(run.name)}</b>의 약속</div>
          ${!correct ? `<button class="switch" data-act="mode">${tiles ? icon('keyboard') + '직접 쓰기' : icon('grid') + '낱말로 쓰기'}</button>` : ''}</div>
        <div class="sample" aria-label="${D.pledge}">${Array.from(D.pledge).map(x => `<span aria-hidden="true">${x}</span>`).join('')}</div>
        ${correct ? `<div class="stamp">${icon('check')}약속 완료</div>` :
          tiles ? `<div class="tile-entry" aria-label="내가 고른 낱말">
            <span>${tiles.map(i => parts[i]).join(' ') || '낱말을 순서대로 눌러 봐'}</span>
            <button data-act="erase" aria-label="마지막 낱말 지우기" ${tiles.length ? '' : 'disabled'}>${icon('eraser')}</button></div>
            <div class="tile-row">${tileOrder.map(i => `<button data-act="word" data-i="${i}" ${tiles.includes(i) ? 'disabled' : ''}>${parts[i]}</button>`).join('')}</div>` :
          `<input id="promise" lang="ko" type="text" maxlength="32" value="${clean(draft)}" placeholder="여기에 따라 써 봐" aria-label="내 정보는 내가 지킨다 따라 쓰기" aria-describedby="writing-tip" spellcheck="false" autocomplete="off">`}
        ${!correct ? '<div id="writing-tip"></div>' : ''}
      </div>${correct ? stepButton('발자국 정리하기') : ''}
    </section>`;
  }
  function updateWriting(finished = true) {
    const text = tiles ? tiles.map(i => parts[i]).join(' ') : $('#promise').value.normalize('NFC');
    if (!tiles) draft = text;
    if (finished && E.sign(run, text)) {
      play('win');
      render();
      return;
    }
    let first = 0;
    while (first < text.length && text[first] === D.pledge[first]) first++;
    const error = first < text.length && finished;
    document.querySelectorAll('.sample span').forEach((span, index) => {
      span.className = index < first ? 'written' : index === first ? error ? 'mistype' : 'here' : '';
    });
    $('#writing-tip').textContent = error ?
      (tiles ? '낱말 순서를 확인해 봐. 뒤에서부터 지울 수 있어.' :
        first === D.pledge.length ? '맨 뒤에 글자가 더 있어.' : D.pledge[first] === ' ' ?
          '표시한 자리를 한 칸 띄어 봐.' : `표시한 곳을 ‘${D.pledge[first]}’로 고쳐 봐.`) :
      tiles ? '' : text === D.pledge ? '다 썼어! 엔터키를 눌러 봐.' : '띄어쓰기까지 똑같이 쓰면 완성이야.';
  }
  function cleanup() {
    const b = run.rounds[run.round];
    const { done } = E.inspect(b);
    return `<section class="scene cleanup">
      <div class="mission-title"><h1 tabindex="-1"><span class="round">${run.round + 1} / 3판</span> 어떤 발자국을 <em>숨길까?</em></h1>${count(b)}</div>
      <div class="posts">
        ${b.items.map((post, i) => {
          const selected = b.selected.includes(i);
          const hidden = selected && post.hide;
          const kept = (selected || done) && !post.hide;
          return `<button class="post ${hidden ? 'hidden' : kept ? 'kept' : ''}" data-act="item" data-i="${i}" ${selected || done ? 'disabled' : ''}>
            <div class="post-img">${A[post.art]}</div>
            <strong>${post.text}</strong>
            <span>${icon(hidden ? 'lock' : kept ? 'eye' : 'globe')}${hidden ? '숨겼어' : kept ? '공개 유지' : '전체 공개'}</span></button>`;
        }).join('')}
      </div>${feedback(b, false)}
    </section>`;
  }

  function results() {
    const stats = E.stats(run);
    return `<section class="scene results">
      <div class="result-card panel">
        <div class="prize dots">
          <p><b>${clean(run.name)}</b> 히어로</p>
          <h1 tabindex="-1">미션 <em>완료!</em></h1>
          <img src="assets/shoe.svg" width="595" height="385" alt="">
          <strong>${stats.score}<small>점</small></strong>
          <button class="score-link" data-act="score">${icon('clock')}${stats.time} <span>점수 자세히</span>${icon('chevron')}</button>
        </div>
        <div class="summary">
          <h2>내가 남긴 다섯 발자국</h2>
          <div class="print-list">${run.chats.map((c, i) => `<button data-act="review" data-i="${i}" class="${c.picks.length > 1 ? 'again' : 'first'}"
            aria-label="${c.name} 대화 다시 보기, ${c.picks.length > 1 ? '다시 맞힘' : '처음에 맞힘'}">${sole(c.picks.length > 1 ? 'retry' : 'yes')}<span>${c.name}</span></button>`).join('')}</div>
          <div class="stats-row"><span>${icon('check')}처음에 맞힘 <b>${stats.first}개</b></span>
            <span>${icon('retry')}다시 맞힘 <b>${stats.retried}개</b></span></div>
          <p>처음에 맞힌 비율 <strong>${stats.percent}%</strong> · 대화에서 틀린 횟수 <strong>${stats.wrong}번</strong></p>
          <button class="primary" data-act="download">${icon('down')}결과 이미지 저장</button>
          <div class="result-links"><button data-act="review">${icon('chat')}대화 다시 보기</button>
            <button data-act="again">${icon('retry')}한 번 더</button></div>
          <p class="save-info" role="status">${run.recorded ? '이 브라우저에 기록을 남겼어.' : '이 브라우저에는 기록이 안 남아. 이미지로 저장해 줘.'}</p>
        </div>
      </div>
    </section>`;
  }
  const views = { profile, chat: chatView, pledge, cleanup, result: results };
  function focusElement(el, scroll = false) {
    if (!el) return;
    el.focus({ preventScroll: true });
    if (scroll) {
      const rect = el.getBoundingClientRect();
      if (rect.bottom > innerHeight || rect.top < 0) el.scrollIntoView({ block: 'nearest' });
    }
  }
  function render(focus = 'heading') {
    const stage = run?.stage || 'home';
    document.body.dataset.view = stage;
    $('#policies').hidden = !!run;
    if (run && stage === 'result' && !run.recorded) E.save(storage, run);
    app.innerHTML = run ? header() + views[stage]() : landing();
    if (stage === 'pledge' && !run.signed) updateWriting(false);
    if (focus === 'heading') {
      window.scrollTo(0, 0);
      focusElement($('h1'));
    } else if (focus) focusElement($(focus), true);
  }

  function modal(title, html, wide = false) {
    if (!popup.open) lastFocus = document.activeElement;
    popup.className = wide ? 'wide' : '';
    popup.innerHTML = `<header><h2 id="popup-title" tabindex="-1">${title}</h2>${control('close', 'close', '닫기')}</header>
      <div class="detail">${html}</div>`;
    if (!popup.open) popup.showModal();
    popup.scrollTop = 0;
    focusElement($('#popup-title'));
  }
  function help() {
    const items = [
      ['eye', '프로필', '나를 알아낼 수 있는 정보 3개를 눌러 숨겨 봐.'],
      ['chat', '대화', '메시지를 읽고 답이나 행동을 골라. 실제로 전송되지는 않아.'],
      ['pencil', '약속', '약속을 따라 써 봐. 낱말을 순서대로 눌러도 돼.'],
      ['globe', '발자국', '게시물 6개 중 공개하면 안 될 3개를 찾아. 모두 세 판이야.']
    ];
    modal('게임 방법', `<p>인터넷에 남긴 글이나 사진을 <strong>디지털 발자국</strong>이라고 해.</p>
      <ol class="how">${items.map(([symbol, title, line]) => `<li>${icon(symbol)}<div><b>${title}</b>${line}</div></li>`).join('')}</ol>
      <p class="sub">시간은 점수에 들어가지 않아. 천천히 골라도 돼.</p>
      <button class="primary" data-act="close">알겠어</button>`);
  }
  function historyView(legacy = false) {
    const list = E.records(storage, legacy)?.reverse().sort((a, b) => b.score - a.score).slice(0, 10);
    const rows = list?.map((r, i) =>
      `<tr><td>${list.findIndex(x => x.score === r.score) + 1}</td><th scope="row">${clean(r.name)}</th><td>${r.score}</td><td>${clean(r.time)}</td><td>${clean(r.date)}</td></tr>`).join('');
    modal('이 기기의 기록', `<div class="tabs">
      <button data-act="history" aria-pressed="${!legacy}">지금 게임</button>
      <button data-act="old" aria-pressed="${legacy}">이전 게임</button></div>
      <p class="sub">${legacy ? '이전 점수는 시간 보너스를 포함해. 높은 점수 10개까지 보여 줘.' : '이 브라우저에서 마친 최근 10번의 기록이야. 같은 기기를 쓰는 친구도 볼 수 있어.'}</p>
      ${rows ? `<table><thead><tr><th>순위</th><th>별명</th><th>점수</th><th>시간</th><th>날짜</th></tr></thead>
      <tbody>${rows}</tbody></table>` : `<p class="empty">${!list ? '이 브라우저에서 기록을 읽을 수 없어.' : '아직 기록이 없어.'}</p>`}`, true);
  }
  function breakdown() {
    const s = E.stats(run);
    modal('내 점수', `<ul class="breakdown">${s.parts.map(p => `<li>${p.name}<span><b>${p.score}</b> / ${p.max}점</span></li>`).join('')}
        <li><b>합계</b><b>${s.score} / 100점</b></li></ul>
      <p>대화는 처음에 맞히면 10점, 다시 맞히면 5점이야.</p>
      <p>프로필과 발자국에서 공개해도 되는 걸 고르면 하나에 1점씩 빠져.</p>
      <p>전체 미션에서 잘못 고른 횟수는 <b>${s.mistakes}번</b>이야. 시간은 점수에 들어가지 않아.</p>`);
  }
  function review(index) {
    const chats = run.chats.filter(c => c.solved);
    const i = Number.isInteger(index) ? index : Math.max(0, chats.findIndex(c => c.picks.length > 1));
    const c = chats[i];
    modal('대화 다시 보기', `<div class="review-tabs">${chats.map((p, j) =>
      `<button aria-label="${p.name} 대화" aria-pressed="${i === j}" data-act="review" data-i="${j}">${A[p.id]}</button>`).join('')}</div>
      <h3>${c.topic}</h3><p>${c.name} · ${c.message}</p>
      <ol class="recap">${c.picks.map((id, j) => {
        const o = c.options[id];
        return `<li><small>${j + 1}번째 선택${o.safe ? ' · 해결' : ''}</small>
          <b>${o.action}</b><span>${o.reply}</span></li>`;
      }).join('')}</ol><p class="takeaway">${c.tip}</p>`, true);
  }
  function reset() {
    run = null;
    nick = E.nickname();
    render();
  }
  async function download(button) {
    if (saving) return;
    const message = $('.save-info');
    saving = true;
    button.disabled = true;
    try {
      await window.saveHeroCertificate(run);
      message.textContent = '결과를 JPG로 만들었어. 다운로드를 확인해 봐.';
    } catch {
      message.textContent = '이미지를 만들지 못했어. 다시 시도해 줘.';
    } finally {
      button.disabled = false;
      saving = false;
    }
  }

  function chooseItem(index) {
    if (!E.mark(run, index)) return;
    const b = E.currentBoard(run);
    const { done, found } = E.inspect(b);
    const item = b.items[index];
    const order = b.items.map((_, i) => (index + 1 + i) % b.items.length);
    const next = order.find(i => !b.selected.includes(i));
    const moved = document.activeElement.matches(':focus-visible');
    play(done ? 'win' : item.hide ? 'hit' : 'try');
    render(done ? '[data-act="next"]' : moved ? `[data-act="item"][data-i="${next}"]` : null);
    announce(`${item.reason} ${b.goal}개 중 ${found}개를 숨겼어.`);
  }
  function act(event) {
    const btn = event.target.closest('button[data-act]');
    if (!btn || btn.disabled) return;
    const i = Number(btn.dataset.i);
    switch (btn.dataset.act) {
      case 'start': if (!run) begin(); break;
      case 'help': help(); break;
      case 'sound':
        sound = !sound;
        play('click');
        btn.outerHTML = audioButton();
        focusElement($('[data-act="sound"]'));
        announce(sound ? '소리를 켰어.' : '소리를 껐어.');
        break;
      case 'history': historyView(); break;
      case 'old': historyView(true); break;
      case 'close': popup.close(); break;
      case 'home':
        if (run.stage === 'result') reset();
        else modal('첫 화면으로 갈까?', `<p>진행 중인 미션은 저장되지 않아.</p>
          <div class="confirm"><button data-act="leave">첫 화면으로</button>
          <button class="primary" data-act="close">계속하기</button></div>`);
        break;
      case 'leave': popup.close(); reset(); break;
      case 'random': {
        const el = $('#nick');
        let next = E.nickname();
        if (next === el.value) next = next === '힘센별' ? '날쌘별' : '힘센별';
        el.value = nick = next;
        play('click');
        announce('새 별명은 ' + next);
        break;
      }
      case 'item': chooseItem(i); break;
      case 'contact':
        if (run.chats[i].solved) review(run.chats.filter(c => c.solved).indexOf(run.chats[i]));
        else if (E.openChat(run, i)) render();
        break;
      case 'answer':
        if (E.reply(run, i)) {
          const c = run.chats[run.cursor];
          play(c.solved ? 'hit' : 'try');
          render('.reaction h2');
          announce(c.options[i].reply + ' ' + c.tip);
        }
        break;
      case 'retry':
        if (E.retry(run)) render('.answer:not(:disabled)');
        break;
      case 'next':
        if (E.advance(run)) {
          play(run.stage === 'result' ? 'win' : 'click');
          render();
        }
        break;
      case 'mode':
        tiles = tiles ? null : [];
        composing = false;
        render(tiles ? '[data-act="word"]' : '#promise');
        break;
      case 'word':
      case 'erase':
        if (!tiles || run.signed) break;
        if (Number.isInteger(i) && !tiles.includes(i)) tiles.push(i);
        else if (Number.isNaN(i)) tiles.pop();
        if (E.sign(run, tiles.map(j => parts[j]).join(' '))) {
          play('win');
          render();
        } else {
          play('click');
          render(tiles.length === parts.length ? '[data-act="erase"]' : '[data-act="word"]:not(:disabled)');
          updateWriting();
          announce(tiles.map(j => parts[j]).join(' ') + ' ' + $('#writing-tip').textContent);
        }
        break;
      case 'score': breakdown(); break;
      case 'review': review(i); break;
      case 'download': download(btn); break;
      case 'again': beginAgain(); break;
    }
  }
  function beginAgain() {
    run = E.begin(nick, { previous });
    previous = run.chats.map(c => c.variant);
    tiles = null;
    draft = '';
    composing = false;
    play();
    render();
  }
  app.addEventListener('compositionstart', e => {
    if (e.target.id === 'promise') composing = true;
  });
  app.addEventListener('compositionend', e => {
    if (e.target.id !== 'promise' || !e.target.isConnected) return;
    composing = false;
    updateWriting();
  });
  app.addEventListener('input', e => {
    if (e.target.id === 'promise' && e.target.isConnected) updateWriting(!composing && !e.isComposing);
  });
  app.addEventListener('click', act);
  popup.addEventListener('click', event => {
    if (event.target === popup) {
      const b = popup.getBoundingClientRect();
      if (event.clientX < b.left || event.clientX > b.right || event.clientY < b.top || event.clientY > b.bottom) popup.close();
    } else act(event);
  });
  popup.addEventListener('close', () => {
    if (lastFocus?.isConnected) focusElement(lastFocus);
    popup.replaceChildren();
  });
  document.addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.repeat || event.isComposing || $('dialog[open]')) return;
    if (!run && event.target.id === 'nick' && event.key === 'Enter' && event.keyCode !== 229) {
      event.preventDefault();
      begin();
    }
    if (run?.stage === 'chat' && /^[1-3]$/.test(event.key)) {
      const button = $(`[data-act="answer"][data-i="${Number(event.key) - 1}"]`);
      if (button && !button.disabled) button.click();
    }
  });
  render(null);
})();
