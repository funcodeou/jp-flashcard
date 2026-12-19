// ==================== 當地旅遊導覽手冊（Cloudflare R2 直連＋前端快取＋GAS 備援） ====================
const TRAVEL_GUIDE_R2_BASE = 'https://img.momistabi.com/jp-guides/';
const travelGuideMemoryCache = {};
let travelGuideRequestSeq = 0;

let guideState = {
  placeId: 'tokyo_start',
  cityName: '',
  articles: [],
  currentIndex: 0,
  langMode: 'zh', // 'zh' | 'ja' | 'bilingual'
  tocOpen: false
};

async function fetchTravelGuideFromR2(placeId) {
  const url = `${TRAVEL_GUIDE_R2_BASE}${encodeURIComponent(placeId)}.json`;
  const res = await fetch(url, { cache: 'default' });
  if (!res.ok) return null;
  const data = await res.json();
  if (Array.isArray(data?.articles)) return data.articles;
  if (Array.isArray(data)) return data;
  return null;
}

function parseTravelGuideTxt(rawText, targetPlaceId) {
  const text = String(rawText || '').replace(/\r\n/g, '\n');
  const blockRegex = /@article:\s*([^\n]+)\n([\s\S]*?)@end/g;
  const parsed = [];
  let match;

  while ((match = blockRegex.exec(text)) !== null) {
    const articleId = match[1].trim();
    const body = match[2];

    const titleJMatch = body.match(/@title_j:\s*([^\n]*)/);
    const titleCMatch = body.match(/@title_c:\s*([^\n]*)/);
    const catMatch    = body.match(/@category:\s*([^\n]*)/);

    const catRaw = catMatch ? catMatch[1].trim() : '';
    const catParts = catRaw.split(/[,，]/).map(s => s.trim()).filter(Boolean);
    const placeId = catParts[0] || '';
    const orderNum = parseInt(catParts[1], 10) || (parsed.length + 1);

    if (targetPlaceId && placeId && placeId !== targetPlaceId) {
      continue;
    }

    const jMap = {};
    const cMap = {};
    const lineRegex = /^([jc])(\d+)_(.*)$/gm;
    let lineMatch;
    while ((lineMatch = lineRegex.exec(body)) !== null) {
      const lang = lineMatch[1];
      const num = parseInt(lineMatch[2], 10);
      const content = lineMatch[3].trim();
      if (lang === 'j') jMap[num] = content;
      if (lang === 'c') cMap[num] = content;
    }

    const sentenceNums = Array.from(new Set([...Object.keys(jMap), ...Object.keys(cMap)]))
      .map(n => parseInt(n, 10))
      .sort((a, b) => a - b);

    const sentences = sentenceNums.map(num => ({
      no: num,
      ja: jMap[num] || '',
      zh: cMap[num] || ''
    }));

    parsed.push({
      articleId,
      placeId,
      order: orderNum,
      titleJa: titleJMatch ? titleJMatch[1].trim() : articleId,
      titleZh: titleCMatch ? titleCMatch[1].trim() : articleId,
      sentences
    });
  }

  parsed.sort((a, b) => a.order - b.order);
  return parsed;
}

async function openTravelGuideModal(placeId, cityName) {
  closeModal('modal-album');
  const stopObj = (typeof JAPAN_ROUTE !== 'undefined')
    ? JAPAN_ROUTE.find(s => s.id === placeId)
    : null;

  const reqSeq = ++travelGuideRequestSeq;
  guideState.placeId = placeId;
  guideState.cityName = cityName || (stopObj ? stopObj.name : placeId);
  guideState.currentIndex = 0;
  guideState.tocOpen = false;

  document.getElementById('guide-city-title').textContent = guideState.cityName;
  document.getElementById('guide-toc-list').classList.add('hidden');
  document.getElementById('guide-toc-chevron').textContent = '▾';

  let rawArticles = Array.isArray(travelGuideMemoryCache[placeId])
    ? travelGuideMemoryCache[placeId]
    : null;

  if (!rawArticles) {
    document.getElementById('guide-article-title').textContent = '載入中...';
    document.getElementById('guide-sentences-container').innerHTML = '';
    openModal('modal-travel-guide');

    // 1. 優先從 Cloudflare R2 靜態 CDN 直接讀取（秒開）
    try {
      const r2Articles = await fetchTravelGuideFromR2(placeId);
      if (Array.isArray(r2Articles) && r2Articles.length > 0) {
        rawArticles = r2Articles;
      }
    } catch (err) {
      console.warn('R2 導覽手冊讀取失敗，改以備援來源嘗試:', err.message);
    }

    // 2. 若 R2 尚未上傳該站點，自動退回原本 GAS（Google Drive）讀取
    if (!rawArticles && typeof GAS_URL !== 'undefined' && GAS_URL) {
      setLoading(true);
      try {
        const res = await callGasGet({ action: 'getTravelGuide', placeId });
        if (Array.isArray(res?.articles)) {
          rawArticles = res.articles;
        } else if (typeof res?.rawText === 'string') {
          rawArticles = parseTravelGuideTxt(res.rawText, placeId);
        } else if (typeof res === 'string') {
          rawArticles = parseTravelGuideTxt(res, placeId);
        }
      } catch (err) {
        console.warn('雲端導覽手冊尚未設定或讀取失敗，使用預設顯示:', err.message);
      } finally {
        setLoading(false);
      }
    }

    if (Array.isArray(rawArticles) && rawArticles.length > 0) {
      travelGuideMemoryCache[placeId] = rawArticles;
    } else {
      rawArticles = [];
    }
  } else {
    openModal('modal-travel-guide');
  }

  // 避免快速切換站點時舊請求覆蓋新畫面
  if (reqSeq !== travelGuideRequestSeq) return;

  const maxUnlockedByPass = (typeof getUnlockedArticleCountForPlace === 'function')
    ? getUnlockedArticleCountForPlace(placeId)
    : 1;

  // 依需求：若雲端 .txt 裡目前只寫到第 1 篇，就顯示第 1 篇；後續補上第 2 篇時就會自動開放
  const effectiveUnlockedCount = Math.min(maxUnlockedByPass, Math.max(1, rawArticles.length));

  if (rawArticles.length === 0) {
    guideState.articles = [{
      articleId: `${placeId}_01`,
      order: 1,
      unlocked: true,
      titleJa: guideState.cityName,
      titleZh: guideState.cityName,
      sentences: [{
        no: 1,
        ja: 'この場所の案内テキストはまだ準備中です。',
        zh: '此地點的導覽文字尚未加入雲端 .txt，補上文章後將自動顯示。'
      }]
    }];
  } else {
    guideState.articles = rawArticles.map((art, idx) => ({
      ...art,
      unlocked: idx < effectiveUnlockedCount
    }));
  }

  renderTravelGuideModal();
}

function returnToAlbumFromGuide() {
  closeModal('modal-travel-guide');
  renderMilestonesAlbum();
  openModal('modal-album');
}

function toggleGuideToc() {
  guideState.tocOpen = !guideState.tocOpen;
  renderTravelGuideModal();
}

function handleGuideSingleLangToggle() {
  guideState.langMode = (guideState.langMode === 'zh') ? 'ja' : 'zh';
  renderTravelGuideModal();
}

function setGuideLangMode(mode) {
  guideState.langMode = mode;
  renderTravelGuideModal();
}

function selectGuideArticle(idx) {
  const art = guideState.articles[idx];
  if (!art || !art.unlocked) return;
  guideState.currentIndex = idx;
  guideState.tocOpen = false;
  renderTravelGuideModal();
}

function getGuideArticleTitleText(art, mode) {
  if (mode === 'ja') return art.titleJa || art.titleZh;
  if (mode === 'bilingual') return `${art.titleJa || ''}（${art.titleZh || ''}）`;
  return art.titleZh || art.titleJa;
}

function renderTravelGuideModal() {
  document.getElementById('guide-city-title').textContent = guideState.cityName;

  const btnSingle = document.getElementById('btn-guide-lang-single');
  const btnBi     = document.getElementById('btn-guide-lang-bilingual');
  btnSingle.textContent = (guideState.langMode === 'ja') ? '日文' : '中文';

  if (guideState.langMode === 'zh' || guideState.langMode === 'ja') {
    btnSingle.style.backgroundColor = 'var(--misorairo)';
    btnSingle.style.color = '#ffffff';
    btnBi.style.backgroundColor = '#ffffff';
    btnBi.style.color = 'var(--ink-deep)';
  } else {
    btnSingle.style.backgroundColor = '#ffffff';
    btnSingle.style.color = 'var(--ink-deep)';
    btnBi.style.backgroundColor = 'var(--misorairo)';
    btnBi.style.color = '#ffffff';
  }

  const tocListEl = document.getElementById('guide-toc-list');
  const tocChevEl = document.getElementById('guide-toc-chevron');
  tocChevEl.textContent = guideState.tocOpen ? '▴' : '▾';
  tocListEl.classList.toggle('hidden', !guideState.tocOpen);

  tocListEl.innerHTML = guideState.articles.map((art, idx) => {
    const num = idx + 1;
    if (!art.unlocked) {
      return `
        <div class="px-3 py-2 rounded-xl text-xs font-medium text-slate-400 flex items-center gap-2 select-none">
          <span class="w-4 text-center shrink-0">🔒</span>
          <span>${num}</span>
          <span class="truncate">尚未解鎖</span>
        </div>
      `;
    }
    const isActive = idx === guideState.currentIndex;
    const label = escapeHtml(getGuideArticleTitleText(art, guideState.langMode));
    return `
      <button type="button" onclick="selectGuideArticle(${idx})"
        style="background-color: ${isActive ? 'var(--misorairo)' : '#ffffff'}; color: ${isActive ? '#ffffff' : 'var(--ink-deep)'};"
        class="w-full text-left px-3 py-2 rounded-xl text-xs sm:text-sm font-bold transition flex items-center gap-2.5 hover:opacity-95 shadow-2xs">
        <span style="color: ${isActive ? '#ffffff' : 'var(--misorairo)'};" class="font-black shrink-0">${num}</span>
        <span class="truncate">${label}</span>
      </button>
    `;
  }).join('');

  const article = guideState.articles[guideState.currentIndex] || guideState.articles[0];
  const titleEl = document.getElementById('guide-article-title');
  if (guideState.langMode === 'zh') {
    titleEl.textContent = article.titleZh || article.titleJa;
  } else if (guideState.langMode === 'ja') {
    titleEl.textContent = article.titleJa || article.titleZh;
  } else {
    titleEl.innerHTML = `<span class="japanese-text">${escapeHtml(article.titleJa || '')}</span><span class="block text-sm font-medium text-slate-500 mt-0.5">${escapeHtml(article.titleZh || '')}</span>`;
  }

  const container = document.getElementById('guide-sentences-container');
  container.innerHTML = (article.sentences || []).map(s => {
    if (guideState.langMode === 'zh') {
      return `
        <div style="background-color: var(--bg-tint); border-color: var(--usumizuiro);" class="p-4 rounded-2xl border leading-relaxed text-base">
          <span style="color: var(--misorairo);" class="text-xs font-bold mr-2">${s.no}.</span>${escapeHtml(s.zh)}
        </div>
      `;
    }
    if (guideState.langMode === 'ja') {
      return `
        <div style="background-color: var(--bg-tint); border-color: var(--usumizuiro);" class="p-4 rounded-2xl border japanese-text leading-relaxed text-base">
          <span style="color: var(--misorairo);" class="text-xs font-bold mr-2">${s.no}.</span>${escapeHtml(s.ja)}
        </div>
      `;
    }
    return `
      <div style="background-color: var(--bg-tint); border-color: var(--usumizuiro);" class="p-4 rounded-2xl border space-y-1.5 leading-relaxed">
        <div class="japanese-text text-base font-medium" style="color: var(--ink-deep);">
          <span style="color: var(--misorairo);" class="text-xs font-bold mr-2">${s.no}.</span>${escapeHtml(s.ja)}
        </div>
        <div class="text-sm text-slate-600 pl-5">
          ${escapeHtml(s.zh)}
        </div>
      </div>
    `;
  }).join('');
}
