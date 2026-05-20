/* ============================================ */
/*          🍽️ 手速上餐 - 完整游戏逻辑            */
/* ============================================ */

// ==================== 数据定义 ====================

// 面包：3种
const BREADS = [
    { id: 'b1', name: '面包1', img: 'food/bread-1.webp' },
    { id: 'b2', name: '面包2', img: 'food/bread-2.webp' },
    { id: 'b3', name: '面包3', img: 'food/bread-3.webp' }
];

// 馅料：3种
const FILLINGS = [
    { id: 'straw', name: '草莓', img: 'food/straw-' },
    { id: 'mango', name: '芒果', img: 'food/mango-' },
    { id: 'lemon', name: '柠檬', img: 'food/lemon-' }
];

// 甜品组合：馅料+面包编号 → 9种甜品
function getSweetImg(fillingId, breadId) {
    const breadNum = breadId.replace('b', '');
    return `images/food/${fillingId}-${breadNum}.webp`;
}

// 需求框内使用 pre- 前缀图片
function getPreImg(fillingId, breadId) {
    const breadNum = breadId.replace('b', '');
    return `images/food/pre-${fillingId}-${breadNum}.webp`;
}

// 饮品：2种
const DRINKS = [
    { id: 'coffee', name: '咖啡', img: 'images/food/coffee.webp', preImg: 'images/food/pre-coffee.webp' },
    { id: 'tea', name: '茶', img: 'images/food/tea.webp', preImg: 'images/food/pre-tea.webp' }
];

// 客人图片：14个普通 + 1个特殊
const GUEST_IMGS = [];
for (let i = 1; i <= 14; i++) {
    GUEST_IMGS.push(`images/guest/guest-${i}.webp`);
}
const GUEST_S_IMG = 'images/guest/guest-s.webp';

// ==================== 图片缓存系统 ====================

const imageCache = new Set();

function preloadImage(src) {
    if (imageCache.has(src)) return Promise.resolve();
    return new Promise((resolve) => {
        const img = new Image();
        img.onload = () => { imageCache.add(src); resolve(); };
        img.onerror = () => resolve();
        img.src = src;
    });
}

function preloadImages(imageList) {
    return Promise.all(imageList.map(src => preloadImage(src)));
}

const PRELOAD_IMAGES = [
    'images/ui/bg-game.webp', 'images/ui/bg-item.webp',
    'images/ui/pause-item.webp', 'images/ui/sound-item.webp',
    'images/ui/time-item.webp', 'images/ui/point-item.webp',
    'images/ui/bg-work.webp', 'images/ui/require-left.webp',
    'images/ui/require-right.webp', 'images/ui/b1-work.webp',
    'images/ui/b2-work.webp', 'images/ui/b3-work.webp',
    'images/ui/straw-work.webp', 'images/ui/mango-work.webp',
    'images/ui/lemon-work.webp', 'images/ui/coffee-work.webp',
    'images/ui/tea-work.webp', 'images/ui/x-work.webp',
    'images/ui/pack-work.webp', 'images/ui/plate-work.webp',
    'images/ui/bg-end.webp', 'images/ui/end.webp',
    'images/ui/today-end.webp', 'images/ui/high-end.webp',
    'images/ui/title-end.webp',
    'images/ui/pov.webp', 'images/ui/exit.webp',
    'images/food/bread-1.webp', 'images/food/bread-2.webp', 'images/food/bread-3.webp',
    'images/food/coffee.webp', 'images/food/tea.webp',
    'images/food/pre-coffee.webp', 'images/food/pre-tea.webp',
];

// ==================== 游戏状态 ====================

const state = {
    phase: 'start',
    score: 0,
    highScore: parseInt(localStorage.getItem('handSpeedHighScore')) || 0,
    timeLeft: 60,
    gameTimer: null,
    guestTimer: null,
    spawnTimer: null,
    selectedBread: null,
    selectedFilling: null,
    prepSweet: null,
    prepDrink: null,
    isPacking: false,
    guests: [
        { active: false, isSpecial: false, demands: [], timeLeft: 10, satisfied: [], avatar: '' },
        { active: false, isSpecial: false, demands: [], timeLeft: 10, satisfied: [], avatar: '' }
    ],
    troubleTriggered: false,
    bgmPlaying: false,
    soundOn: true,
    _resizeTimer: null,
    _posCacheTimer: 0,
};

// ==================== DOM 引用 ====================

const $ = id => document.getElementById(id);

const dom = {
    container: $('gameContainer'),
    screenTitle: $('screenTitle'),
    screenTutorial: $('screenTutorial'),
    screenGame: $('screenGame'),
    screenResult: $('screenResult'),
    btnStart: $('btnStart'),
    btnTutorial: $('btnTutorial'),
    btnBackFromTutorial: $('btnBackFromTutorial'),
    btnPause: $('btnPause'),
    btnSound: $('btnSound'),
    timerText: $('timerText'),
    scoreText: $('scoreText'),
    leftDemandSweet: $('leftDemandSweet'),
    leftDemandDrink: $('leftDemandDrink'),
    rightDemandSweet: $('rightDemandSweet'),
    rightDemandDrink: $('rightDemandDrink'),
    leftGuestPos: $('leftGuestPos'),
    rightGuestPos: $('rightGuestPos'),
    timerRingLeftProgress: $('timerRingLeftProgress'),
    timerRingRightProgress: $('timerRingRightProgress'),
    btnB1: $('btnB1'),
    btnB2: $('btnB2'),
    btnB3: $('btnB3'),
    btnStraw: $('btnStraw'),
    btnMango: $('btnMango'),
    btnLemon: $('btnLemon'),
    btnCoffee: $('btnCoffee'),
    btnTea: $('btnTea'),
    btnTrash: $('btnTrash'),
    btnPack: $('btnPack'),
    prepSweet: $('prepSweet'),
    prepDrink: $('prepDrink'),
    finalScore: $('finalScore'),
    finalHighScore: $('finalHighScore'),
    btnEnd: $('btnEnd'),
    bgm: $('bgm'),
    sfxTap: $('sfxTap'),
};

// ==================== 工具函数 ====================

function randomInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
}

function randomPick(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
}

function createImg(src, className) {
    const img = document.createElement('img');
    img.src = src;
    if (className) img.className = className;
    img.draggable = false;
    img.decoding = 'async';
    return img;
}

function formatTime(seconds) {
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

// ==================== 自适应缩放（核心） ====================

const DESIGN_W = 1080;
const DESIGN_H = 1920;

function resizeContainer() {
    const vw = window.innerWidth;
    const vh = window.innerHeight;

    // 计算缩放比例：取宽高中较小的比例，确保完整显示
    const scaleX = vw / DESIGN_W;
    const scaleY = vh / DESIGN_H;
    const scale = Math.min(scaleX, scaleY);

    // 应用缩放
    dom.container.style.transform = `scale(${scale})`;

    // 居中
    const offsetX = (vw - DESIGN_W * scale) / 2;
    const offsetY = (vh - DESIGN_H * scale) / 2;
    dom.container.style.marginLeft = `${offsetX}px`;
    dom.container.style.marginTop = `${offsetY}px`;
}

// 节流 resize
function throttledResize() {
    if (state._resizeTimer) {
        cancelAnimationFrame(state._resizeTimer);
    }
    state._resizeTimer = requestAnimationFrame(() => {
        resizeContainer();
        state._resizeTimer = null;
    });
}

window.addEventListener('resize', throttledResize);
window.addEventListener('orientationchange', () => {
    setTimeout(resizeContainer, 300);
});

// ==================== 音频系统 ====================

function playTap() {
    if (!state.soundOn) return;
    try {
        dom.sfxTap.currentTime = 0;
        dom.sfxTap.play().catch(() => {});
    } catch(e) {}
}

function toggleSound() {
    state.soundOn = !state.soundOn;
    if (state.soundOn) {
        if (state.bgmPlaying) dom.bgm.play().catch(() => {});
    } else {
        dom.bgm.pause();
    }
}

function startBGM() {
    state.bgmPlaying = true;
    if (state.soundOn) {
        dom.bgm.play().catch(() => {});
    }
}

function stopBGM() {
    state.bgmPlaying = false;
    dom.bgm.pause();
    dom.bgm.currentTime = 0;
}

// ==================== 界面切换 ====================

function showScreen(screen) {
    [dom.screenTitle, dom.screenTutorial, dom.screenGame, dom.screenResult].forEach(s => {
        s.classList.add('hidden');
        s.classList.remove('fade-in', 'fade-out', 'slide-up');
    });
    screen.classList.remove('hidden');
    screen.classList.add('fade-in');
}

// ==================== 计分系统 ====================

function updateScoreDisplay() {
    dom.scoreText.textContent = state.score;
}

function showScorePopup(points, x, y) {
    const el = document.createElement('div');
    el.className = `score-popup ${points > 0 ? 'positive' : 'negative'}`;
    el.textContent = points > 0 ? `+${points}` : `${points}`;
    el.style.left = x + 'px';
    el.style.top = y + 'px';
    dom.container.appendChild(el);
    setTimeout(() => el.remove(), 800);
}

function addScore(points, x, y) {
    state.score += points;
    if (state.score < 0) state.score = 0;
    updateScoreDisplay();
    showScorePopup(points, x, y);
}

// ==================== 环形倒计时 ====================

const RING_RADIUS = 166;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

function updateTimerRing(slotIndex, progress) {
    const offset = RING_CIRCUMFERENCE * (1 - progress);
    const ring = slotIndex === 0 ? dom.timerRingLeftProgress : dom.timerRingRightProgress;
    ring.setAttribute('stroke-dashoffset', offset);
}

// ==================== 需求系统 ====================

function generateDemands() {
    const count = randomInt(1, 2);
    const demands = { sweet: null, drink: null };

    if (count >= 1) {
        if (Math.random() < 0.7) {
            const bread = randomPick(BREADS);
            const filling = randomPick(FILLINGS);
            demands.sweet = {
                type: 'sweet',
                filling: filling.id,
                bread: bread.id,
                img: getSweetImg(filling.id, bread.id),
                preImg: getPreImg(filling.id, bread.id)
            };
        } else {
            const drink = randomPick(DRINKS);
            demands.drink = { type: 'drink', id: drink.id, img: drink.img, preImg: drink.preImg };
        }
    }

    if (count >= 2) {
        if (demands.sweet) {
            const drink = randomPick(DRINKS);
            demands.drink = { type: 'drink', id: drink.id, img: drink.img, preImg: drink.preImg };
        } else {
            const bread = randomPick(BREADS);
            const filling = randomPick(FILLINGS);
            demands.sweet = {
                type: 'sweet',
                filling: filling.id,
                bread: bread.id,
                img: getSweetImg(filling.id, bread.id),
                preImg: getPreImg(filling.id, bread.id)
            };
        }
    }

    return demands;
}

function updateDemandDisplay(slotIndex) {
    const guest = state.guests[slotIndex];
    const sweetEl = slotIndex === 0 ? dom.leftDemandSweet : dom.rightDemandSweet;
    const drinkEl = slotIndex === 0 ? dom.leftDemandDrink : dom.rightDemandDrink;

    sweetEl.innerHTML = '';
    drinkEl.innerHTML = '';

    if (!guest.active) return;

    if (guest.demands.sweet) {
        const img = createImg(guest.demands.sweet.preImg);
        sweetEl.appendChild(img);
    }
    if (guest.demands.drink) {
        const img = createImg(guest.demands.drink.preImg);
        drinkEl.appendChild(img);
    }
}

// ==================== 客人队列系统 ====================

const guestQueue = [[], []];

function prepareNextGuest(slotIndex) {
    if (guestQueue[slotIndex].length >= 1) return;
    const avatar = randomPick(GUEST_IMGS);
    const demands = generateDemands();
    guestQueue[slotIndex].push({ avatar, demands });
}

function dequeueGuest(slotIndex) {
    if (guestQueue[slotIndex].length === 0) {
        const avatar = randomPick(GUEST_IMGS);
        const demands = generateDemands();
        return { avatar, demands };
    }
    return guestQueue[slotIndex].shift();
}

function spawnGuest(slotIndex) {
    if (state.phase !== 'playing' && state.phase !== 'paused') return;
    const guest = state.guests[slotIndex];
    if (guest.active) return;

    const data = dequeueGuest(slotIndex);

    guest.active = true;
    guest.isSpecial = false;
    guest.demands = data.demands;
    guest.timeLeft = 10;
    guest.satisfied = { sweet: false, drink: false };
    guest.avatar = data.avatar;

    const posEl = slotIndex === 0 ? dom.leftGuestPos : dom.rightGuestPos;
    posEl.innerHTML = '';
    const img = createImg(guest.avatar);
    posEl.appendChild(img);
    posEl.classList.remove('guest-leave');
    posEl.classList.add('guest-enter');

    updateDemandDisplay(slotIndex);
    updateTimerRing(slotIndex, 1);

    prepareNextGuest(slotIndex);
}

function spawnSpecialGuest(slotIndex) {
    if (state.phase !== 'playing' && state.phase !== 'paused') return;
    const guest = state.guests[slotIndex];
    if (guest.active) return;

    guest.active = true;
    guest.isSpecial = true;
    guest.demands = generateDemands();
    guest.timeLeft = 10;
    guest.satisfied = { sweet: false, drink: false };
    guest.avatar = GUEST_S_IMG;

    const posEl = slotIndex === 0 ? dom.leftGuestPos : dom.rightGuestPos;
    posEl.innerHTML = '';
    const img = createImg(guest.avatar);
    posEl.appendChild(img);
    posEl.classList.remove('guest-leave');
    posEl.classList.add('guest-enter');

    updateDemandDisplay(slotIndex);
    updateTimerRing(slotIndex, 1);
}

function removeGuest(slotIndex, onComplete) {
    const guest = state.guests[slotIndex];
    if (!guest.active) {
        if (onComplete) onComplete();
        return;
    }

    const posEl = slotIndex === 0 ? dom.leftGuestPos : dom.rightGuestPos;
    posEl.classList.remove('guest-enter');
    posEl.classList.add('guest-leave');

    updateTimerRing(slotIndex, 0);

    setTimeout(() => {
        guest.active = false;
        guest.isSpecial = false;
        guest.demands = {};
        guest.timeLeft = 10;
        guest.satisfied = { sweet: false, drink: false };
        posEl.innerHTML = '';
        posEl.classList.remove('guest-leave');

        const sweetEl = slotIndex === 0 ? dom.leftDemandSweet : dom.rightDemandSweet;
        const drinkEl = slotIndex === 0 ? dom.leftDemandDrink : dom.rightDemandDrink;
        sweetEl.innerHTML = '';
        drinkEl.innerHTML = '';

        updateTimerRing(slotIndex, 1);

        if (state.phase === 'playing') {
            spawnGuest(slotIndex);
        }

        if (onComplete) onComplete();
    }, 400);
}

const guestPosCache = [{ x: 0, y: 0 }, { x: 0, y: 0 }];

function updateGuestPosCache() {
    [0, 1].forEach(i => {
        const posEl = i === 0 ? dom.leftGuestPos : dom.rightGuestPos;
        const rect = posEl.getBoundingClientRect();
        const containerRect = dom.container.getBoundingClientRect();
        guestPosCache[i].x = rect.left - containerRect.left + rect.width / 2;
        guestPosCache[i].y = rect.top - containerRect.top;
    });
}

function guestTick() {
    if (state.phase !== 'playing') return;

    state._posCacheTimer++;
    if (state._posCacheTimer >= 10) {
        state._posCacheTimer = 0;
        updateGuestPosCache();
    }

    state.guests.forEach((guest, i) => {
        if (!guest.active) return;

        guest.timeLeft -= 0.1;
        const progress = Math.max(0, guest.timeLeft / 10);
        updateTimerRing(i, progress);

        if (guest.isSpecial && guest.timeLeft <= 5 && !guest._demandChanged) {
            guest._demandChanged = true;
            guest.demands = generateDemands();
            guest.satisfied = { sweet: false, drink: false };
            updateDemandDisplay(i);
        }

        if (guest.timeLeft <= 0) {
            if (guest.isSpecial) {
                addScore(-20, guestPosCache[i].x, guestPosCache[i].y);
            }
            removeGuest(i);
        }
    });
}

// ==================== 操作台逻辑 ====================

function selectBread(breadId) {
    if (state.phase !== 'playing') return;
    playTap();

    document.querySelectorAll('.bench-btn').forEach(el => el.style.filter = '');

    if (state.selectedBread === breadId) {
        state.selectedBread = null;
        return;
    }

    state.selectedBread = breadId;
    state.selectedFilling = null;

    const btnMap = { b1: dom.btnB1, b2: dom.btnB2, b3: dom.btnB3 };
    if (btnMap[breadId]) {
        btnMap[breadId].style.filter = 'brightness(1.3) drop-shadow(0 0 8px rgba(255,215,0,0.5))';
    }
}

function selectFilling(fillingId) {
    if (state.phase !== 'playing') return;
    if (!state.selectedBread) return;
    playTap();

    state.selectedFilling = fillingId;

    const sweetImg = getSweetImg(fillingId, state.selectedBread);
    state.prepSweet = { filling: fillingId, bread: state.selectedBread, img: sweetImg };
    updatePrepArea();

    state.selectedBread = null;
    state.selectedFilling = null;
    document.querySelectorAll('.bench-btn').forEach(el => el.style.filter = '');
}

function selectDrink(drinkId) {
    if (state.phase !== 'playing') return;
    playTap();

    const drink = DRINKS.find(d => d.id === drinkId);
    if (!drink) return;

    state.prepDrink = { id: drinkId, img: drink.img };
    updatePrepArea();
}

function updatePrepArea() {
    dom.prepSweet.innerHTML = '';
    dom.prepDrink.innerHTML = '';

    if (state.prepSweet) {
        const img = createImg(state.prepSweet.img);
        dom.prepSweet.appendChild(img);
        dom.prepSweet.classList.remove('prep-enter');
        void dom.prepSweet.offsetHeight;
        dom.prepSweet.classList.add('prep-enter');
    }

    if (state.prepDrink) {
        const img = createImg(state.prepDrink.img);
        dom.prepDrink.appendChild(img);
        dom.prepDrink.classList.remove('prep-enter');
        void dom.prepDrink.offsetHeight;
        dom.prepDrink.classList.add('prep-enter');
    }
}

function clearPrep() {
    if (state.phase !== 'playing') return;
    playTap();
    state.prepSweet = null;
    state.prepDrink = null;
    state.isPacking = false;
    updatePrepArea();
}

// ==================== 打包与交付 ====================

function togglePack() {
    if (state.phase !== 'playing') return;
    if (!state.prepSweet && !state.prepDrink) return;
    playTap();

    state.isPacking = !state.isPacking;

    if (state.isPacking) {
        if (state.prepSweet) dom.prepSweet.classList.add('packed');
        if (state.prepDrink) dom.prepDrink.classList.add('packed');
    } else {
        dom.prepSweet.classList.remove('packed');
        dom.prepDrink.classList.remove('packed');
    }
}

function deliverToGuest(slotIndex) {
    if (!state.isPacking) return;
    if (!state.prepSweet && !state.prepDrink) {
        state.isPacking = false;
        return;
    }

    const guest = state.guests[slotIndex];
    if (!guest.active) return;

    const posEl = slotIndex === 0 ? dom.leftGuestPos : dom.rightGuestPos;
    const rect = posEl.getBoundingClientRect();
    const containerRect = dom.container.getBoundingClientRect();
    const relX = rect.left - containerRect.left + rect.width / 2;
    const relY = rect.top - containerRect.top;

    let allMatch = true;

    if (guest.demands.sweet) {
        if (state.prepSweet &&
            state.prepSweet.filling === guest.demands.sweet.filling &&
            state.prepSweet.bread === guest.demands.sweet.bread) {
            guest.satisfied.sweet = true;
        } else {
            allMatch = false;
        }
    }

    if (guest.demands.drink) {
        if (state.prepDrink && state.prepDrink.id === guest.demands.drink.id) {
            guest.satisfied.drink = true;
        } else {
            allMatch = false;
        }
    }

    state.prepSweet = null;
    state.prepDrink = null;
    state.isPacking = false;
    dom.prepSweet.classList.remove('packed');
    dom.prepDrink.classList.remove('packed');
    updatePrepArea();

    if (allMatch) {
        const points = guest.isSpecial ? 20 : 10;
        addScore(points, relX, relY);
        removeGuest(slotIndex);
    } else {
        if (guest.isSpecial) {
            addScore(-20, relX, relY);
        }
        removeGuest(slotIndex);
    }
}

// ==================== 特殊客人触发 ====================

function triggerSpecialGuest() {
    if (state.troubleTriggered) return;
    if (state.phase !== 'playing') return;
    state.troubleTriggered = true;
    trySpawnSpecial();
}

function trySpawnSpecial() {
    if (state.phase !== 'playing') return;
    const emptySlots = state.guests.map((g, i) => g.active ? -1 : i).filter(i => i !== -1);
    if (emptySlots.length > 0) {
        spawnSpecialGuest(emptySlots[0]);
    } else {
        setTimeout(trySpawnSpecial, 1000);
    }
}

// ==================== 游戏主循环 ====================

function startGame() {
    state.phase = 'playing';
    state.score = 0;
    state.timeLeft = 60;
    state.selectedBread = null;
    state.selectedFilling = null;
    state.prepSweet = null;
    state.prepDrink = null;
    state.isPacking = false;
    state.troubleTriggered = false;

    state.guests.forEach((g, i) => {
        g.active = false;
        g.isSpecial = false;
        g.demands = {};
        g.timeLeft = 10;
        g.satisfied = { sweet: false, drink: false };
        g._demandChanged = false;
        const posEl = i === 0 ? dom.leftGuestPos : dom.rightGuestPos;
        posEl.innerHTML = '';
        posEl.classList.remove('guest-enter', 'guest-leave');
        const sweetEl = i === 0 ? dom.leftDemandSweet : dom.rightDemandSweet;
        const drinkEl = i === 0 ? dom.leftDemandDrink : dom.rightDemandDrink;
        sweetEl.innerHTML = '';
        drinkEl.innerHTML = '';
        updateTimerRing(i, 1);
    });

    document.querySelectorAll('.bench-btn').forEach(el => el.style.filter = '');
    dom.prepSweet.classList.remove('packed');
    dom.prepDrink.classList.remove('packed');
    dom.timerText.classList.remove('time-warning');

    showScreen(dom.screenGame);

    updateScoreDisplay();
    dom.timerText.textContent = formatTime(state.timeLeft);

    startBGM();

    state.gameTimer = setInterval(() => {
        if (state.phase === 'paused') return;
        state.timeLeft -= 0.1;
        dom.timerText.textContent = formatTime(state.timeLeft);

        if (state.timeLeft <= 15) {
            dom.timerText.classList.add('time-warning');
        }

        if (state.timeLeft <= 0) {
            endGame();
        }
    }, 100);

    state.guestTimer = setInterval(guestTick, 100);

    spawnGuest(0);
    spawnGuest(1);

    const troubleTime = randomInt(15000, 40000);
    setTimeout(triggerSpecialGuest, troubleTime);
}

function togglePause() {
    if (state.phase === 'playing') {
        state.phase = 'paused';
        const overlay = document.createElement('div');
        overlay.id = 'pauseOverlay';
        overlay.innerHTML = `
            <div class="pause-text" id="pauseResumeBtn">⏸ 暂停中</div>
            <div class="back-title" id="pauseBackTitle">回到标题</div>
        `;
        dom.screenGame.appendChild(overlay);

        document.getElementById('pauseResumeBtn').addEventListener('click', () => {
            playTap();
            togglePause();
        });

        document.getElementById('pauseBackTitle').addEventListener('click', () => {
            playTap();
            state.phase = 'ended';
            clearInterval(state.gameTimer);
            clearInterval(state.guestTimer);
            clearInterval(state.spawnTimer);
            stopBGM();
            const overlay2 = document.getElementById('pauseOverlay');
            if (overlay2) overlay2.remove();
            showScreen(dom.screenTitle);
        });
    } else if (state.phase === 'paused') {
        state.phase = 'playing';
        const overlay = document.getElementById('pauseOverlay');
        if (overlay) overlay.remove();
    }
}

function endGame() {
    state.phase = 'ended';

    clearInterval(state.gameTimer);
    clearInterval(state.guestTimer);
    clearInterval(state.spawnTimer);
    stopBGM();

    const overlay = document.getElementById('pauseOverlay');
    if (overlay) overlay.remove();

    const isNewRecord = state.score > state.highScore;
    if (isNewRecord) {
        state.highScore = state.score;
        localStorage.setItem('handSpeedHighScore', state.highScore);
    }

    dom.finalScore.textContent = state.score;
    dom.finalHighScore.textContent = state.highScore;

    setTimeout(() => {
        showScreen(dom.screenResult);
    }, 500);
}

// ==================== 事件绑定 ====================

dom.btnStart.addEventListener('click', () => {
    playTap();
    startGame();
});

dom.btnTutorial.addEventListener('click', () => {
    playTap();
    showScreen(dom.screenTutorial);
});

dom.btnBackFromTutorial.addEventListener('click', () => {
    playTap();
    showScreen(dom.screenTitle);
});

dom.btnPause.addEventListener('click', () => {
    playTap();
    togglePause();
});

dom.btnSound.addEventListener('click', () => {
    playTap();
    toggleSound();
});

dom.btnB1.addEventListener('click', () => selectBread('b1'));
dom.btnB2.addEventListener('click', () => selectBread('b2'));
dom.btnB3.addEventListener('click', () => selectBread('b3'));

dom.btnStraw.addEventListener('click', () => selectFilling('straw'));
dom.btnMango.addEventListener('click', () => selectFilling('mango'));
dom.btnLemon.addEventListener('click', () => selectFilling('lemon'));

dom.btnCoffee.addEventListener('click', () => selectDrink('coffee'));
dom.btnTea.addEventListener('click', () => selectDrink('tea'));

dom.btnTrash.addEventListener('click', clearPrep);
dom.btnPack.addEventListener('click', togglePack);

dom.leftGuestPos.addEventListener('click', () => deliverToGuest(0));
dom.rightGuestPos.addEventListener('click', () => deliverToGuest(1));

dom.btnEnd.addEventListener('click', () => {
    playTap();
    showScreen(dom.screenTitle);
});

// ==================== 初始化 ====================

resizeContainer();

// 立即显示标题界面
showScreen(dom.screenTitle);

// 后台静默预加载
preloadImages(PRELOAD_IMAGES).then(() => {
    console.log('🍽️ 后台图片预加载完成！');
});

console.log('🍽️ 手速上餐 已加载！');
