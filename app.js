// ==================== 뷰포트 높이 계산 (크롬북/모바일 대응) ====================
function setAppHeight() {
  const vh = window.innerHeight;
  document.documentElement.style.setProperty('--app-height', `${vh}px`);
}

window.addEventListener('resize', setAppHeight);
window.addEventListener('orientationchange', () => {
  setTimeout(setAppHeight, 100);
});
setAppHeight();

// 가상 키보드 감지
let initialHeight = window.innerHeight;
window.addEventListener('resize', () => {
  const currentHeight = window.innerHeight;
  const isKeyboardOpen = currentHeight < initialHeight * 0.75;
  document.body.classList.toggle('keyboard-open', isKeyboardOpen);
  
  if (isKeyboardOpen) {
    const activeElement = document.activeElement;
    if (activeElement && activeElement.tagName === 'INPUT') {
      setTimeout(() => {
        activeElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 100);
    }
  }
});

// ==================== CONFIG & STATE ====================

const gameState = {
  playerName: '',
  level: 1,
  xp: 0,
  score: 0,
  hp: 100,
  maxHp: 100,
  startTime: null,
  endTime: null,
  currentStage: 0,
  stage1Found: 0,
  quizIndex: 0,
  quizCorrect: 0,
  quizAttempts: 0,
  currentCorrectIndex: 0, // 섞인 퀴즈에서 정답 위치
  // Stage 4
  currentWave: 0,
  footprintsRemaining: 0,
  waveStartTime: null,
  stage4Score: 0,
  // 점수 계산 내역
  scoreBreakdown: {
    stage1: 0,
    stage2: 0,
    stage3: 0,
    stage4: 0,
    timeBonus: 0,
    penalty: 0
  }
};

const quizData = [
  {
    question: "🤔 모르는 사람이 온라인에서 '어디 살아?'라고 물어봤어요. 어떻게 해야 할까요?",
    options: [
      "정확한 주소를 알려준다",
      "대략적인 동네 이름만 알려준다",
      "대답하지 않고 무시한다",
      "가짜 주소를 알려준다"
    ],
    correct: 2,
    feedback: "모르는 사람에게는 어떤 위치 정보도 알려주면 안 돼요."
  },
  {
    question: "📸 친구가 내 사진을 SNS에 올리려고 해요. 어떻게 해야 할까요?",
    options: [
      "아무 말 없이 그냥 둔다",
      "올려도 되는지 먼저 물어봐 달라고 한다",
      "화를 내며 절대 안 된다고 한다",
      "나도 친구 사진을 마음대로 올린다"
    ],
    correct: 1,
    feedback: "다른 사람의 사진을 올릴 때는 반드시 허락을 받아야 해요."
  },
  {
    question: "🔐 좋은 비밀번호는 어떤 것일까요?",
    options: [
      "내 생일 (예: 20150523)",
      "간단한 숫자 (예: 123456)",
      "영문+숫자+특수문자 조합",
      "내 이름 (예: minsu)"
    ],
    correct: 2,
    feedback: "복잡한 조합의 비밀번호가 가장 안전해요."
  },
  {
    question: "📧 모르는 사람에게서 '경품 당첨' 메시지가 왔어요. 어떻게 할까요?",
    options: [
      "링크를 클릭해서 확인한다",
      "개인정보를 입력해서 경품을 받는다",
      "무시하거나 부모님께 알린다",
      "친구들에게 공유한다"
    ],
    correct: 2,
    feedback: "이런 메시지는 대부분 사기예요. 절대 클릭하지 마세요!"
  },
  {
    question: "💬 온라인 게임에서 누군가 '실제로 만나자'고 해요. 어떻게 할까요?",
    options: [
      "재미있을 것 같아서 만난다",
      "부모님 몰래 만난다",
      "절대 만나지 않고 부모님께 알린다",
      "친구와 함께 가면 괜찮다"
    ],
    correct: 2,
    feedback: "온라인에서 만난 사람을 실제로 만나면 매우 위험해요!"
  }
];

const npcData = [
  { name: "🤖 사이버가디언", level: 5, score: 2500, time: "01:45", date: "2024-01-15" },
  { name: "🦸 디지털히어로", level: 4, score: 2100, time: "02:10", date: "2024-01-14" },
  { name: "🛡️ 보안마스터", level: 4, score: 1800, time: "02:30", date: "2024-01-13" }
];

// 디지털 발자국 데이터
const footprintData = {
  // 제거해야 하는 디지털 발자국
  dangers: [
    { emoji: '👣', name: '디지털 발자국' },
    { emoji: '📍', name: '위치 기록' },
    { emoji: '🔍', name: '검색 기록' },
    { emoji: '💬', name: '채팅 기록' },
    { emoji: '📸', name: '사진 기록' },
    { emoji: '🛒', name: '구매 기록' },
    { emoji: '👁️', name: '방문 기록' },
    { emoji: '📧', name: '이메일 기록' },
    { emoji: '🎮', name: '게임 로그' },
    { emoji: '📱', name: '앱 사용기록' },
    { emoji: '🌐', name: '브라우저 기록' },
    { emoji: '📝', name: '작성 글' }
  ],
  // 누르면 안되는 안전한 것들
  safes: [
    { emoji: '🛡️', name: '보안 설정' },
    { emoji: '🔐', name: '비밀번호 변경' },
    { emoji: '✅', name: '2단계 인증' },
    { emoji: '💚', name: '개인정보 보호' },
    { emoji: '⭐', name: '안전한 검색' },
    { emoji: '🔒', name: '화면 잠금' }
  ]
};

// 웨이브 설정 (더 많이!)
const waveConfig = [
  { wave: 1, dangers: 8, safes: 3, label: '1차 웨이브', color: 'wave-1' },
  { wave: 2, dangers: 12, safes: 5, label: '2차 웨이브', color: 'wave-2' },
  { wave: 3, dangers: 16, safes: 6, label: '3차 웨이브', color: 'wave-3' }
];

// 스테이지별 학습 내용
const stageInfo = {
  1: {
    icon: '🔍',
    title: 'STAGE 1',
    subtitle: '위험 요소 탐색',
    content: `
      <div class="bg-purple-500/20 rounded-lg p-3 border border-purple-500/50">
        <p class="font-bold text-purple-300 mb-2">🎯 미션</p>
        <p>SNS 프로필에서 <strong class="text-red-400">위험한 개인정보 3가지</strong>를 찾아 터치하세요!</p>
      </div>
      <div class="bg-gray-800 rounded-lg p-3">
        <p class="font-bold text-yellow-300 mb-2">⚠️ 위험한 정보란?</p>
        <ul class="list-disc list-inside space-y-1 text-sm">
          <li>나쁜 사람이 <strong>나를 찾아올 수 있는</strong> 정보</li>
          <li>나쁜 사람이 <strong>나에게 연락할 수 있는</strong> 정보</li>
          <li><strong>사기</strong>나 <strong>범죄</strong>에 악용될 수 있는 정보</li>
        </ul>
      </div>
      <div class="bg-green-500/20 rounded-lg p-3 border border-green-500/50">
        <p class="font-bold text-green-300 mb-2">✅ 안전한 정보</p>
        <p class="text-sm">취미, 좋아하는 것 등은 공유해도 괜찮아요!</p>
      </div>
    `
  },
  2: {
    icon: '❓',
    title: 'STAGE 2',
    subtitle: '상황 판단 퀴즈',
    content: `
      <div class="bg-blue-500/20 rounded-lg p-3 border border-blue-500/50">
        <p class="font-bold text-blue-300 mb-2">🎯 미션</p>
        <p>다양한 상황에서 <strong class="text-cyan-400">올바른 선택</strong>을 해보세요!</p>
      </div>
      <div class="bg-gray-800 rounded-lg p-3">
        <p class="font-bold text-yellow-300 mb-2">💡 기억하세요!</p>
        <ul class="list-disc list-inside space-y-1 text-sm">
          <li>모르는 사람에게 <strong>개인정보 알려주지 않기</strong></li>
          <li>이상한 링크 <strong>클릭하지 않기</strong></li>
          <li>온라인에서 만난 사람 <strong>실제로 만나지 않기</strong></li>
          <li>어려운 일은 <strong>부모님께 알리기</strong></li>
        </ul>
      </div>
      <div class="bg-red-500/20 rounded-lg p-3 border border-red-500/50">
        <p class="font-bold text-red-300 mb-2">🔄 틀려도 괜찮아요!</p>
        <p class="text-sm">틀리면 다시 도전할 수 있어요. 천천히 생각해보세요!</p>
      </div>
    `
  },
  3: {
    icon: '⌨️',
    title: 'STAGE 3',
    subtitle: '보안 서약 타이핑',
    content: `
      <div class="bg-cyan-500/20 rounded-lg p-3 border border-cyan-500/50">
        <p class="font-bold text-cyan-300 mb-2">🎯 미션</p>
        <p>보안 서약 문장을 <strong class="text-purple-400">정확하게 타이핑</strong>하세요!</p>
      </div>
      <div class="bg-gray-800 rounded-lg p-3 text-center">
        <p class="text-xl font-black text-transparent bg-clip-text bg-gradient-to-r from-purple-300 to-cyan-300">"내 정보는 내가 지킨다"</p>
      </div>
      <div class="bg-purple-500/20 rounded-lg p-3 border border-purple-500/50">
        <p class="font-bold text-purple-300 mb-2">✨ 의미</p>
        <p class="text-sm">내 개인정보를 소중히 여기고, 스스로 지키겠다는 다짐이에요!</p>
      </div>
    `
  },
  4: {
    icon: '🧹',
    title: 'FINAL STAGE',
    subtitle: '디지털 발자국 지우기',
    content: `
      <div class="bg-orange-500/20 rounded-lg p-3 border border-orange-500/50">
        <p class="font-bold text-orange-300 mb-2">🎯 미션</p>
        <p><strong class="text-red-400">디지털 발자국</strong>만 찾아서 클릭해 지우세요!</p>
      </div>
      <div class="bg-gray-800 rounded-lg p-3">
        <p class="font-bold text-yellow-300 mb-2">👣 디지털 발자국이란?</p>
        <p class="text-sm mb-2">인터넷을 사용하면서 남기는 <strong>모든 흔적</strong>이에요:</p>
        <div class="grid grid-cols-3 gap-1 text-center text-xs">
          <span>📍 위치</span><span>🔍 검색</span><span>💬 채팅</span>
          <span>📸 사진</span><span>🛒 구매</span><span>👁️ 방문</span>
        </div>
      </div>
      <div class="bg-green-500/20 rounded-lg p-3 border border-green-500/50">
        <p class="font-bold text-green-300 mb-2">🛡️ 안전한 것은 누르지 마세요!</p>
        <div class="flex flex-wrap gap-2 text-xs">
          <span class="bg-green-600/30 px-2 py-1 rounded">🛡️ 보안설정</span>
          <span class="bg-green-600/30 px-2 py-1 rounded">🔐 비밀번호변경</span>
          <span class="bg-green-600/30 px-2 py-1 rounded">✅ 2단계인증</span>
        </div>
      </div>
      <div class="bg-red-500/20 rounded-lg p-3 border border-red-500/50 text-center">
        <p class="text-sm"><strong>3개의 웨이브</strong>를 모두 클리어하세요!</p>
      </div>
    `
  }
};

// ==================== UTILITY FUNCTIONS ====================
function showToast(message, type = 'success') {
  const container = document.getElementById('toast-container');
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.textContent = message;
  container.appendChild(toast);
  
  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transition = 'opacity 0.3s';
    setTimeout(() => toast.remove(), 300);
  }, 2500);
}

function formatTime(seconds) {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}

function playSound(type) {
  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    
    const audioCtx = new AudioContext();
    const oscillator = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();
    
    oscillator.connect(gainNode);
    gainNode.connect(audioCtx.destination);
    
    const now = audioCtx.currentTime;

    if (type === 'levelup') {
      oscillator.type = 'sine';
      oscillator.frequency.setValueAtTime(523.25, now);
      oscillator.frequency.setValueAtTime(659.25, now + 0.1);
      oscillator.frequency.setValueAtTime(783.99, now + 0.2);
      gainNode.gain.setValueAtTime(0.25, now);
      gainNode.gain.exponentialRampToValueAtTime(0.01, now + 0.5);
      oscillator.start(now);
      oscillator.stop(now + 0.5);
    } else if (type === 'correct') {
      oscillator.type = 'sine';
      oscillator.frequency.setValueAtTime(880, now);
      gainNode.gain.setValueAtTime(0.15, now);
      gainNode.gain.exponentialRampToValueAtTime(0.01, now + 0.2);
      oscillator.start(now);
      oscillator.stop(now + 0.2);
    } else if (type === 'wrong') {
      oscillator.type = 'sawtooth';
      oscillator.frequency.setValueAtTime(150, now);
      gainNode.gain.setValueAtTime(0.15, now);
      gainNode.gain.exponentialRampToValueAtTime(0.01, now + 0.3);
      oscillator.start(now);
      oscillator.stop(now + 0.3);
    } else if (type === 'click') {
      oscillator.type = 'triangle';
      oscillator.frequency.setValueAtTime(600, now);
      gainNode.gain.setValueAtTime(0.08, now);
      gainNode.gain.exponentialRampToValueAtTime(0.01, now + 0.1);
      oscillator.start(now);
      oscillator.stop(now + 0.1);
    } else if (type === 'countdown') {
      oscillator.type = 'sine';
      oscillator.frequency.setValueAtTime(440, now);
      gainNode.gain.setValueAtTime(0.1, now);
      gainNode.gain.exponentialRampToValueAtTime(0.01, now + 0.15);
      oscillator.start(now);
      oscillator.stop(now + 0.15);
    } else if (type === 'wave') {
      oscillator.type = 'square';
      oscillator.frequency.setValueAtTime(330, now);
      oscillator.frequency.setValueAtTime(440, now + 0.1);
      oscillator.frequency.setValueAtTime(550, now + 0.2);
      gainNode.gain.setValueAtTime(0.15, now);
      gainNode.gain.exponentialRampToValueAtTime(0.01, now + 0.4);
      oscillator.start(now);
      oscillator.stop(now + 0.4);
    }
  } catch (e) {
    // Audio not supported
  }
}

function shuffleArray(array) {
  const arr = [...array];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

// ==================== 학습 모달 (X 버튼 방식) ====================
let modalCloseCallback = null;

function showLearnModal(stageNum, callback) {
  const info = stageInfo[stageNum];
  const modal = document.getElementById('learn-modal');
  const closeBtn = document.getElementById('modal-close-btn');
  
  document.getElementById('modal-icon').textContent = info.icon;
  document.getElementById('modal-title').textContent = info.title;
  document.getElementById('modal-subtitle').textContent = info.subtitle;
  document.getElementById('modal-content').innerHTML = info.content;
  
  const countdownEl = document.getElementById('countdown-display');
  let count = 5;
  countdownEl.textContent = count;
  
  // X 버튼 비활성화
  closeBtn.disabled = true;
  closeBtn.classList.add('opacity-30');
  
  modalCloseCallback = callback;
  
  modal.classList.remove('hidden');
  modal.classList.add('flex');
  
  const countdownInterval = setInterval(() => {
    count--;
    playSound('countdown');
    countdownEl.textContent = count;
    countdownEl.classList.remove('animate-countdown');
    void countdownEl.offsetWidth;
    countdownEl.classList.add('animate-countdown');
    
    if (count <= 0) {
      clearInterval(countdownInterval);
      countdownEl.textContent = '✓';
      // X 버튼 활성화
      closeBtn.disabled = false;
      closeBtn.classList.remove('opacity-30');
    }
  }, 1000);
}

function closeLearnModal() {
  const modal = document.getElementById('learn-modal');
  const closeBtn = document.getElementById('modal-close-btn');
  
  if (closeBtn.disabled) return;
  
  modal.classList.add('hidden');
  modal.classList.remove('flex');
  
  if (modalCloseCallback) {
    modalCloseCallback();
    modalCloseCallback = null;
  }
}

// ==================== UI UPDATE FUNCTIONS ====================
function updateHUD() {
  document.getElementById('hud-name').textContent = gameState.playerName;
  document.getElementById('hud-level').textContent = gameState.level;
  document.getElementById('hud-score').textContent = gameState.score;
  document.getElementById('xp-bar').style.width = `${gameState.xp}%`;
  document.getElementById('xp-text').textContent = `${gameState.xp}/100`;
  document.getElementById('hp-bar').style.width = `${(gameState.hp / gameState.maxHp) * 100}%`;
  document.getElementById('hp-text').textContent = `${gameState.hp}/${gameState.maxHp}`;
}

function addXP(amount) {
  gameState.xp += amount;
  
  while (gameState.xp >= 100 && gameState.level < 5) {
    gameState.xp -= 100;
    gameState.level++;
    showLevelUp();
  }
  
  if (gameState.level >= 5) {
    gameState.xp = Math.min(gameState.xp, 100);
  }
  
  updateHUD();
}

function addScore(amount) {
  gameState.score += amount;
  updateHUD();
}

function takeDamage(amount) {
  gameState.hp = Math.max(0, gameState.hp - amount);
  updateHUD();
  document.getElementById('game-screen').classList.add('animate-shake');
  setTimeout(() => {
    document.getElementById('game-screen').classList.remove('animate-shake');
  }, 500);
}

function showLevelUp() {
  playSound('levelup');
  const overlay = document.getElementById('levelup-overlay');
  document.getElementById('new-level-display').textContent = `Lv. ${gameState.level}`;
  overlay.classList.remove('hidden');
  overlay.classList.add('flex');
  
  setTimeout(() => {
    overlay.classList.add('hidden');
    overlay.classList.remove('flex');
  }, 2000);
}

function showScreen(screenId) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  document.getElementById(screenId).classList.add('active');
  
  const screen = document.getElementById(screenId);
  if (screen) {
    screen.scrollTop = 0;
  }
}

function showStage(stageNum) {
  document.querySelectorAll('.stage').forEach(s => s.classList.add('hidden'));
  const stage = document.getElementById(`stage${stageNum}`);
  if (stage) {
    stage.classList.remove('hidden');
  }
  gameState.currentStage = stageNum;
  
  const stageContent = document.querySelector('.stage-content');
  if (stageContent) {
    stageContent.scrollTop = 0;
    // Stage 4가 아니면 스크롤 허용
    if (stageNum !== 4) {
      stageContent.classList.remove('no-scroll');
    }
  }
}

// ==================== TIMER ====================
let timerInterval = null;

function startTimer() {
  gameState.startTime = Date.now();
  timerInterval = setInterval(() => {
    const elapsed = Math.floor((Date.now() - gameState.startTime) / 1000);
    document.getElementById('timer').textContent = formatTime(elapsed);
  }, 1000);
}

function stopTimer() {
  if (timerInterval) {
    clearInterval(timerInterval);
    timerInterval = null;
  }
  gameState.endTime = Date.now();
}

function getElapsedTime() {
  if (gameState.startTime && gameState.endTime) {
    return Math.floor((gameState.endTime - gameState.startTime) / 1000);
  }
  return 0;
}

// ==================== STAGE 1: FIND DANGERS ====================
function initStage1() {
  showLearnModal(1, () => {
    showStage(1);
    gameState.stage1Found = 0;
    document.getElementById('found-count').textContent = '발견: 0/3';
    
    ['danger1', 'danger2', 'danger3'].forEach(id => {
      const el = document.getElementById(id);
      el.dataset.found = 'false';
      el.classList.remove('line-through', 'opacity-50');
      
      el.ontouchend = (e) => {
        e.preventDefault();
        e.stopPropagation();
        foundDanger(id);
      };
      
      el.onclick = (e) => {
        e.stopPropagation();
        foundDanger(id);
      };
    });
    
    document.querySelectorAll('.profile-item').forEach(item => {
      const isSafe = item.dataset.safe === 'true';
      const dangerElement = item.querySelector('.danger-item');
      
      const handleInteraction = (e) => {
        if (dangerElement && e.target.closest('.danger-item')) {
          return;
        }
        
        if (isSafe) {
          wrongClick();
        } else {
          wrongClick();
        }
      };
      
      item.onclick = handleInteraction;
      item.ontouchend = (e) => {
        if (!e.target.closest('.danger-item')) {
          e.preventDefault();
          handleInteraction(e);
        }
      };
    });
  });
}

function foundDanger(id) {
  const el = document.getElementById(id);
  if (el.dataset.found === 'true') return;
  
  el.dataset.found = 'true';
  el.classList.add('line-through', 'opacity-50');
  gameState.stage1Found++;
  
  playSound('correct');
  addXP(30);
  addScore(300);
  gameState.scoreBreakdown.stage1 += 300;
  
  document.getElementById('found-count').textContent = `${gameState.stage1Found}/3`;
  
  showToast(`위험 요소 발견! +300 점수`, 'success');
  
  if (gameState.stage1Found >= 3) {
    setTimeout(() => {
      showToast('🎉 Stage 1 클리어!', 'success');
      setTimeout(() => initStage2(), 1500);
    }, 500);
  }
}

function wrongClick() {
  playSound('wrong');
  takeDamage(5);
  addScore(-50);
  gameState.scoreBreakdown.penalty += 50;
  showToast('❌ 잘못 터치! -50 점수', 'error');
}

// ==================== STAGE 2: QUIZ ====================
function initStage2() {
  showLearnModal(2, () => {
    showStage(2);
    gameState.quizIndex = 0;
    gameState.quizCorrect = 0;
    loadQuiz();
  });
}

function loadQuiz() {
  if (gameState.quizIndex >= quizData.length) {
    showToast(`🎉 Stage 2 클리어! 정답률: ${Math.round((gameState.quizCorrect / quizData.length) * 100)}%`, 'success');
    setTimeout(() => initStage3(), 1500);
    return;
  }
  
  gameState.quizAttempts = 0;
  
  const quiz = quizData[gameState.quizIndex];
  document.getElementById('quiz-progress').textContent = `문제: ${gameState.quizIndex + 1}/${quizData.length}`;
  document.getElementById('quiz-question').textContent = quiz.question;
  document.getElementById('quiz-feedback').classList.add('hidden');
  
  const optionsContainer = document.getElementById('quiz-options');
  optionsContainer.innerHTML = '';
  
  // 보기 순서 랜덤화: 원래 인덱스와 텍스트를 함께 섞기
  const shuffledOptions = quiz.options.map((option, originalIndex) => ({
    text: option,
    originalIndex: originalIndex
  }));
  shuffleArray(shuffledOptions);
  
  // 섞인 배열에서 정답의 새 위치 찾기
  gameState.currentCorrectIndex = shuffledOptions.findIndex(opt => opt.originalIndex === quiz.correct);
  
  shuffledOptions.forEach((option, displayIndex) => {
    const btn = document.createElement('button');
    btn.className = 'quiz-option w-full p-3 md:p-4 text-left cyber-border rounded-xl bg-gray-900/50 transition-all font-medium text-gray-200 text-sm md:text-base';
    btn.textContent = `${displayIndex + 1}. ${option.text}`;
    btn.dataset.displayIndex = displayIndex;
    btn.dataset.originalIndex = option.originalIndex;
    btn.onclick = () => selectAnswer(displayIndex, btn);
    btn.ontouchend = (e) => {
      e.preventDefault();
      selectAnswer(displayIndex, btn);
    };
    optionsContainer.appendChild(btn);
  });
}

function selectAnswer(displayIndex, clickedBtn) {
  const quiz = quizData[gameState.quizIndex];
  const buttons = document.querySelectorAll('.quiz-option');
  const feedback = document.getElementById('quiz-feedback');
  const correctDisplayIndex = gameState.currentCorrectIndex;
  
  if (displayIndex === correctDisplayIndex) {
    buttons.forEach((btn, i) => {
      btn.disabled = true;
      btn.onclick = null;
      btn.ontouchend = null;
      if (i === correctDisplayIndex) {
        btn.classList.add('correct');
      }
    });
    
    playSound('correct');
    gameState.quizCorrect++;
    
    if (gameState.quizAttempts === 0) {
      addXP(20);
      addScore(100);
      gameState.scoreBreakdown.stage2 += 100;
      feedback.innerHTML = `<p class="text-green-300">✅ 정답! ${quiz.feedback}</p><p class="text-cyan-300 text-sm mt-1">+100 점수</p>`;
    } else {
      addXP(10);
      addScore(50);
      gameState.scoreBreakdown.stage2 += 50;
      feedback.innerHTML = `<p class="text-green-300">✅ 정답! ${quiz.feedback}</p><p class="text-yellow-300 text-sm mt-1">+50 점수 (재시도)</p>`;
    }
    
    feedback.className = 'mt-4 p-3 md:p-4 rounded-lg bg-green-500/20 border border-green-500/50 font-bold text-sm md:text-base animate-slide-up';
    feedback.classList.remove('hidden');
    
    setTimeout(() => {
      feedback.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 100);
    
    setTimeout(() => {
      gameState.quizIndex++;
      loadQuiz();
    }, 2000);
    
  } else {
    gameState.quizAttempts++;
    
    playSound('wrong');
    takeDamage(5);
    addScore(-30);
    gameState.scoreBreakdown.penalty += 30;
    
    clickedBtn.classList.add('wrong', 'wrong-shake');
    clickedBtn.disabled = true;
    clickedBtn.onclick = null;
    clickedBtn.ontouchend = null;
    
    feedback.className = 'mt-4 p-3 md:p-4 rounded-lg bg-red-500/20 border border-red-500/50 font-bold text-sm md:text-base animate-slide-up';
    feedback.innerHTML = `<p class="text-red-300">❌ 틀렸어요! 다시 생각해보세요.</p><p class="text-gray-400 text-sm mt-1">-30 점수</p>`;
    feedback.classList.remove('hidden');
    
    setTimeout(() => {
      feedback.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 100);
    
    setTimeout(() => {
      feedback.classList.add('hidden');
    }, 1500);
  }
}

// ==================== STAGE 3: TYPING ====================
function initStage3() {
  showLearnModal(3, () => {
    showStage(3);
    const input = document.getElementById('typing-input');
    input.value = '';
    updateTypingProgress();
    
    setTimeout(() => {
      input.focus();
    }, 300);
    
    input.oninput = () => updateTypingProgress();
  });
}

function updateTypingProgress() {
  const target = '내 정보는 내가 지킨다';
  const input = document.getElementById('typing-input').value;
  
  let correct = 0;
  for (let i = 0; i < input.length && i < target.length; i++) {
    if (input[i] === target[i]) correct++;
  }
  
  const accuracy = input.length > 0 ? Math.round((correct / input.length) * 100) : 100;
  const progress = Math.round((correct / target.length) * 100);
  
  document.getElementById('accuracy').textContent = `${accuracy}%`;
  document.getElementById('accuracy').className = `text-xl md:text-2xl font-bold ${accuracy >= 80 ? 'text-green-400' : accuracy >= 50 ? 'text-yellow-400' : 'text-red-400'}`;
  document.getElementById('typing-progress').textContent = `${progress}%`;
  document.getElementById('typing-bar').style.width = `${progress}%`;
  
  if (input === target) {
    playSound('levelup');
    addXP(50);
    addScore(500);
    gameState.scoreBreakdown.stage3 += 500;
    showToast('🎉 Stage 3 클리어! +500 점수', 'success');
    document.getElementById('typing-input').blur();
    setTimeout(() => initStage4(), 1500);
  }
}

// ==================== STAGE 4: FOOTPRINT REMOVAL ====================
function initStage4() {
  showLearnModal(4, () => {
    showStage(4);
    // Stage 4는 스크롤 없이 화면에 맞춤
    document.querySelector('.stage-content').classList.add('no-scroll');
    gameState.currentWave = 0;
    gameState.stage4Score = 0;
    startWave(1);
  });
}

function startWave(waveNum) {
  gameState.currentWave = waveNum;
  gameState.waveStartTime = Date.now();
  
  const config = waveConfig[waveNum - 1];
  
  // 웨이브 표시 업데이트
  const waveIndicator = document.getElementById('wave-indicator');
  waveIndicator.className = `wave-indicator ${config.color} text-xs md:text-sm`;
  waveIndicator.innerHTML = `🌊 ${config.label}`;
  
  // 남은 발자국 수 표시
  gameState.footprintsRemaining = config.dangers;
  updateFootprintCount();
  
  // 필드 생성 (약간의 딜레이로 DOM 업데이트 대기)
  setTimeout(() => {
    generateFootprintField(config.dangers, config.safes);
  }, 100);
  
  playSound('wave');
  showToast(`🌊 ${config.label} - 발자국 ${config.dangers}개!`, 'success');
}

function generateFootprintField(dangerCount, safeCount) {
  const field = document.getElementById('footprint-field');
  field.innerHTML = '';
  
  const fieldRect = field.getBoundingClientRect();
  const itemSize = window.innerWidth >= 768 ? 60 : 50;
  const padding = 10;
  
  // 아이템 배열 생성
  const items = [];
  
  // 위험 발자국 추가
  const shuffledDangers = shuffleArray(footprintData.dangers);
  for (let i = 0; i < dangerCount; i++) {
    const danger = shuffledDangers[i % shuffledDangers.length];
    items.push({ ...danger, type: 'danger' });
  }
  
  // 안전 아이템 추가
  const shuffledSafes = shuffleArray(footprintData.safes);
  for (let i = 0; i < safeCount; i++) {
    const safe = shuffledSafes[i % shuffledSafes.length];
    items.push({ ...safe, type: 'safe' });
  }
  
  // 섞기
  const shuffledItems = shuffleArray(items);
  
  // 배치된 위치 저장 (겹침 방지)
  const positions = [];
  
  // 필드에 랜덤 배치
  shuffledItems.forEach((item, index) => {
    const el = document.createElement('div');
    el.className = `footprint-item ${item.type}-type`;
    el.textContent = item.emoji;
    el.dataset.type = item.type;
    el.dataset.name = item.name;
    el.dataset.index = index;
    
    // 랜덤 위치 계산 (겹침 최소화)
    let x, y, attempts = 0;
    const maxAttempts = 50;
    
    do {
      x = padding + Math.random() * (fieldRect.width - itemSize - padding * 2);
      y = padding + Math.random() * (fieldRect.height - itemSize - padding * 2);
      attempts++;
    } while (isOverlapping(x, y, positions, itemSize * 0.7) && attempts < maxAttempts);
    
    positions.push({ x, y });
    
    el.style.left = `${x}px`;
    el.style.top = `${y}px`;
    el.style.animationDelay = `${index * 0.05}s`;
    
    const handleClick = () => handleFootprintClick(el, item);
    el.onclick = handleClick;
    el.ontouchend = (e) => {
      e.preventDefault();
      handleClick();
    };
    
    field.appendChild(el);
  });
}

function isOverlapping(x, y, positions, minDistance) {
  for (const pos of positions) {
    const dx = x - pos.x;
    const dy = y - pos.y;
    const distance = Math.sqrt(dx * dx + dy * dy);
    if (distance < minDistance) return true;
  }
  return false;
}

function handleFootprintClick(el, item) {
  if (el.classList.contains('removed')) return;
  
  if (item.type === 'danger') {
    // 정답 - 발자국 제거
    el.classList.add('removed');
    playSound('correct');
    
    gameState.footprintsRemaining--;
    updateFootprintCount();
    
    // 점수 계산 (빠를수록 높은 점수)
    const elapsed = (Date.now() - gameState.waveStartTime) / 1000;
    const timeBonus = Math.max(10, 50 - Math.floor(elapsed));
    const score = 50 + timeBonus;
    
    gameState.stage4Score += score;
    gameState.scoreBreakdown.stage4 += score;
    addScore(score);
    addXP(5);
    
    // 웨이브 클리어 체크
    if (gameState.footprintsRemaining <= 0) {
      setTimeout(() => {
        if (gameState.currentWave < 3) {
          showToast(`✨ ${waveConfig[gameState.currentWave - 1].label} 클리어!`, 'success');
          setTimeout(() => startWave(gameState.currentWave + 1), 1000);
        } else {
          // Stage 4 완료
          showToast(`🎉 Final Stage 클리어!`, 'success');
          addXP(50);
          setTimeout(() => endGame(), 1500);
        }
      }, 300);
    }
    
  } else {
    // 오답 - 안전한 것 클릭
    el.classList.add('wrong-click');
    playSound('wrong');
    takeDamage(10);
    addScore(-100);
    gameState.scoreBreakdown.penalty += 100;
    
    showToast(`❌ ${item.name}은(는) 안전해요!`, 'error');
    
    setTimeout(() => {
      el.classList.remove('wrong-click');
    }, 300);
  }
}

function updateFootprintCount() {
  const countEl = document.getElementById('footprint-count');
  countEl.textContent = `남은: ${gameState.footprintsRemaining}`;
}

// ==================== GAME END & RESULTS ====================
function endGame() {
  stopTimer();
  
  const elapsed = getElapsedTime();
  const timeStr = formatTime(elapsed);
  const date = new Date().toLocaleDateString('ko-KR');
  
  const timeBonus = Math.max(0, (300 - elapsed) * 10);
  gameState.score += timeBonus;
  gameState.scoreBreakdown.timeBonus = timeBonus;
  
  showToast(`⏱️ 시간 보너스 +${timeBonus}점`, 'success');

  document.getElementById('result-name').textContent = gameState.playerName;
  document.getElementById('result-level').textContent = `Lv. ${gameState.level}`;
  document.getElementById('result-score').textContent = gameState.score;
  document.getElementById('result-time').textContent = timeStr;
  
  // 점수 계산 내역 표시
  displayScoreBreakdown();
  
  saveToLocalStorage(gameState.playerName, gameState.level, gameState.score, timeStr, date);
  buildLeaderboard();
  
  showScreen('result-screen');
}

function displayScoreBreakdown() {
  const breakdown = gameState.scoreBreakdown;
  const container = document.getElementById('score-breakdown');
  
  const items = [
    { label: '🔍 Stage 1 (위험 요소 탐색)', value: breakdown.stage1, color: 'text-purple-300' },
    { label: '❓ Stage 2 (상황 판단 퀴즈)', value: breakdown.stage2, color: 'text-blue-300' },
    { label: '⌨️ Stage 3 (보안 서약 타이핑)', value: breakdown.stage3, color: 'text-cyan-300' },
    { label: '🧹 Stage 4 (디지털 발자국 지우기)', value: breakdown.stage4, color: 'text-orange-300' },
    { label: '⏱️ 시간 보너스', value: breakdown.timeBonus, color: 'text-green-300' },
    { label: '❌ 실수 패널티', value: -breakdown.penalty, color: 'text-red-400' }
  ];
  
  container.innerHTML = items.map(item => `
    <div class="flex justify-between ${item.color}">
      <span>${item.label}</span>
      <span class="font-mono">${item.value >= 0 ? '+' : ''}${item.value}</span>
    </div>
  `).join('');
  
  document.getElementById('score-total').textContent = gameState.score;
}

function saveToLocalStorage(name, level, score, time, date) {
  const historyKey = 'dfh_history_v1';
  let history = [];
  try {
    const stored = localStorage.getItem(historyKey);
    if (stored) history = JSON.parse(stored);
  } catch (e) { console.error(e); }

  history.push({ name, level, score, time, date });
  localStorage.setItem(historyKey, JSON.stringify(history));
}

function buildLeaderboard() {
  const historyKey = 'dfh_history_v1';
  let userHistory = [];
  try {
    const stored = localStorage.getItem(historyKey);
    if (stored) userHistory = JSON.parse(stored);
  } catch (e) { console.error(e); }

  let allData = [
    ...npcData.map(d => ({ ...d, isPlayer: false })),
    ...userHistory.map(d => ({ ...d, isPlayer: true }))
  ];
  
  allData.sort((a, b) => b.score - a.score);
  allData = allData.slice(0, 10);
  
  const container = document.getElementById('leaderboard');
  container.innerHTML = '';
  
  if (allData.length === 0) {
    container.innerHTML = '<div class="text-center text-gray-500 py-4">기록이 없습니다.</div>';
    return;
  }

  allData.forEach((data, index) => {
    const rank = index + 1;
    const medal = rank === 1 ? '🥇' : rank === 2 ? '🥈' : rank === 3 ? '🥉' : `${rank}`;
    
    const row = document.createElement('div');
    row.className = `leaderboard-row flex items-center gap-2 md:gap-4 p-2 md:p-3 rounded-lg ${data.isPlayer ? 'player' : 'bg-gray-900/30'}`;
    row.innerHTML = `
      <div class="w-7 md:w-8 text-center font-bold ${rank <= 3 ? 'text-xl md:text-2xl' : 'text-gray-400 text-sm'}">${medal}</div>
      <div class="flex-1 truncate font-medium text-sm md:text-base ${data.isPlayer ? 'text-purple-300' : 'text-gray-300'}">${data.name}</div>
      <div class="text-yellow-400 text-xs md:text-sm">Lv.${data.level}</div>
      <div class="text-green-400 font-bold w-14 md:w-16 text-right text-sm md:text-base">${data.score}</div>
      <div class="text-cyan-400 text-xs w-11 md:w-12 text-right hidden sm:block">${data.time}</div>
    `;
    container.appendChild(row);
  });
}

// ==================== IMAGE SAVE ====================
function saveAsImage() {
  const element = document.getElementById('certificate-area');
  const btnContainer = document.getElementById('action-buttons');
  
  if(btnContainer) btnContainer.style.display = 'none';
  
  html2canvas(element, {
    backgroundColor: '#0f0f1a',
    scale: 2,
    logging: false,
    useCORS: true
  }).then(canvas => {
    if(btnContainer) btnContainer.style.display = 'flex';
    
    const link = document.createElement('a');
    link.download = `디지털발자국히어로즈_${gameState.playerName}_${Date.now()}.jpg`;
    link.href = canvas.toDataURL('image/jpeg', 0.9);
    link.click();
    
    showToast('📸 이미지가 저장되었습니다!', 'success');
  }).catch(err => {
    console.error(err);
    if(btnContainer) btnContainer.style.display = 'flex';
    showToast('이미지 저장 중 오류가 발생했습니다.', 'error');
  });
}

// ==================== GAME START & RESET ====================
function startGame() {
  const nameInput = document.getElementById('player-name');
  const name = nameInput.value.trim();
  
  if (!name) {
    showToast('이름을 입력해주세요!', 'error');
    nameInput.focus();
    return;
  }
  
  // Reset
  gameState.playerName = name;
  gameState.level = 1;
  gameState.xp = 0;
  gameState.score = 0;
  gameState.hp = 100;
  gameState.startTime = null;
  gameState.endTime = null;
  gameState.currentStage = 0;
  gameState.stage1Found = 0;
  gameState.quizIndex = 0;
  gameState.quizCorrect = 0;
  gameState.quizAttempts = 0;
  gameState.currentWave = 0;
  gameState.footprintsRemaining = 0;
  gameState.stage4Score = 0;
  gameState.scoreBreakdown = {
    stage1: 0,
    stage2: 0,
    stage3: 0,
    stage4: 0,
    timeBonus: 0,
    penalty: 0
  };
  
  playSound('click');
  showScreen('game-screen');
  updateHUD();
  startTimer();
  initStage1();
}

function restartGame() {
  document.getElementById('player-name').value = '';
  showScreen('login-screen');
}

// ==================== INITIALIZATION ====================
function init() {
  const startBtn = document.getElementById('start-btn');
  const restartBtn = document.getElementById('restart-btn');
  const saveImgBtn = document.getElementById('save-img-btn');
  const modalCloseBtn = document.getElementById('modal-close-btn');
  
  startBtn.addEventListener('click', startGame);
  startBtn.addEventListener('touchend', (e) => {
    e.preventDefault();
    startGame();
  });
  
  restartBtn.addEventListener('click', restartGame);
  restartBtn.addEventListener('touchend', (e) => {
    e.preventDefault();
    restartGame();
  });
  
  saveImgBtn.addEventListener('click', saveAsImage);
  saveImgBtn.addEventListener('touchend', (e) => {
    e.preventDefault();
    saveAsImage();
  });
  
  // 모달 X 버튼
  modalCloseBtn.addEventListener('click', closeLearnModal);
  modalCloseBtn.addEventListener('touchend', (e) => {
    e.preventDefault();
    closeLearnModal();
  });
  
  document.getElementById('player-name').addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      startGame();
    }
  });
  
  document.body.addEventListener('touchmove', (e) => {
    if (e.target.closest('.scroll-container') || e.target.closest('.stage-content') || e.target.closest('.learn-modal-content')) {
      return;
    }
    e.preventDefault();
  }, { passive: false });
}

// DOM 로드 후 초기화
document.addEventListener('DOMContentLoaded', init);
