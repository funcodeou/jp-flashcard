let GAS_URL = localStorage.getItem('jp_flashcard_gas_url') || '';
let CF_API_URL = localStorage.getItem('jp_flashcard_cf_api_url') || 'https://api.momistabi.com';
let CF_API_TOKEN = localStorage.getItem('jp_flashcard_cf_token') || '';

function isCloudflareEnabled() {
  return Boolean(CF_API_URL && CF_API_TOKEN);
}

function hasAnyBackendConfigured() {
  return isCloudflareEnabled() || Boolean(GAS_URL);
}

function absorbHashSyncConfig() {
  const hash = window.location.hash || '';
  if (!hash || !hash.includes('cf_token=')) return;
  try {
    const params = new URLSearchParams(hash.slice(1));
    const api = (params.get('cf_api') || '').trim().replace(/\/$/, '');
    const token = (params.get('cf_token') || '').trim();
    const gas = (params.get('gas') || '').trim();
    if (api) {
      CF_API_URL = api;
      localStorage.setItem('jp_flashcard_cf_api_url', CF_API_URL);
    }
    if (token) {
      CF_API_TOKEN = token;
      localStorage.setItem('jp_flashcard_cf_token', CF_API_TOKEN);
    }
    if (gas) {
      GAS_URL = gas;
      localStorage.setItem('jp_flashcard_gas_url', GAS_URL);
    }
    history.replaceState(null, '', window.location.pathname + window.location.search);
  } catch {
    // 忽略格式錯誤的 hash
  }
}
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
  absorbHashSyncConfig();
  applyCardTheme('front', frontThemeId);
  applyCardTheme('back', backThemeId);
  initMapNodes();
  renderMoominCharacterGrid();
  selectAssistMode('warmup');
  if (!hasAnyBackendConfigured()) {
    openApiModal();
  } else {
    fetchInitData();
  }
});

function setLoading(show, customMessage) {
  const bar = document.getElementById('loading-bar');
  if (!bar) return;
  if (show) {
    if (customMessage) {
      bar.textContent = customMessage;
    } else {
      bar.textContent = isCloudflareEnabled()
        ? '⏳ 正在同步 Cloudflare 雲端資料...'
        : '⏳ 正在與 Google 試算表同步資料...';
    }
  }
  bar.classList.toggle('hidden', !show);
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

async function callDirectGasGet(params) {
  if (!GAS_URL) throw new Error('尚未設定 GAS 網址');
  const query = new URLSearchParams(params).toString();
  const res = await fetch(`${GAS_URL}?${query}`);
  const json = await res.json();
  if (json.status !== 'success') throw new Error(json.message || 'GAS API 錯誤');
  return json.data;
}

async function callCloudflareGet(params) {
  const base = CF_API_URL.replace(/\/$/, '');
  const query = new URLSearchParams(params).toString();
  const res = await fetch(`${base}/api?${query}`, {
    headers: { Authorization: `Bearer ${CF_API_TOKEN}` }
  });
  const json = await res.json();
  if (json.status !== 'success') throw new Error(json.message || 'Cloudflare API 錯誤');
  return json.data;
}

async function callCloudflarePost(payload) {
  const base = CF_API_URL.replace(/\/$/, '');
  const res = await fetch(`${base}/api`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${CF_API_TOKEN}`
    },
    body: JSON.stringify(payload)
  });
  const json = await res.json();
  if (json.status !== 'success') throw new Error(json.message || 'Cloudflare 寫入錯誤');
  return json.data;
}

function getCacheKeyForGet(params) {
  if (!params || !params.action) return null;
  if (params.action === 'getCards' && params.sheetName) return `cards:${params.sheetName}`;
  if ((params.action === 'getTextCards' || params.action === 'getArticleLibrary') && params.folderId) {
    return `textFolder:${params.folderId}`;
  }
  if (params.action === 'getSheets') return 'sheets';
  if (params.action === 'getTextSubfolders') return 'textSubfolders';
  return null;
}

async function fetchRemoteGetAndCache(params, cacheKey) {
  if (isCloudflareEnabled()) {
    try {
      const data = await callCloudflareGet(params);
      if (cacheKey && typeof localCacheSet === 'function') {
        localCacheSet(cacheKey, data);
      }
      return data;
    } catch (cfErr) {
      // 若 R2 尚未發布該工作表且有設定 GAS 備援，自動退回 GAS 並順手快取
      if (GAS_URL && (params.action === 'getCards' || params.action === 'getSheets' || params.action === 'getTextSubfolders' || params.action === 'getTextCards' || params.action === 'getArticleLibrary')) {
        const fallbackData = await callDirectGasGet(params);
        if (cacheKey && typeof localCacheSet === 'function') localCacheSet(cacheKey, fallbackData);
        return fallbackData;
      }
      throw cfErr;
    }
  }
  const data = await callDirectGasGet(params);
  if (cacheKey && typeof localCacheSet === 'function') localCacheSet(cacheKey, data);
  return data;
}

async function callGasGet(params) {
  const cacheKey = getCacheKeyForGet(params);
  const canUseSwr = cacheKey && (
    params.action === 'getCards' ||
    params.action === 'getTextCards' ||
    params.action === 'getArticleLibrary'
  );

  // 進入主題時若有 IndexedDB 快取，直接 0ms 瞬開，背景靜默向雲端更新下次快取
  if (canUseSwr && typeof localCacheGet === 'function') {
    const cached = await localCacheGet(cacheKey);
    if (cached) {
      fetchRemoteGetAndCache(params, cacheKey).catch(() => {});
      return cached;
    }
  }

  try {
    return await fetchRemoteGetAndCache(params, cacheKey);
  } catch (err) {
    if (cacheKey && typeof localCacheGet === 'function') {
      const cached = await localCacheGet(cacheKey);
      if (cached) return cached;
    }
    throw err;
  }
}

async function callGasPost(payload) {
  if (isCloudflareEnabled()) {
    const data = await callCloudflarePost(payload);
    if (typeof localCacheSet === 'function') {
      localCacheSet('initData', {
        configs: appState.configs,
        progress: appState.progress,
        revisions: appState.revisions,
        travel: appState.travel
      });
    }
    return data;
  }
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

function applyInitDataToState(data) {
  if (!data || typeof data !== 'object') return;
  appState.configs = data.configs || [];
  appState.progress = data.progress || {};
  appState.revisions = data.revisions || [];
  if (data.travel) appState.travel = { ...appState.travel, ...data.travel };
  renderHomeTopics();
  updateRevisionBadge();
  updateTravelUI();
}

async function fetchInitData() {
  // 1. 先從本機 IndexedDB 瞬開上次快取（< 50ms）
  let hadCached = false;
  if (typeof localCacheGet === 'function') {
    const cached = await localCacheGet('initData');
    if (cached && typeof cached === 'object') {
      applyInitDataToState(cached);
      hadCached = true;
    }
  }

  if (!hadCached) setLoading(true);
  try {
    const data = await callGasGet({ action: 'getInitData' });
    applyInitDataToState(data);
    if (typeof localCacheSet === 'function') {
      localCacheSet('initData', data);
    }
    if (!appState.travel.character) {
      openCharacterModal();
    }
  } catch (err) {
    if (!hadCached) {
      alert('連線雲端資料庫失敗，請確認 API 網址與金鑰：\n' + err.message);
      openApiModal();
    } else {
      console.warn('背景同步失敗，目前顯示本機快取資料:', err.message);
    }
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

function setSyncStatusMsg(text, isError = false) {
  const el = document.getElementById('sync-status-msg');
  if (!el) return;
  if (!text) {
    el.classList.add('hidden');
    return;
  }
  el.textContent = text;
  el.style.color = isError ? '#b91c1c' : 'var(--ink-deep)';
  el.classList.remove('hidden');
}

function toggleApiInfoPopover() {
  const pop = document.getElementById('api-info-popover');
  if (pop) pop.classList.toggle('hidden');
}

function toggleApiTokenVisibility() {
  const input = document.getElementById('input-cf-api-token');
  if (!input) return;
  input.type = input.type === 'password' ? 'text' : 'password';
}

function openApiModal() {
  const cfUrlEl = document.getElementById('input-cf-api-url');
  const cfTokenEl = document.getElementById('input-cf-api-token');
  const gasEl = document.getElementById('input-gas-url');
  const pop = document.getElementById('api-info-popover');
  if (cfUrlEl) cfUrlEl.value = CF_API_URL || 'https://api.momistabi.com';
  if (cfTokenEl) {
    cfTokenEl.value = CF_API_TOKEN || '';
    cfTokenEl.type = 'password';
  }
  if (gasEl) gasEl.value = GAS_URL || '';
  if (pop) pop.classList.add('hidden');
  setSyncStatusMsg('');
  openModal('modal-api');
}

function persistModalApiInputs() {
  const cfUrl = (document.getElementById('input-cf-api-url')?.value || '').trim().replace(/\/$/, '');
  const cfToken = (document.getElementById('input-cf-api-token')?.value || '').trim();
  const gasUrl = (document.getElementById('input-gas-url')?.value || '').trim();
  CF_API_URL = cfUrl || 'https://api.momistabi.com';
  CF_API_TOKEN = cfToken;
  GAS_URL = gasUrl;
  localStorage.setItem('jp_flashcard_cf_api_url', CF_API_URL);
  localStorage.setItem('jp_flashcard_cf_token', CF_API_TOKEN);
  localStorage.setItem('jp_flashcard_gas_url', GAS_URL);
}

function saveGasUrl() {
  persistModalApiInputs();
  if (!hasAnyBackendConfigured()) {
    alert('請輸入 Cloudflare API 金鑰，或填寫 Google Apps Script 網址！');
    return;
  }
  closeModal('modal-api');
  fetchInitData();
}

async function migrateGasRecordsToCloudflare() {
  persistModalApiInputs();
  if (!isCloudflareEnabled()) return alert('請先填入 Cloudflare API 網址與個人同步金鑰！');
  if (!GAS_URL) return alert('請先填入原本的 Google Apps Script 網址才能讀取舊紀錄！');

  setSyncStatusMsg('正在從 Google 試算表讀取既有紀錄並匯入 Cloudflare D1...');
  setLoading(true);
  try {
    const legacy = await callDirectGasGet({ action: 'getInitData' });
    const res = await callCloudflarePost({ action: 'importInitData', data: legacy });
    setSyncStatusMsg(
      `匯入完成！主題 ${res.importedConfigs} 個、刷卡紀錄 ${res.importedProgress} 筆、修訂 ${res.importedRevisions} 筆。`
    );
    await fetchInitData();
  } catch (err) {
    setSyncStatusMsg('匯入失敗：' + err.message, true);
  } finally {
    setLoading(false);
  }
}

async function syncGasContentToCloudflare() {
  persistModalApiInputs();
  if (!isCloudflareEnabled()) return alert('請先填入 Cloudflare API 網址與個人同步金鑰！');
  if (!GAS_URL) return alert('請先填入 Google Apps Script 網址才能讀取 Google Sheet 題庫！');

  setSyncStatusMsg('正在讀取 Google Sheet 工作表與文本清單...');
  setLoading(true);
  try {
    const sheetNames = await callDirectGasGet({ action: 'getSheets' });
    const sheetsPayload = [];
    for (let i = 0; i < sheetNames.length; i++) {
      const name = sheetNames[i];
      setSyncStatusMsg(`正在同步工作表 (${i + 1}/${sheetNames.length})：${name}`);
      const cardData = await callDirectGasGet({ action: 'getCards', sheetName: name });
      sheetsPayload.push({
        sheetName: name,
        headers: cardData.headers || [],
        cards: cardData.cards || []
      });
    }

    let textSubfolders = [];
    const textFoldersPayload = [];
    try {
      const folders = await callDirectGasGet({ action: 'getTextSubfolders' });
      if (Array.isArray(folders)) {
        textSubfolders = folders;
        for (let i = 0; i < folders.length; i++) {
          const f = folders[i];
          setSyncStatusMsg(`正在同步文章資料夾 (${i + 1}/${folders.length})：${f.name || f.id}`);
          const [libRes, cardsRes] = await Promise.all([
            callDirectGasGet({ action: 'getArticleLibrary', folderId: f.id }).catch(() => ({ articles: [] })),
            callDirectGasGet({ action: 'getTextCards', folderId: f.id }).catch(() => ({ cards: [] }))
          ]);
          textFoldersPayload.push({
            folderId: f.id,
            articles: libRes.articles || [],
            cards: cardsRes.cards || []
          });
        }
      }
    } catch {
      // 若尚未設定文章資料夾則略過
    }

    setSyncStatusMsg('正在寫入 Cloudflare R2 全球快取...');
    const pubRes = await callCloudflarePost({
      action: 'publishContent',
      sheetNames,
      sheets: sheetsPayload,
      textSubfolders,
      textFolders: textFoldersPayload
    });

    if (typeof localCacheClear === 'function') await localCacheClear();
    setSyncStatusMsg(
      `同步完成！已發布 ${pubRes.publishedSheets} 張工作表、${pubRes.publishedTexts} 個文章資料夾至 R2。`
    );
  } catch (err) {
    setSyncStatusMsg('同步失敗：' + err.message, true);
  } finally {
    setLoading(false);
  }
}

async function copyCrossDeviceLink() {
  persistModalApiInputs();
  if (!isCloudflareEnabled()) return alert('請先填入 Cloudflare API 網址與個人同步金鑰！');
  const params = new URLSearchParams();
  params.set('cf_api', CF_API_URL);
  params.set('cf_token', CF_API_TOKEN);
  if (GAS_URL) params.set('gas', GAS_URL);
  const link = `${window.location.origin}${window.location.pathname}#${params.toString()}`;
  try {
    await navigator.clipboard.writeText(link);
    setSyncStatusMsg('已複製跨裝置設定連結！貼到手機瀏覽器開啟即可自動完成綁定。');
  } catch {
    prompt('請手動複製以下跨裝置設定連結：', link);
  }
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
  if (!hasAnyBackendConfigured()) return openApiModal();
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

    const presetMeta = presetCfg ? getTextTopicMeta(presetCfg) : { folderId: '' };
    if (presetMeta.folderId && cachedTextSubfolders.some(f => f.id === presetMeta.folderId)) {
      folderSelect.value = presetMeta.folderId;
      const res = await callGasGet({ action: 'getArticleLibrary', folderId: presetMeta.folderId });
      cachedArticleLibrary = res.articles || [];
      renderTextSyncErrors(res.errors || []);
    } else {
      cachedArticleLibrary = [];
      renderTextSyncErrors([]);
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
  } catch (err) {
    alert('讀取資料夾內文本失敗：' + err.message);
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

async function submitNewTextTopic() {
  const topicName = document.getElementById('text-topic-name').value.trim();
  const folderSelect = document.getElementById('text-topic-folder-select');
  const folderId = folderSelect ? folderSelect.value : '';
  const folderName = folderSelect ? (folderSelect.options[folderSelect.selectedIndex]?.textContent || '') : '';

  if (!topicName) {
    alert('請輸入文本主題名稱！');
    return;
  }
  if (!folderId) {
    alert('請先選擇雲端硬碟資料夾！');
    return;
  }

  setLoading(true);
  try {
    const res = await callGasGet({ action: 'getArticleLibrary', folderId });
    const folderArticles = res.articles || [];
    renderTextSyncErrors(res.errors || []);
    if (folderArticles.length === 0) {
      alert('所選資料夾內沒有找到任何可用的 .txt 文本！');
      return;
    }

    const actionName = editingTextTopicId ? 'updateConfig' : 'saveConfig';
    const configPayload = {
      sourceType: 'text',
      topicName: topicName,
      folderId: folderId,
      folderName: folderName,
      categories: [],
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

const _topicQuestionHintCache = {};

function getTopicQuestionHintCol(cfg) {
  if (!cfg) return '';
  if (cfg.Question_Hint_Col && String(cfg.Question_Hint_Col).trim() !== '') {
    return String(cfg.Question_Hint_Col).trim();
  }
  const tid = String(cfg.Topic_ID || '');
  if (tid) {
    if (appState.travel && appState.travel.topicQuestionHints && appState.travel.topicQuestionHints[tid]) {
      return String(appState.travel.topicQuestionHints[tid]).trim();
    }
    if (_topicQuestionHintCache[tid]) {
      return String(_topicQuestionHintCache[tid]).trim();
    }
  }
  return '';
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
      questionHintCol: getTopicQuestionHintCol(cfg),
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

  const qHintSelect = document.getElementById('topic-question-hint-col');
  if (qHintSelect) {
    qHintSelect.innerHTML = '<option value="">（無）</option>' +
      tempSheetHeaders.map(h => `<option value="${h}">${h}</option>`).join('');
    if (preset && preset.questionHintCol && tempSheetHeaders.includes(preset.questionHintCol)) {
      qHintSelect.value = preset.questionHintCol;
    } else {
      qHintSelect.value = '';
    }
  }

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
  const qHintCol = document.getElementById('topic-question-hint-col')?.value || '';
  const qCol = document.getElementById('topic-question-col').value;
  const hintCols = Array.from(document.querySelectorAll('.hint-col-cb:checked')).map(el => el.value);
  const ansCols = Array.from(document.querySelectorAll('.answer-col-cb:checked')).map(el => el.value);

  const randomIdx = Math.floor(Math.random() * tempSheetCards.length);
  const sampleCard = tempSheetCards[randomIdx];

  document.getElementById('random-preview-meta').textContent =
    `資料來源：第 ${sampleCard._rowIndex} 列（共 ${tempSheetCards.length} 筆資料隨機抽選）`;

  const previewRowIdHtml = `<div><strong>Row ID: </strong>${escapeHtml(sampleCard._rowIndex || '—')}</div>`;
  const hintsEl = document.getElementById('rand-preview-hints');
  hintsEl.innerHTML = previewRowIdHtml + (hintCols.length
    ? hintCols.map(h => `<div><strong>${escapeHtml(h)}：</strong>${escapeHtml(sampleCard[h] || '（空白）')}</div>`).join('')
    : '');

  const rawQ = String(sampleCard[qCol] || '').trim();
  const clozeRegex = /^(.*?)\[(.+?)\](.*)$/;
  const match = rawQ.match(clozeRegex);

  const qEl = document.getElementById('rand-preview-question');
  const fullEl = document.getElementById('rand-preview-full-sentence');

  const qHintSampleHtml = qHintCol && sampleCard[qHintCol]
    ? `<div class="text-sm font-semibold mb-2">${escapeHtml(sampleCard[qHintCol])}</div><div class="w-16 mx-auto mb-2.5 border-t" style="border-color: var(--mizuiro);"></div>`
    : '';

  if (match) {
    qEl.innerHTML = `
      ${qHintSampleHtml}
      <span>${escapeHtml(match[1])}</span>
      <span style="background-color: #ffffff; color: var(--misorairo);" class="inline-block px-3 py-0.5 mx-1 text-xs rounded">輸入框</span>
      <span>${escapeHtml(match[3])}</span>
    `;
    fullEl.innerHTML = `${escapeHtml(match[1])}<span class="underline decoration-2 mx-0.5">${escapeHtml(match[2])}</span>${escapeHtml(match[3])}`;
  } else {
    qEl.innerHTML = `<span class="text-rose-600 text-xs">⚠️ 此列「${escapeHtml(qCol)}」缺少 [ ] 符號：${escapeHtml(rawQ || '（空白）')}</span>`;
    fullEl.textContent = rawQ || '（空白）';
  }

  const ansEl = document.getElementById('rand-preview-answers');
  ansEl.innerHTML = previewRowIdHtml + (ansCols.length
    ? ansCols.map(h => `<div><strong>${escapeHtml(h)}：</strong>${escapeHtml(sampleCard[h] || '（空白）')}</div>`).join('')
    : '');
}

async function submitNewTopic() {
  const topicName = document.getElementById('topic-name').value.trim();
  const sheetName = document.getElementById('topic-sheet-select').value;
  const questionHintCol = document.getElementById('topic-question-hint-col')?.value || '';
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
    const configPayload = { topicName, sheetName, questionHintCol, questionCol, hintCols, answerCols };
    if (editingTopicId) configPayload.topicId = editingTopicId;

    const prevIds = new Set((appState.configs || []).map(c => String(c.Topic_ID)));
    const targetEditId = editingTopicId ? String(editingTopicId) : '';
    appState.configs = await callGasPost({
      action: actionName,
      config: configPayload
    });

    let resolvedTopicId = targetEditId;
    if (!resolvedTopicId && Array.isArray(appState.configs)) {
      const created = appState.configs.find(c => !prevIds.has(String(c.Topic_ID)) && c.Topic_Name === topicName);
      if (created) resolvedTopicId = String(created.Topic_ID);
    }
    if (resolvedTopicId) {
      _topicQuestionHintCache[resolvedTopicId] = questionHintCol;
      if (!appState.travel.topicQuestionHints || typeof appState.travel.topicQuestionHints !== 'object') {
        appState.travel.topicQuestionHints = {};
      }
      appState.travel.topicQuestionHints[resolvedTopicId] = questionHintCol;
      await callGasPost({ action: 'saveTravel', travel: appState.travel }).catch(err => console.error('儲存出題欄位1設定失敗:', err));
    }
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
  
