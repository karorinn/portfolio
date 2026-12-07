/* === ПРОБКОВАЯ ДОСКА === */
function buildBoard() {
  const board = document.getElementById('corkBoard');
  const canvas = document.getElementById('boardCanvas');
  if (!board || !canvas) return;

  board.style.backgroundImage = `url('${CORK_TEXTURE}')`;

    const pCards = BOARD_POLAROIDS.map(p => {
    const deco = p.pin
      ? `<img class="board-pin ${p.pin.includes('silver') ? 'is-clip' : ''}" src="${p.pin}" alt="">`
      : p.tape
      ? `<img class="board-tape" src="${p.tape}" alt="">`
      : '';
    return `
      <div class="board-polaroid" style="--bx:${p.x}%; --by:${p.y}%; --brot:${p.rot}deg;" onclick="openFolderFromBoard(${p.folderIdx})">
        ${deco}
        <div class="bp-frame"><img src="${p.img}" alt="${p.caption}"></div>
        <div class="bp-caption">${fixPreps(p.caption)}</div>
      </div>`;
  });

  const nCards = BOARD_NOTES.map(n => {
    const deco = n.pin
      ? `<img class="board-pin ${n.pin.includes('silver') ? 'is-clip' : ''}" src="${n.pin}" alt="">`
      : n.tape
      ? `<img class="board-tape" src="${n.tape}" alt="">`
      : '';
    return `
      <div class="board-note" style="--bx:${n.x}%; --by:${n.y}%; --brot:${n.rot}deg; background-image:url('${n.bg}')">
        ${deco}
        <div class="bn-text">${fixPreps(n.text)}</div>
      </div>`;
  });


  // Хаотичное чередование полароидов и бумажек для сетки
  const mixOrder = [
    pCards[0], nCards[0], pCards[1], nCards[1],
    nCards[2], pCards[3], nCards[3], pCards[2],
    pCards[4], nCards[4], pCards[5], nCards[5]
  ];

  canvas.innerHTML = mixOrder.join('');

}

function hideBoard() {
  document.getElementById('corkBoard').classList.add('is-hidden');
}

function showBoard() {
  closeAllFolders();
  document.getElementById('corkBoard').classList.remove('is-hidden');
}

function openFolderFromBoard(folderIdx) {
  hideBoard();
  setTimeout(() => {
    const folders = document.querySelectorAll('.folder-wrapper');
    if (folders[folderIdx]) {
      toggleFolder(folders[folderIdx].querySelector('.folder-front'));
    }
  }, 420);
}

/* === ТИПОГРАФИКА И РЕНДЕРИНГ ПАПОК === */
let leftZ = 20, rightZ = 15;
let lbImages = [], lbIdx = 0;
let sheetLbList = [], sheetLbIdx = 0;

function fixPreps(str) {
  const rx = /(^|[\s\u00A0(«])([а-яА-ЯёЁa-zA-Z]{1,3}) +/g;
  return (str || '').replace(rx, '$1$2\u00A0').replace(/ +([—–-])/g, '\u00A0$1');
}

function renderBlock(b, isFirstSheets = false) {
  if (b.type === 'title') return `<div class="blk-title">${fixPreps(b.val)}</div>`;
  if (b.type === 'meta') return `<div class="blk-meta">${fixPreps(b.val)}</div>`;
  if (b.type === 'text') {
    const paras = b.val.split('\n').filter(Boolean).map(p => `<p>${fixPreps(p)}</p>`).join('');
    return `<div class="blk-text">${paras}</div>`;
  }
  if (b.type === 'theses') return `<div class="blk-theses">${fixPreps(b.val)}</div>`;
  if (b.type === 'quote') return `<div class="blk-quote">${fixPreps(b.val)}</div>`;
  if (b.type === 'sources') return `<div class="blk-sources">${b.val}</div>`;
  if (b.type === 'video') {
    const poster = b.poster ? `poster="${b.poster}"` : '';
    return `<video class="blk-video" src="${b.src}" ${poster} controls preload="metadata" playsinline onclick="event.stopPropagation()"></video>`;
  }
  if (b.type === 'gallery') {
    const cls = b.val.length === 1 ? 'blk-gallery single' : 'blk-gallery';
    const json = JSON.stringify(b.val).replace(/"/g, '&quot;');
    const lazyAttr = isFirstSheets ? 'decoding="async"' : 'loading="lazy" decoding="async"';
    const imgs = b.val.map((src, i) => `<img src="${src}" ${lazyAttr} alt="" onclick="openLightbox(${json}, ${i}, event)">`).join('');
    return `<div class="${cls}">${imgs}</div>`;
  }
  return '';
}


function buildDesk() {
  const desk = document.getElementById('desk');
  const texStyle = `background-image:url('${TEXTURE_URL}')`;

  desk.innerHTML = ARCHIVE_DATA.map((folder, fi) => {
    let currentTop = 14;
    const tabPositions = folder.sheets.map(s => {
      if (!s.tab) return 0;
      const pos = currentTop;
      currentTop += Math.round(s.tab.length * 6.2) + 22;
      return pos;
    });

    const mobileTabs = folder.sheets
      .map((s, idx) => s.tab ? `<button class="mob-tab-btn" onclick="jumpToSheet(${idx}, event)">${s.tab}</button>` : '')
      .filter(Boolean).join('');

    const sheetsHtml = [...folder.sheets].reverse().map((s, revIdx) => {
      const idx = folder.sheets.length - 1 - revIdx;
      const num = String(idx + 1).padStart(2, '0');
      const tabHtml = s.tab ? `<div class="sheet-divider" style="--tab-top:${tabPositions[idx]}px" onclick="jumpToSheet(${idx}, event)">${s.tab}</div>` : '';
                  return `
        <div class="doc-sheet" onclick="openSheetLb(this, event)">
          ${tabHtml}
          <div class="doc-header"><span>ЛИСТ №${num}</span><span>${s.tag}</span></div>
          <div class="doc-body">${s.blocks.map(b => renderBlock(b, idx < 2)).join('')}</div>
          <button class="flip-btn" onclick="flipSheet(this, event)">Переложить лист ⇄</button>
        </div>`;

    }).join('');

    const photosHtml = (folder.photos || []).map((src, pi) => {
      const pos = pi === 0
        ? 'bottom: 18px; left: 14px; transform: rotate(-6deg);'
        : 'top: 56px; right: 12px; transform: rotate(7deg);';
      return `
        <div class="doc-polaroid" style="${pos}" onclick="flipPolaroid(this, event)">
          <div class="paperclip"></div>
          <img src="${src}" loading="lazy" alt="Photo">
        </div>`;
    }).join('');

    const deskPositions = [
      { x: 18, y: 12, rot: -6 },
      { x: 50, y: 8,  rot: 4 },
      { x: 82, y: 15, rot: -5 },
      { x: 21, y: 52, rot: 5 },
      { x: 52, y: 50, rot: -4 },
      { x: 80, y: 54, rot: 6 }
    ];
    const p = deskPositions[fi] || { x: 50, y: 20, rot: 0 };

    return `
      <div class="folder-wrapper theme-${folder.theme}" style="--fx:${p.x}%; --fy:${p.y}%; --frot:${p.rot}deg; top:${15 + fi * 88}px; z-index:${fi + 1}">
        <div class="folder-back" style="${texStyle}">
          <div class="folder-tab" style="${texStyle}" onclick="toggleFolder(this)">${folder.title}</div>
        </div>
        <div class="peek-paper"></div>
        <div class="upright-content">
          <button class="close-btn" onclick="closeAllFolders(event)">✕ Закрыть папку</button>
          ${mobileTabs ? `<div class="mob-tabs-bar">${mobileTabs}</div>` : ''}
          ${sheetsHtml}
          ${photosHtml}
        </div>
        <div class="folder-front" style="${texStyle}" onclick="toggleFolder(this)">
          <div class="hint-badge">Нажмите, чтобы открыть ↗</div>
        </div>
      </div>`;
  }).join('');
}

/* === ИНТЕРАКТИВ ПАПОК И ЛАЙТБОКСОВ === */
function toggleFolder(el) {
  const wrapper = el.closest('.folder-wrapper');
  const wasOpen = wrapper.classList.contains('is-open');
  closeAllFolders();
  if (!wasOpen) {
    wrapper.classList.add('is-open');
    document.getElementById('desk').classList.add('has-open');
    document.getElementById('stage').classList.add('folder-opened');
  }
}

function closeAllFolders(e) {
  if (e) e.stopPropagation();
  document.querySelectorAll('.folder-wrapper').forEach(f => f.classList.remove('is-open'));
  document.querySelectorAll('.doc-sheet, .doc-polaroid').forEach(el => {
    el.classList.remove('moved-left');
    el.style.zIndex = '';
  });
  document.getElementById('desk').classList.remove('has-open');
  document.getElementById('stage').classList.remove('folder-opened');
}

function flipSheet(btn, e) {
  e.stopPropagation();
  const sheet = btn.closest('.doc-sheet');
  if (!sheet.closest('.folder-wrapper').classList.contains('is-open')) return;
  if (!sheet.classList.contains('moved-left')) {
    sheet.style.zIndex = ++leftZ;
    sheet.classList.add('moved-left');
  } else {
    sheet.style.zIndex = ++rightZ;
    sheet.classList.remove('moved-left');
  }
}

function flipPolaroid(p, e) {
  e.stopPropagation();
  if (p.closest('.folder-wrapper').classList.contains('is-open')) {
    p.classList.toggle('moved-left');
  }
}

function jumpToSheet(targetIdx, e) {
  e.stopPropagation();
  const content = e.target.closest('.upright-content');
  if (!content.closest('.folder-wrapper').classList.contains('is-open')) return;
  const sheets = Array.from(content.querySelectorAll('.doc-sheet')).reverse();
  sheets.forEach((sheet, i) => {
    if (i < targetIdx) {
      sheet.style.zIndex = ++leftZ;
      sheet.classList.add('moved-left');
    } else {
      sheet.style.zIndex = rightZ + (sheets.length - i);
      sheet.classList.remove('moved-left');
    }
  });
}

function openLightbox(imgs, idx, e) {
  e.stopPropagation();
  lbImages = imgs;
  lbIdx = idx;
  document.getElementById('lightbox').classList.add('active');
  updateLightbox();
}

function updateLightbox() {
  document.getElementById('lbImg').src = lbImages[lbIdx];
  document.getElementById('lbCounter').textContent = `${lbIdx + 1} / ${lbImages.length}`;
  const display = lbImages.length > 1 ? 'block' : 'none';
  document.getElementById('lbPrev').style.display = display;
  document.getElementById('lbNext').style.display = display;
}

function stepLightbox(dir, e) {
  e.stopPropagation();
  lbIdx = (lbIdx + dir + lbImages.length) % lbImages.length;
  updateLightbox();
}

function closeLightbox(e) {
  if (e.target.id === 'lightbox' || e.target.classList.contains('lb-close')) {
    document.getElementById('lightbox').classList.remove('active');
  }
}

function openSheetLb(el, e) {
  if (window.getSelection().toString()) return;
  const box = el.closest('.upright-content');
  sheetLbList = Array.from(box.querySelectorAll('.doc-sheet')).reverse();
  sheetLbIdx = sheetLbList.indexOf(el);
  document.getElementById('sheetLightbox').classList.add('active');
  updateSheetLb();
}

function updateSheetLb() {
  const cur = sheetLbList[sheetLbIdx];
  const card = document.getElementById('sheetLbCard');
  card.innerHTML = cur.querySelector('.doc-header').outerHTML + cur.querySelector('.doc-body').outerHTML;
  document.getElementById('slbCounter').textContent = `Лист ${sheetLbIdx + 1} из ${sheetLbList.length}`;
  const display = sheetLbList.length > 1 ? 'block' : 'none';
  document.getElementById('slbPrev').style.display = display;
  document.getElementById('slbNext').style.display = display;
}

function stepSheetLb(dir, e) {
  e.stopPropagation();
  sheetLbIdx = (sheetLbIdx + dir + sheetLbList.length) % sheetLbList.length;
  updateSheetLb();
}

function closeSheetLb(e) {
  if (e.target.id === 'sheetLightbox' || e.target.classList.contains('lb-close')) {
    document.getElementById('sheetLightbox').classList.remove('active');
  }
}
document.addEventListener('keydown', e => {
if (document.getElementById('lightbox').classList.contains('active')) {
if (e.key === 'ArrowRight') stepLightbox(1, e);
if (e.key === 'ArrowLeft') stepLightbox(-1, e);
if (e.key === 'Escape') document.getElementById('lightbox').classList.remove('active');
} else if (document.getElementById('sheetLightbox').classList.contains('active')) {
if (e.key === 'ArrowRight') stepSheetLb(1, e);
if (e.key === 'ArrowLeft') stepSheetLb(-1, e);
if (e.key === 'Escape') document.getElementById('sheetLightbox').classList.remove('active');
} else if (e.key === 'Escape') {
closeAllFolders();
}
});
buildBoard();
buildDesk();

window.addEventListener('load', () => {
  const urls = [TEXTURE_URL, 'texture/wood-desk.webp'];
  ARCHIVE_DATA.forEach(folder => {
    const firstSheet = folder.sheets[0];
    if (firstSheet) {
      firstSheet.blocks.forEach(b => {
        if (b.type === 'gallery' && b.val[0]) urls.push(b.val[0]);
      });
    }
  });
  urls.forEach(src => {
    const img = new Image();
    img.src = src;
    if (img.decode) img.decode().catch(() => {});
  });
});

