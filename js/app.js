let GAS_URL = localStorage.getItem('jp_flashcard_gas_url') || '';
let appState = {
  configs: [],
  progress: {},
  revisions: [],
  travel: {
    character: 'moomin',
    loop: 1,
    currentKm: 0,
    unlockedMilestones: {},
    lastTopicId: null,
    lastCardId: null,
    topicProgress: {},
    topicFilters: {}
  }
};

let tempSheetHeaders = [];
let tempSheetCards = [];
let editingTopicId = null;

let currentStudy = {
  topic: null,
  headers: [],
  allValidCards: [],
  queue: [],
  currentIndex: 0,
  isAnswered: false,
  retryCount: 0,
  hasFirstFailed: false,
  assistMode: 'warmup',
  statusMode: 'untouched_first',
  wrongThreshold: 1,
  roundAttemptedCount: 0
};

window.addEventListener('DOMContentLoaded', () => {
  applyCardTheme('front', frontThemeId);
  applyCardTheme('back', backThemeId);
  initMapNodes();
  renderMoominCharacterGrid();
  selectAssistMode('warmup');
  if (!GAS_URL) {
    openApiModal();
  } else {
    fetchInitData();
  }
});

function setLoading(show) {
  document.getElementById('loading-bar').classList.toggle('hidden', !show);
}

function selectAssistMode(mode) {
  currentStudy.assistMode = mode;
  const modeLabelMap = {
    warmup: '暖身練習',
    assist: '輔助推進',
    blind: '盲測挑戰'
  };
  const summaryModeEl = document.getElementById('summary-filter-mode');
  if (summaryModeEl) {
    summaryModeEl.textContent = modeLabelMap[mode] || '盲測挑戰';
  }
  document.querySelectorAll('.assist-mode-btn').forEach(btn => {
    const isSelected = btn.dataset.mode === mode;
    if (isSelected) {
      btn.style.backgroundColor = 'var(--misorairo)';
      btn.style.borderColor = 'var(--misora-dark)';
      btn.style.color = '#ffffff';
      btn.classList.add('shadow-md', 'scale-[1.02]');
    } else {
      btn.style.backgroundColor = 'var(--bg-tint)';
      btn.style.borderColor = 'var(--usumizuiro)';
      btn.style.color = 'var(--ink-deep)';
      btn.classList.remove('shadow-md', 'scale-[1.02]');
    }
  });
}

async function callGasGet(params) {
  if (!GAS_URL) throw new Error('尚未設定 GAS 網址');
  const query = new URLSearchParams(params).toString();
  const res = await fetch(`${GAS_URL}?${query}`);
  const json = await res.json();
  if (json.status !== 'success') throw new Error(json.message || 'API 錯誤');
  return json.data;
}

async function callGasPost(payload) {
  if (!GAS_URL) throw new Error('尚未設定 GAS 網址');
  const res = await fetch(GAS_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify(payload)
  });
  const json = await res.json();
  if (json.status !== 'success') throw new Error(json.message || 'API 寫入錯誤');
  return json.data;
}

async function fetchInitData() {
  setLoading(true);
  try {
    const data = await callGasGet({ action: 'getInitData' });
    appState.configs = data.configs || [];
    appState.progress = data.progress || {};
    appState.revisions = data.revisions || [];
    if (data.travel) appState.travel = { ...appState.travel, ...data.travel };
    renderHomeTopics();
    updateRevisionBadge();
    updateTravelUI();
    if (!appState.travel.character) {
      openCharacterModal();
    }
  } catch (err) {
    alert('讀取試算表失敗，請確認 GAS 部署網址與權限：\n' + err.message);
    openApiModal();
  } finally {
    setLoading(false);
  }
}

function switchView(viewName) {
  ['home', 'filter', 'study', 'travel'].forEach(v => {
    document.getElementById(`view-${v}`).classList.add('hidden');
  });
  document.getElementById(`view-${viewName}`).classList.remove('hidden');
  if (viewName === 'home') {
    renderHomeTopics();
    updateRevisionBadge();
  }
  if (viewName === 'travel') updateTravelUI();
}

function openModal(id) { document.getElementById(id).classList.remove('hidden'); }
function closeModal(id) { document.getElementById(id).classList.add('hidden'); }

function openApiModal() {
  document.getElementById('input-gas-url').value = GAS_URL;
  openModal('modal-api');
}

function saveGasUrl() {
  const url = document.getElementById('input-gas-url').value.trim();
  if (!url.startsWith('https://script.google.com/')) {
    alert('請輸入正確的 Google Apps Script 網頁應用程式網址！');
    return;
  }
  GAS_URL = url;
  localStorage.setItem('jp_flashcard_gas_url', GAS_URL);
  closeModal('modal-api');
  fetchInitData();
}

function updateRevisionBadge() {
  const badge = document.getElementById('revision-count-badge');
  const count = appState.revisions.length;
  if (count > 0) {
    badge.textContent = count;
    badge.classList.remove('hidden');
  } else {
    badge.classList.add('hidden');
  }
}

function isTextTopicConfig(cfg) {
  return cfg && (
    cfg.Sheet_Name === '__TEXT__' ||
    (cfg.Hint_Cols_JSON && typeof cfg.Hint_Cols_JSON === 'object' && !Array.isArray(cfg.Hint_Cols_JSON) && cfg.Hint_Cols_JSON.sourceType === 'text')
  );
}

function getTextTopicMeta(cfg) {
  if (cfg && cfg.Hint_Cols_JSON && typeof cfg.Hint_Cols_JSON === 'object' && !Array.isArray(cfg.Hint_Cols_JSON)) {
    return {
      folderId: String(cfg.Hint_Cols_JSON.folderId || ''),
      folderName: String(cfg.Hint_Cols_JSON.folderName || ''),
      categories: Array.isArray(cfg.Hint_Cols_JSON.categories) ? cfg.Hint_Cols_JSON.categories : [],
      articleIds: Array.isArray(cfg.Hint_Cols_JSON.articleIds) ? cfg.Hint_Cols_JSON.articleIds : []
    };
  }
  return { folderId: '', folderName: '', categories: [], articleIds: [] };
}

function renderHomeTopics() {
  const grid = document.getElementById('topics-grid');
  if (appState.configs.length === 0) {
    grid.innerHTML = `
      <div style="border-color: var(--mizuiro);" class="col-span-full bg-white rounded-2xl border-2 border-dashed p-12 text-center space-y-2">
        <div class="text-4xl">📭</div>
        <div class="font-bold">尚無主題，請點擊左上角「＋」添加</div>
      </div>`;
    return;
  }

  grid.innerHTML = appState.configs.map(cfg => {
    const isText = isTextTopicConfig(cfg);
    return `
    <div style="border-color: var(--usumizuiro);" class="bg-white rounded-2xl border-2 shadow-sm hover:shadow-md transition p-5 flex flex-col justify-between gap-4">
      <div class="flex items-center justify-between gap-3">
        <div class="flex items-center gap-3 flex-1 min-w-0">
          <input type="checkbox" class="topic-checkbox w-5 h-5 rounded accent-[#6894c8] cursor-pointer shrink-0" value="${cfg.Topic_ID}" data-sheet="${cfg.Sheet_Name}" data-type="${isText ? 'text' : 'sheet'}">
          <h3 onclick="prepareTopicFilter('${cfg.Topic_ID}')" class="text-lg font-bold hover:text-[#6894c8] cursor-pointer transition truncate" title="${escapeHtml(cfg.Topic_Name)}">
            ${escapeHtml(cfg.Topic_Name)}
          </h3>
        </div>
        <div class="flex items-center gap-1.5 shrink-0">
          <button type="button" onclick="openEditTopicModal('${cfg.Topic_ID}')" class="btn-usumizu w-9 h-9 rounded-xl transition flex items-center justify-center" title="編輯主題設定">
            <svg viewBox="0 0 24 24" class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
              <path d="M17 3a2.828 2.828 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z"/>
            </svg>
          </button>
        </div>
      </div>
      <button type="button" onclick="prepareTopicFilter('${cfg.Topic_ID}')" class="btn-misora w-full py-2.5 font-bold rounded-xl text-sm transition shadow-sm">
        進入複習 →
      </button>
    </div>
  `;
  }).join('');
}

function openRevisionsModal() {
  const container = document.getElementById('revisions-list-container');
  if (!appState.revisions || appState.revisions.length === 0) {
    container.innerHTML = `<div class="p-8 text-center text-sm text-slate-400">目前沒有標記需要修訂的卡片 🎉</div>`;
  } else {
    container.innerHTML = appState.revisions.map(rev => `
      <label class="flex items-center gap-2.5 px-3.5 py-3 hover:bg-[#f3f9fb] cursor-pointer">
        <input type="checkbox" class="rev-checkbox w-4 h-4 rounded accent-[#6894c8] shrink-0" value="${rev.Rev_ID}">
        <span style="background-color: var(--usumizuiro);" class="px-2 py-0.5 text-xs font-bold rounded shrink-0">${escapeHtml(rev.Sheet_Name)}</span>
        <span style="background-color: var(--sorairo);" class="px-2 py-0.5 text-xs font-bold rounded shrink-0">第 ${escapeHtml(rev.Row_Index)} 列</span>
        <span class="japanese-text text-sm font-medium truncate flex-1 min-w-0" title="${escapeHtml(rev.Col_B_Data || '')}">${escapeHtml(rev.Col_B_Data || '（空白）')}</span>
      </label>
    `).join('');
  }
  openModal('modal-revisions');
}

async function handleDeleteSelectedRevisions() {
  const checked = Array.from(document.querySelectorAll('.rev-checkbox:checked'));
  if (checked.length === 0) return alert('請先勾選已修訂完成的紀錄！');

  const revisionIds = checked.map(cb => cb.value);
  setLoading(true);
  try {
    appState.revisions = await callGasPost({ action: 'deleteRevisions', revisionIds });
    updateRevisionBadge();
    openRevisionsModal();
  } catch (err) {
    alert('刪除修訂紀錄失敗：' + err.message);
  } finally {
    setLoading(false);
  }
}

let cachedArticleLibrary = [];
let editingTextTopicId = null;

function openAddTopicModal() {
  if (!GAS_URL) return openApiModal();
  openModal('modal-topic-type');
}

async function openAddSentenceTopicModal() {
  if (!GAS_URL) return openApiModal();
  editingTopicId = null;
  tempSheetCards = [];
  document.getElementById('topic-modal-title').textContent = '➕ 添加單句複習主題';
  setLoading(true);
  try {
    const sheets = await callGasGet({ action: 'getSheets' });
    const select = document.getElementById('topic-sheet-select');
    select.innerHTML = '<option value="">-- 請先選擇工作表 --</option>' +
      sheets.map(s => `<option value="${s}">${s}</option>`).join('');
    document.getElementById('topic-name').value = '';
    document.getElementById('column-config-fields').classList.add('hidden');
    openModal('modal-add-topic');
  } catch (err) {
    alert('載入工作表清單失敗：' + err.message);
  } finally {
    setLoading(false);
  }
}

let cachedTextSubfolders = [];

async function openAddTextTopicModal(presetCfg) {
  if (!GAS_URL) return openApiModal();
  editingTextTopicId = presetCfg ? presetCfg.Topic_ID : null;
  document.getElementById('text-topic-modal-title').textContent = presetCfg ? '✏️ 編輯文本複習主題' : '📄 添加文本複習主題';
  document.getElementById('text-topic-name').value = presetCfg ? presetCfg.Topic_Name : '';
  const folderSelect = document.getElementById('text-topic-folder-select');
  setLoading(true);
  try {
    const folders = await callGasGet({ action: 'getTextSubfolders' });
    cachedTextSubfolders = Array.isArray(folders) ? folders : [];
    folderSelect.innerHTML = '<option value="">-- 請先選擇資料夾 --</option>' +
      cachedTextSubfolders.map(f => `<option value="${escapeHtml(f.id)}">${escapeHtml(f.name)}</option>`).join('');

    const presetMeta = presetCfg ? getTextTopicMeta(presetCfg) : { folderId: '', categories: [] };
    if (presetMeta.folderId && cachedTextSubfolders.some(f => f.id === presetMeta.folderId)) {
      folderSelect.value = presetMeta.folderId;
      const res = await callGasGet({ action: 'getArticleLibrary', folderId: presetMeta.folderId });
      cachedArticleLibrary = res.articles || [];
      renderTextSyncErrors(res.errors || []);
      renderTextTopicCategoryColumns(presetMeta.categories);
    } else {
      cachedArticleLibrary = [];
      renderTextSyncErrors([]);
      renderTextTopicCategoryColumns([]);
    }
    openModal('modal-add-text-topic');
  } catch (err) {
    alert('載入雲端硬碟資料夾清單失敗：' + err.message);
  } finally {
    setLoading(false);
  }
}

async function handleTextTopicFolderChange() {
  const folderSelect = document.getElementById('text-topic-folder-select');
  const folderId = folderSelect ? folderSelect.value : '';
  if (!folderId) {
    cachedArticleLibrary = [];
    renderTextSyncErrors([]);
    renderTextTopicCategoryColumns([]);
    return;
  }
  const nameInput = document.getElementById('text-topic-name');
  if (nameInput && !nameInput.value.trim()) {
    const optText = folderSelect.options[folderSelect.selectedIndex]?.textContent || '';
    if (optText) nameInput.value = optText;
  }
  setLoading(true);
  try {
    const res = await callGasGet({ action: 'getArticleLibrary', folderId });
    cachedArticleLibrary = res.articles || [];
    renderTextSyncErrors(res.errors || []);
    renderTextTopicCategoryColumns([]);
  } catch (err) {
    alert('讀取資料夾內文本失敗：' + err.message);
  } finally {
    setLoading(false);
  }
}

async function forceSyncArticleLibrary() {
  const folderId = document.getElementById('text-topic-folder-select')?.value || '';
  if (!folderId) return;
  setLoading(true);
  try {
    const selectedBefore = Array.from(document.querySelectorAll('.text-cat-cb:checked')).map(cb => cb.value);
    const res = await callGasGet({ action: 'getArticleLibrary', folderId, force: 'true' });
    cachedArticleLibrary = res.articles || [];
    renderTextSyncErrors(res.errors || []);
    renderTextTopicCategoryColumns(selectedBefore);
  } catch (err) {
    alert('重新同步資料夾文本失敗：' + err.message);
  } finally {
    setLoading(false);
  }
}

function renderTextSyncErrors(errors) {
  const box = document.getElementById('text-sync-error-box');
  if (!box) return;
  if (!errors || errors.length === 0) {
    box.classList.add('hidden');
    box.innerHTML = '';
    return;
  }
  box.classList.remove('hidden');
  box.innerHTML = `<div class="font-bold">⚠️ 以下 TXT 文章解析發生錯誤（已嚴格中止載入該篇）：</div>` +
    errors.map(e => `<div>• [${escapeHtml(e.fileKey || '')}] <strong>${escapeHtml(e.articleId || '')}</strong>（${escapeHtml(e.sentenceNo || '-')}）：${escapeHtml(e.reason || '')}</div>`).join('');
}

function renderTextTopicCategoryColumns(selectedCategories) {
  const listContainer = document.getElementById('text-topic-category-list');
  const selectedSet = new Set(selectedCategories || []);
  const columnSets = [];

  cachedArticleLibrary.forEach(art => {
    const rawCat = String(art.Category || '').trim();
    const tokens = rawCat
      ? rawCat.split(/[,，]/).map(s => s.trim()).filter(Boolean)
      : ['__EMPTY__'];
    tokens.forEach((tok, idx) => {
      if (!columnSets[idx]) columnSets[idx] = new Set();
      columnSets[idx].add(tok);
    });
  });

  if (columnSets.length === 0) {
    const hasFolder = Boolean(document.getElementById('text-topic-folder-select')?.value);
    const hintText = hasFolder
      ? '此資料夾內尚無符合格式的 .txt 文本或 @category 標籤。'
      : '請先於上方選擇雲端硬碟資料夾以讀取文本。';
    listContainer.innerHTML = `<div class="text-xs text-slate-400 py-2">${hintText}</div>`;
    updateTextTopicMatchedPreview();
    return;
  }

  listContainer.innerHTML = columnSets.map(valSet => {
    const itemsHtml = Array.from(valSet).map(val => {
      const labelText = val === '__EMPTY__' ? '（空白）' : val;
      const isChecked = selectedSet.has(val) ? 'checked' : '';
      return `
        <label style="border-color: var(--usumizuiro);" class="flex items-center gap-2 cursor-pointer bg-white px-2.5 py-1.5 rounded-lg border hover:bg-[#f3f9fb] whitespace-nowrap">
          <input type="checkbox" value="${escapeHtml(val)}" ${isChecked} onchange="handleTextTopicCategoryChange()" class="text-cat-cb rounded accent-[#6894c8] shrink-0">
          <span class="text-xs font-medium" title="${escapeHtml(labelText)}">${escapeHtml(labelText)}</span>
        </label>
      `;
    }).join('');
    return `<div class="flex flex-col gap-1.5 shrink-0 min-w-[115px]">${itemsHtml}</div>`;
  }).join('');

  updateTextTopicMatchedPreview();
}

function toggleAllTextTopicCategories(checked) {
  document.querySelectorAll('.text-cat-cb').forEach(cb => cb.checked = checked);
  updateTextTopicMatchedPreview();
}

function handleTextTopicCategoryChange() {
  updateTextTopicMatchedPreview();
}

function getMatchedArticlesForTextModal() {
  const selected = Array.from(document.querySelectorAll('.text-cat-cb:checked')).map(cb => cb.value);
  if (selected.length === 0) return [...cachedArticleLibrary];
  return cachedArticleLibrary.filter(art => {
    const rawCat = String(art.Category || '').trim();
    const tokens = rawCat ? rawCat.split(/[,，]/).map(s => s.trim()).filter(Boolean) : ['__EMPTY__'];
    const tokenSet = new Set(tokens);
    return selected.every(req => tokenSet.has(req));
  });
}

function updateTextTopicMatchedPreview() {
  const matched = getMatchedArticlesForTextModal();
  const countEl = document.getElementById('text-topic-article-match-count');
  if (countEl) countEl.textContent = matched.length;
  const previewEl = document.getElementById('text-topic-matched-articles-preview');
  if (!previewEl) return;
  if (matched.length === 0) {
    previewEl.innerHTML = `<span class="text-rose-600 font-medium">沒有同時符合所有勾選標籤的文章。</span>`;
  } else {
    previewEl.innerHTML = matched.map(a =>
      `<div class="truncate">• <strong>${escapeHtml(a.ArticleID)}</strong>：${escapeHtml(a['Article Title'] || '')} <span class="text-slate-400">(${escapeHtml(a.Category || '無分類')})</span></div>`
    ).join('');
  }
}

async function submitNewTextTopic() {
  const topicName = document.getElementById('text-topic-name').value.trim();
  const folderSelect = document.getElementById('text-topic-folder-select');
  const folderId = folderSelect ? folderSelect.value : '';
  const folderName = folderSelect ? (folderSelect.options[folderSelect.selectedIndex]?.textContent || '') : '';
  const categories = Array.from(document.querySelectorAll('.text-cat-cb:checked')).map(cb => cb.value);
  const matched = getMatchedArticlesForTextModal();

  if (!topicName) {
    alert('請輸入文本主題名稱！');
    return;
  }
  if (!folderId) {
    alert('請先選擇雲端硬碟資料夾！');
    return;
  }
  if (matched.length === 0) {
    alert('目前勾選的標籤沒有符合任何文章，請調整勾選條件！');
    return;
  }

  setLoading(true);
  try {
    const actionName = editingTextTopicId ? 'updateConfig' : 'saveConfig';
    const configPayload = {
      sourceType: 'text',
      topicName: topicName,
      folderId: folderId,
      folderName: folderName,
      categories: categories,
      articleIds: []
    };
    if (editingTextTopicId) configPayload.topicId = editingTextTopicId;

    appState.configs = await callGasPost({
      action: actionName,
      config: configPayload
    });
    editingTextTopicId = null;
    closeModal('modal-add-text-topic');
    renderHomeTopics();
  } catch (err) {
    alert('儲存文本主題失敗：' + err.message);
  } finally {
    setLoading(false);
  }
}

async function openEditTopicModal(topicId) {
  if (!GAS_URL) return openApiModal();
  const cfg = appState.configs.find(c => String(c.Topic_ID) === String(topicId));
  if (!cfg) return;
  if (isTextTopicConfig(cfg)) {
    return openAddTextTopicModal(cfg);
  }
  editingTopicId = cfg.Topic_ID;
  document.getElementById('topic-modal-title').textContent = '✏️ 編輯單句複習主題';
  setLoading(true);
  try {
    const sheets = await callGasGet({ action: 'getSheets' });
    const select = document.getElementById('topic-sheet-select');
    select.innerHTML = '<option value="">-- 請先選擇工作表 --</option>' +
      sheets.map(s => `<option value="${s}">${s}</option>`).join('');
    document.getElementById('topic-name').value = cfg.Topic_Name;
    select.value = cfg.Sheet_Name;
    await loadSheetColumnsForConfig(cfg.Sheet_Name, {
      questionCol: cfg.Question_Col,
      hintCols: Array.isArray(cfg.Hint_Cols_JSON) ? cfg.Hint_Cols_JSON : [],
      answerCols: Array.isArray(cfg.Answer_Cols_JSON) ? cfg.Answer_Cols_JSON : []
    });
    openModal('modal-add-topic');
  } catch (err) {
    alert('載入主題設定失敗：' + err.message);
  } finally {
    setLoading(false);
  }
}

async function handleSheetSelectChange() {
  const sheetName = document.getElementById('topic-sheet-select').value;
  if (!sheetName) {
    tempSheetCards = [];
    document.getElementById('column-config-fields').classList.add('hidden');
    return;
  }
  setLoading(true);
  try {
    await loadSheetColumnsForConfig(sheetName, null);
    if (!document.getElementById('topic-name').value) {
      document.getElementById('topic-name').value = sheetName;
    }
  } catch (err) {
    alert('讀取標題列失敗：' + err.message);
  } finally {
    setLoading(false);
  }
}

async function loadSheetColumnsForConfig(sheetName, preset) {
  const res = await callGasGet({ action: 'getCards', sheetName });
  tempSheetHeaders = res.headers.filter((h, idx) => idx > 0 && h);
  tempSheetCards = res.cards || [];

  const qSelect = document.getElementById('topic-question-col');
  qSelect.innerHTML = tempSheetHeaders.map(h => `<option value="${h}">${h}</option>`).join('');
  if (preset && preset.questionCol && tempSheetHeaders.includes(preset.questionCol)) {
    qSelect.value = preset.questionCol;
  }

  const renderCheckboxes = (containerId, cls, selectedList) => {
    document.getElementById(containerId).innerHTML = tempSheetHeaders.map(h => {
      const isChecked = selectedList && selectedList.includes(h) ? 'checked' : '';
      return `
        <label class="flex items-center gap-2 cursor-pointer">
          <input type="checkbox" value="${h}" ${isChecked} class="${cls} rounded accent-[#6894c8]">
          <span class="truncate" title="${escapeHtml(h)}">${escapeHtml(h)}</span>
        </label>
      `;
    }).join('');
  };

  renderCheckboxes('topic-hint-cols', 'hint-col-cb', preset ? preset.hintCols : []);
  renderCheckboxes('topic-answer-cols', 'answer-col-cb', preset ? preset.answerCols : []);
  document.getElementById('column-config-fields').classList.remove('hidden');
}

function openRandomPreviewModal() {
  const sheetName = document.getElementById('topic-sheet-select').value;
  if (!sheetName) {
    alert('請先選擇工作表 (Sheet) 再進行預覽！');
    return;
  }
  if (!tempSheetCards || tempSheetCards.length === 0) {
    alert('該工作表目前沒有資料列可供預覽！');
    return;
  }
  renderRandomCardSample();
  openModal('modal-random-preview');
}

function renderRandomCardSample() {
  const qCol = document.getElementById('topic-question-col').value;
  const hintCols = Array.from(document.querySelectorAll('.hint-col-cb:checked')).map(el => el.value);
  const ansCols = Array.from(document.querySelectorAll('.answer-col-cb:checked')).map(el => el.value);

  const randomIdx = Math.floor(Math.random() * tempSheetCards.length);
  const sampleCard = tempSheetCards[randomIdx];

  document.getElementById('random-preview-meta').textContent =
    `資料來源：第 ${sampleCard._rowIndex} 列（共 ${tempSheetCards.length} 筆資料隨機抽選）`;

  const hintsEl = document.getElementById('rand-preview-hints');
  hintsEl.innerHTML = hintCols.length
    ? hintCols.map(h => `<div><strong>${escapeHtml(h)}：</strong>${escapeHtml(sampleCard[h] || '（空白）')}</div>`).join('')
    : '<span class="text-slate-400">（未設定提示欄位）</span>';

  const rawQ = String(sampleCard[qCol] || '').trim();
  const clozeRegex = /^(.*?)\[(.+?)\](.*)$/;
  const match = rawQ.match(clozeRegex);

  const qEl = document.getElementById('rand-preview-question');
  const fullEl = document.getElementById('rand-preview-full-sentence');

  if (match) {
    qEl.innerHTML = `
      <span>${escapeHtml(match[1])}</span>
      <span style="border-color: var(--misorairo); background-color: #ffffff; color: var(--misorairo);" class="inline-block border-b-2 px-3 py-0.5 mx-1 text-xs rounded">輸入框</span>
      <span>${escapeHtml(match[3])}</span>
    `;
    fullEl.innerHTML = `${escapeHtml(match[1])}<span class="underline decoration-2 mx-0.5">${escapeHtml(match[2])}</span>${escapeHtml(match[3])}`;
  } else {
    qEl.innerHTML = `<span class="text-rose-600 text-xs">⚠️ 此列「${escapeHtml(qCol)}」缺少 [ ] 符號：${escapeHtml(rawQ || '（空白）')}</span>`;
    fullEl.textContent = rawQ || '（空白）';
  }

  const ansEl = document.getElementById('rand-preview-answers');
  ansEl.innerHTML = ansCols.length
    ? ansCols.map(h => `<div><strong>${escapeHtml(h)}：</strong>${escapeHtml(sampleCard[h] || '（空白）')}</div>`).join('')
    : '<span class="text-slate-400">（未設定答案展示欄位）</span>';
}

async function submitNewTopic() {
  const topicName = document.getElementById('topic-name').value.trim();
  const sheetName = document.getElementById('topic-sheet-select').value;
  const questionCol = document.getElementById('topic-question-col').value;
  const hintCols = Array.from(document.querySelectorAll('.hint-col-cb:checked')).map(el => el.value);
  const answerCols = Array.from(document.querySelectorAll('.answer-col-cb:checked')).map(el => el.value);

  if (!topicName || !sheetName || !questionCol) {
    alert('請填寫主題名稱並選擇工作表與出題欄位！');
    return;
  }

  setLoading(true);
  try {
    const actionName = editingTopicId ? 'updateConfig' : 'saveConfig';
    const configPayload = { topicName, sheetName, questionCol, hintCols, answerCols };
    if (editingTopicId) configPayload.topicId = editingTopicId;

    appState.configs = await callGasPost({
      action: actionName,
      config: configPayload
    });
    editingTopicId = null;
    closeModal('modal-add-topic');
    renderHomeTopics();
  } catch (err) {
    alert('儲存主題失敗：' + err.message);
  } finally {
    setLoading(false);
  }
}

async function handleDeleteSelectedTopics() {
  const checked = Array.from(document.querySelectorAll('.topic-checkbox:checked'));
  if (checked.length === 0) return alert('請先勾選要刪除的主題！');
  if (!confirm(`確定要刪除勾選的 ${checked.length} 個主題嗎？（不會刪除試算表內的原始資料）`)) return;

  const topicIds = checked.map(cb => cb.value);
  setLoading(true);
  try {
    appState.configs = await callGasPost({ action: 'deleteConfigs', topicIds });
    if (appState.travel.topicProgress || appState.travel.topicFilters) {
      topicIds.forEach(id => {
        if (appState.travel.topicProgress) delete appState.travel.topicProgress[id];
        if (appState.travel.topicFilters) delete appState.travel.topicFilters[id];
      });
      callGasPost({ action: 'saveTravel', travel: appState.travel }).catch(() => {});
    }
    renderHomeTopics();
  } catch (err) {
    alert('刪除失敗：' + err.message);
  } finally {
    setLoading(false);
  }
}

async function handleClearSelectedProgress() {
  const checked = Array.from(document.querySelectorAll('.topic-checkbox:checked'));
  if (checked.length === 0) return alert('請先勾選要清除複習紀錄的主題！');
  if (!confirm(`確定要清除勾選主題的所有練習次數與對錯紀錄嗎？`)) return;

  setLoading(true);
  try {
    let allCardIds = [];
    for (const cb of checked) {
      const cfg = appState.configs.find(c => String(c.Topic_ID) === String(cb.value));
      if (cfg && isTextTopicConfig(cfg)) {
        const meta = getTextTopicMeta(cfg);
        const res = await callGasGet({
          action: 'getTextCards',
          folderId: meta.folderId || '',
          categoriesJson: JSON.stringify(meta.categories || []),
          articleIdsJson: JSON.stringify(meta.articleIds || [])
        });
        allCardIds.push(...(res.cards || []).map(c => c._id));
      } else {
        const sheetName = cb.dataset.sheet;
        const res = await callGasGet({ action: 'getCards', sheetName });
        allCardIds.push(...res.cards.map(c => c._id));
      }
    }
    await callGasPost({ action: 'clearProgress', cardIds: allCardIds });
    allCardIds.forEach(id => delete appState.progress[id]);
    if (appState.travel.topicProgress || appState.travel.topicFilters) {
      checked.forEach(cb => {
        if (appState.travel.topicProgress) delete appState.travel.topicProgress[cb.value];
        if (appState.travel.topicFilters) delete appState.travel.topicFilters[cb.value];
      });
      await callGasPost({ action: 'saveTravel', travel: appState.travel });
    }
    alert('已成功清除勾選主題的複習紀錄！');
  } catch (err) {
    alert('清除紀錄失敗：' + err.message);
  } finally {
    setLoading(false);
  }
}


function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
  
