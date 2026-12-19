async function prepareTopicFilter(topicId) {
  const topic = appState.configs.find(c => String(c.Topic_ID) === String(topicId));
  if (!topic) return;

  setLoading(true);
  try {
    if (isTextTopicConfig(topic)) {
      const meta = getTextTopicMeta(topic);
      const res = await callGasGet({
        action: 'getTextCards',
        folderId: meta.folderId || '',
        categoriesJson: JSON.stringify(meta.categories || []),
        articleIdsJson: JSON.stringify(meta.articleIds || [])
      });

      currentStudy.topic = topic;
      currentStudy.headers = ['日文', '中文', '分類'];
      currentStudy.allValidCards = (res.cards || []).map(c => ({
        ...c,
        _sourceType: 'text',
        _colC: c._category || ''
      }));

      document.getElementById('filter-topic-title').textContent = topic.Topic_Name;

      const customColSelect = document.getElementById('filter-custom-col');
      customColSelect.innerHTML = `<option value="">不限欄位</option><option value="__COL_C__">分類</option>`;
      document.getElementById('filter-custom-values-wrapper').classList.add('hidden');

      const warnBox = document.getElementById('format-warning-box');
      if (res.errors && res.errors.length > 0) {
        warnBox.classList.remove('hidden');
        warnBox.innerHTML = `⚠️ 以下文章解析驗證錯誤已中止載入：<br>` +
          res.errors.map(e => `• [${escapeHtml(e.fileKey || '')}] <strong>${escapeHtml(e.articleId || '')}</strong>（${escapeHtml(e.sentenceNo || '-')}）：${escapeHtml(e.reason || '')}`).join('<br>');
      } else {
        warnBox.classList.add('hidden');
      }

      resetFilterViewState();
      return;
    }

    const res = await callGasGet({ action: 'getCards', sheetName: topic.Sheet_Name });
    const validCards = [];
    const invalidRows = [];
    const clozeRegex = /^(.*?)\[(.+?)\](.*)$/;

    res.cards.forEach(card => {
      const rawQ = String(card[topic.Question_Col] || '').trim();
      const match = rawQ.match(clozeRegex);
      if (!match) {
        invalidRows.push(`第 ${card._rowIndex} 列`);
      } else {
        validCards.push({
          ...card,
          _prefix: match[1],
          _answer: match[2],
          _suffix: match[3]
        });
      }
    });

    currentStudy.topic = topic;
    currentStudy.headers = res.headers.filter((h, idx) => idx > 0 && h);

    // 取得工作表 C 欄（標題列索引 2：0=A欄、1=B欄、2=C欄），並依實際標題或 C 欄鍵名精準擷取每張卡片的 C 欄資料
    const colCHeader = res.headers && res.headers[2] !== undefined ? String(res.headers[2]).trim() : '';
    const enrichedValidCards = validCards.map(card => {
      let rawC = '';
      if (colCHeader && card[colCHeader] !== undefined) {
        rawC = card[colCHeader];
      } else if (card['C'] !== undefined) {
        rawC = card['C'];
      } else if (card['c'] !== undefined) {
        rawC = card['c'];
      } else {
        const keys = Object.keys(card).filter(k => !k.startsWith('_'));
        if (keys.length >= 3) rawC = card[keys[2]];
        else if (keys.length >= 2) rawC = card[keys[1]];
      }
      return { ...card, _colC: rawC };
    });
    currentStudy.allValidCards = enrichedValidCards;

    document.getElementById('filter-topic-title').textContent = topic.Topic_Name;

    // 僅提供「不限欄位」與工作表 C 欄（若無標題則顯示「預設分類」）
    const customColSelect = document.getElementById('filter-custom-col');
    if (colCHeader) {
      customColSelect.innerHTML = `<option value="">不限欄位</option><option value="__COL_C__">${escapeHtml(colCHeader)}</option>`;
    } else {
      customColSelect.innerHTML = `<option value="">不限欄位</option><option value="__COL_C__">預設分類</option>`;
    }
    document.getElementById('filter-custom-values-wrapper').classList.add('hidden');

    const warnBox = document.getElementById('format-warning-box');
    if (invalidRows.length > 0) {
      warnBox.classList.remove('hidden');
      warnBox.innerHTML = `⚠️ 格式異常自動跳過（出題欄缺少 <code>[ ]</code> 標記）：<strong>${invalidRows.join('、')}</strong>`;
    } else {
      warnBox.classList.add('hidden');
    }

    resetFilterViewState();
  } catch (err) {
    alert('載入卡片資料失敗：' + err.message);
  } finally {
    setLoading(false);
  }
}

function getCardColumnValue(card, colName) {
  if (colName === '__COL_C__') {
    if (card._colC !== undefined && card._colC !== null && String(card._colC).trim() !== '') {
      return card._colC;
    }
    const keys = Object.keys(card).filter(k => !k.startsWith('_'));
    return keys.length >= 3 ? card[keys[2]] : (keys.length >= 2 ? card[keys[1]] : '');
  }
  if (card[colName] !== undefined && card[colName] !== null && String(card[colName]).trim() !== '') {
    return card[colName];
  }
  return card._colC !== undefined ? card._colC : '';
}

function extractUniqueCommaTokens(card, colName) {
  const rawVal = String(getCardColumnValue(card, colName) || '').trim();
  if (!rawVal) return ['__EMPTY__'];
  const parts = rawVal
    .split(/[,，]/)
    .map(s => s.trim())
    .filter(s => s.length > 0);
  return parts.length > 0 ? parts : ['__EMPTY__'];
}

function getSelectedFilterTagsByCol() {
  const byCol = new Map();
  document.querySelectorAll('.filter-val-cb:checked').forEach(cb => {
    const colIdx = Number(cb.dataset.colIdx) || 0;
    if (!byCol.has(colIdx)) byCol.set(colIdx, new Set());
    byCol.get(colIdx).add(String(cb.value));
  });
  return byCol;
}

function getSelectedFilterTags() {
  return Array.from(document.querySelectorAll('.filter-val-cb:checked')).map(cb => String(cb.value));
}

function cardMatchesColConstraints(tokens, selectedByCol, maxColExclusive) {
  for (const [colIdx, allowedSet] of selectedByCol.entries()) {
    if (maxColExclusive !== undefined && colIdx >= maxColExclusive) continue;
    if (!allowedSet || allowedSet.size === 0) continue;
    const tok = tokens[colIdx];
    if (tok === undefined || !allowedSet.has(tok)) return false;
  }
  return true;
}

function renderCascadingFilterColumns(colName, desiredSelectedByCol) {
  const wrapper = document.getElementById('filter-custom-values-wrapper');
  const listContainer = document.getElementById('filter-custom-values-list');

  if (!colName) {
    listContainer.innerHTML = '';
    wrapper.classList.add('hidden');
    return;
  }

  const prevScrollLeft = listContainer.scrollLeft || 0;

  // 預先計算每張卡片的逗號分段陣列，並找出最大欄位數
  const cardTokensList = currentStudy.allValidCards.map(card => ({
    card,
    tokens: extractUniqueCommaTokens(card, colName)
  }));
  const maxCols = cardTokensList.reduce((m, item) => Math.max(m, item.tokens.length), 0);

  // 由左至右逐欄計算可用選項，並自動清除不再符合左側條件的無效勾選
  const effectiveSelectedByCol = new Map();
  const columnData = [];

  for (let colIdx = 0; colIdx < maxCols; colIdx++) {
    const validSet = new Set();
    cardTokensList.forEach(({ tokens }) => {
      if (tokens.length <= colIdx) return;
      if (!cardMatchesColConstraints(tokens, effectiveSelectedByCol, colIdx)) return;
      validSet.add(tokens[colIdx]);
    });

    if (validSet.size === 0) break;

    const desiredSet = desiredSelectedByCol && desiredSelectedByCol.get(colIdx);
    const keptSet = new Set();
    if (desiredSet) {
      desiredSet.forEach(val => {
        if (validSet.has(val)) keptSet.add(val);
      });
    }
    if (keptSet.size > 0) {
      effectiveSelectedByCol.set(colIdx, keptSet);
    }

    columnData.push({
      colIdx,
      values: Array.from(validSet),
      checkedSet: keptSet
    });
  }

  listContainer.innerHTML = columnData.map(({ colIdx, values, checkedSet }) => {
    const itemsHtml = values.map(val => {
      const labelText = val === '__EMPTY__' ? '（空白）' : val;
      const isChecked = checkedSet.has(val) ? 'checked' : '';
      return `
        <label style="border-color: var(--usumizuiro);" class="flex items-center gap-2 cursor-pointer bg-white px-2.5 py-1.5 rounded-lg border hover:bg-[#f3f9fb] whitespace-nowrap">
          <input type="checkbox" value="${escapeHtml(val)}" data-col-idx="${colIdx}" ${isChecked} onchange="handleFilterValueCheckboxChange()" class="filter-val-cb rounded accent-[#6894c8] shrink-0">
          <span class="text-xs font-medium" title="${escapeHtml(labelText)}">${escapeHtml(labelText)}</span>
        </label>
      `;
    }).join('');
    return `<div class="flex flex-col gap-1.5 shrink-0 min-w-[110px]">${itemsHtml}</div>`;
  }).join('');

  wrapper.classList.remove('hidden');
  listContainer.scrollLeft = prevScrollLeft;
}

function handleFilterCustomColChange() {
  const colName = document.getElementById('filter-custom-col').value;
  renderCascadingFilterColumns(colName, new Map());
  updateUnitSummaryText();
  updateFilterMatchCount();
}

function handleFilterValueCheckboxChange() {
  const colName = document.getElementById('filter-custom-col').value;
  const currentSelected = getSelectedFilterTagsByCol();
  renderCascadingFilterColumns(colName, currentSelected);
  updateUnitSummaryText();
  updateFilterMatchCount();
}

function updateUnitSummaryText() {
  const summaryEl = document.getElementById('summary-filter-unit');
  if (!summaryEl) return;
  const selectEl = document.getElementById('filter-custom-col');
  const colName = selectEl.value;
  if (!colName) {
    summaryEl.textContent = '不限欄位';
    return;
  }
  const selectedOptText = selectEl.options[selectEl.selectedIndex]?.textContent || '預設分類';
  const checkedLabels = getSelectedFilterTags().map(val => (val === '__EMPTY__' ? '（空白）' : val));
  if (checkedLabels.length === 0) {
    summaryEl.textContent = `${selectedOptText}：全部（未限定標籤）`;
  } else {
    summaryEl.textContent = `${selectedOptText}：${checkedLabels.join(' + ')}`;
  }
}

function toggleAllFilterValues(checked) {
  const colName = document.getElementById('filter-custom-col').value;
  if (!checked) {
    renderCascadingFilterColumns(colName, new Map());
  } else {
    document.querySelectorAll('.filter-val-cb').forEach(cb => cb.checked = true);
    const currentSelected = getSelectedFilterTagsByCol();
    renderCascadingFilterColumns(colName, currentSelected);
  }
  updateUnitSummaryText();
  updateFilterMatchCount();
}

// 第一層篩選：依「考題單元／由左至右階層標籤」過濾卡片（同欄聯集、跨欄交集）
function getUnitFilteredCardList() {
  const customCol = document.getElementById('filter-custom-col').value;
  let list = [...currentStudy.allValidCards];

  if (customCol) {
    const selectedByCol = getSelectedFilterTagsByCol();
    if (selectedByCol.size > 0) {
      list = list.filter(card => {
        const tokens = extractUniqueCommaTokens(card, customCol);
        return cardMatchesColConstraints(tokens, selectedByCol);
      });
    }
  }

  return list;
}

// 第二層篩選：在「標籤篩選結果」上再依「學習狀態」嚴格篩選
function filterCardsByLearningStatus(unitMatchedList, statusMode, minWrong) {
  const list = Array.isArray(unitMatchedList) ? unitMatchedList : getUnitFilteredCardList();
  if (statusMode === 'untouched_first') {
    return list.filter(c => getCardStatusFlags(c._id).isUntouched);
  }
  if (statusMode === 'bulb_only_first') {
    return list.filter(c => getCardStatusFlags(c._id).isBulbOnly);
  }
  if (statusMode === 'self_practiced_first') {
    return list.filter(c => getCardStatusFlags(c._id).isSelfDone);
  }
  if (statusMode === 'wrong_first') {
    return list.filter(c => getCardStatusFlags(c._id).wrongCount >= minWrong);
  }
  return [...list];
}

// 取得最終符合「標籤交集 ＋ 學習狀態」的完整卡片清單
function getFilteredCardList() {
  const unitMatched = getUnitFilteredCardList();
  const checkedStatus = document.querySelector('input[name="learningStatus"]:checked');
  const statusMode = checkedStatus ? checkedStatus.value : 'default';
  const minWrongVal = parseInt(document.getElementById('wrong-threshold')?.value) || 1;
  return filterCardsByLearningStatus(unitMatched, statusMode, minWrongVal);
}

function getCardStatusFlags(cardId) {
  const p = appState.progress[cardId];
  const practiceCount = p ? (Number(p.practiceCount) || 0) : 0;
  const bulbCount     = p ? (Number(p.bulbCount) || 0) : 0;
  const wrongCount    = p ? (Number(p.wrongCount) || 0) : 0;
  return {
    practiceCount,
    bulbCount,
    wrongCount,
    isUntouched: practiceCount === 0 && bulbCount === 0,
    isBulbOnly:  practiceCount === 0 && bulbCount > 0,
    isSelfDone:  practiceCount > 0
  };
}

function sortCardsByLearningStatus(list, statusMode, orderMode, minWrong) {
  const maybeShuffle = arr => (orderMode === 'shuffle' ? shuffleArrayInPlace(arr) : arr);
  const filtered = filterCardsByLearningStatus(list, statusMode, minWrong);
  return maybeShuffle([...filtered]);
}

function resetFilterViewState() {
  const customColSelect = document.getElementById('filter-custom-col');
  if (customColSelect) customColSelect.value = '';
  const listContainer = document.getElementById('filter-custom-values-list');
  if (listContainer) listContainer.innerHTML = '';
  document.getElementById('filter-custom-values-wrapper')?.classList.add('hidden');
  document.getElementById('summary-filter-unit').textContent = '不限欄位';
  const defaultStatusRadio = document.querySelector('input[name="learningStatus"][value="untouched_first"]');
  if (defaultStatusRadio) defaultStatusRadio.checked = true;
  document.getElementById('summary-filter-status').textContent = '完全未接觸';
  const firstOrderRadio = document.querySelector('input[name="filterMode"][value="sheet_order"]');
  if (firstOrderRadio) firstOrderRadio.checked = true;
  document.getElementById('summary-filter-order').textContent = '原始';
  ['unit', 'status', 'order', 'mode'].forEach(k => {
    document.getElementById(`panel-filter-${k}`)?.classList.add('hidden');
    const chev = document.getElementById(`chevron-filter-${k}`);
    if (chev) chev.textContent = '▾';
  });
  updateFilterMatchCount();
  switchView('filter');
}

function updateStatusBreakdownCounts(unitMatchedList) {
  const list = Array.isArray(unitMatchedList) ? unitMatchedList : getUnitFilteredCardList();
  const minWrong = parseInt(document.getElementById('wrong-threshold')?.value) || 1;
  let untouchedCnt = 0, bulbOnlyCnt = 0, selfDoneCnt = 0, wrongCnt = 0;

  list.forEach(c => {
    const flags = getCardStatusFlags(c._id);
    if (flags.isUntouched) untouchedCnt++;
    if (flags.isBulbOnly)  bulbOnlyCnt++;
    if (flags.isSelfDone)  selfDoneCnt++;
    if (flags.wrongCount >= minWrong) wrongCnt++;
  });

  const uEl = document.getElementById('status-count-untouched');
  const bEl = document.getElementById('status-count-bulb');
  const sEl = document.getElementById('status-count-self');
  const wEl = document.getElementById('status-count-wrong');
  if (uEl) uEl.textContent = `(${untouchedCnt})`;
  if (bEl) bEl.textContent = `(${bulbOnlyCnt})`;
  if (sEl) sEl.textContent = `(${selfDoneCnt})`;
  if (wEl) wEl.textContent = `(${wrongCnt})`;
}

function updateFilterMatchCount() {
  const unitMatched = getUnitFilteredCardList();
  const tagCountEl = document.getElementById('tag-filter-match-count');
  if (tagCountEl) tagCountEl.textContent = unitMatched.length;
  updateStatusBreakdownCounts(unitMatched);

  const finalMatched = getFilteredCardList();
  const totalEl = document.getElementById('filter-total-count');
  if (totalEl) totalEl.textContent = finalMatched.length;

  const startBtn = document.getElementById('btn-start-study');
  if (startBtn) {
    const isZero = finalMatched.length === 0;
    startBtn.disabled = isZero;
    startBtn.classList.toggle('opacity-50', isZero);
    startBtn.classList.toggle('cursor-not-allowed', isZero);
  }
}

function toggleFilterStepPanel(stepKey) {
  const panel = document.getElementById(`panel-filter-${stepKey}`);
  const chev = document.getElementById(`chevron-filter-${stepKey}`);
  if (!panel) return;
  const isHidden = panel.classList.contains('hidden');
  panel.classList.toggle('hidden', !isHidden);
  if (chev) chev.textContent = isHidden ? '▴' : '▾';
}

function handleLearningStatusChange() {
  const checkedStatus = document.querySelector('input[name="learningStatus"]:checked');
  const status = checkedStatus ? checkedStatus.value : 'default';
  const summaryStatusEl = document.getElementById('summary-filter-status');
  if (summaryStatusEl) {
    if (status === 'untouched_first') {
      summaryStatusEl.textContent = '完全未接觸';
    } else if (status === 'bulb_only_first') {
      summaryStatusEl.textContent = '僅提示作答';
    } else if (status === 'self_practiced_first') {
      summaryStatusEl.textContent = '已自主作答';
    } else if (status === 'wrong_first') {
      const minWrong = parseInt(document.getElementById('wrong-threshold').value) || 1;
      summaryStatusEl.textContent = `答錯 ${minWrong} 次優先`;
    } else {
      summaryStatusEl.textContent = '原始';
    }
  }
  updateFilterMatchCount();
}

function handleOrderModeChange() {
  const checkedRadio = document.querySelector('input[name="filterMode"]:checked');
  const mode = checkedRadio ? checkedRadio.value : 'sheet_order';
  const summaryOrderEl = document.getElementById('summary-filter-order');
  if (summaryOrderEl) {
    summaryOrderEl.textContent = mode === 'shuffle' ? '隨機' : '原始';
  }
}

function shuffleArrayInPlace(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function openCurrentTopicLastFilterModal() {
  if (!currentStudy.topic || !currentStudy.topic.Topic_ID) return;
  openLastFilterModal(currentStudy.topic.Topic_ID);
}

function openLastFilterModal(topicId) {
  const cfg = appState.configs.find(c => String(c.Topic_ID) === String(topicId));
  if (!cfg) return;

  document.getElementById('last-filter-modal-title').textContent = cfg.Topic_Name || '';
  const bodyEl = document.getElementById('last-filter-modal-body');
  const filterMap = (appState.travel && appState.travel.topicFilters && typeof appState.travel.topicFilters === 'object')
    ? appState.travel.topicFilters
    : {};
  const record = filterMap[cfg.Topic_ID];

  if (!record) {
    bodyEl.innerHTML = `
      <div style="background-color: var(--bg-tint); border-color: var(--usumizuiro);" class="p-5 rounded-xl border text-center text-slate-500">
        此主題尚未有上次篩選紀錄
      </div>
    `;
  } else {
    const rows = [
      { label: '考題單元', value: record.unit || '不限欄位' },
      { label: '學習狀態', value: record.status || '完全未接觸' },
      { label: '出題順序', value: record.order || '原始' },
      { label: '作答方式', value: record.mode || '暖身練習' }
    ];
    bodyEl.innerHTML = rows.map(r => `
      <div style="background-color: var(--bg-tint); border-color: var(--usumizuiro);" class="px-3.5 py-2.5 rounded-xl border flex items-center justify-between gap-3">
        <span class="font-bold text-slate-600 shrink-0">${escapeHtml(r.label)}</span>
        <span style="color: var(--misorairo);" class="font-bold text-right truncate" title="${escapeHtml(r.value)}">${escapeHtml(r.value)}</span>
      </div>
    `).join('');
  }

  openModal('modal-last-filter');
}

async function quickResumeTopic(topicId) {
  const topic = appState.configs.find(c => String(c.Topic_ID) === String(topicId));
  if (!topic) return;

  setLoading(true);
  try {
    if (isTextTopicConfig(topic)) {
      const meta = getTextTopicMeta(topic);
      const res = await callGasGet({
        action: 'getTextCards',
        folderId: meta.folderId || '',
        categoriesJson: JSON.stringify(meta.categories || []),
        articleIdsJson: JSON.stringify(meta.articleIds || [])
      });
      const validCards = res.cards || [];
      if (validCards.length === 0) {
        alert('此文本主題目前沒有可練習的卡片！');
        return;
      }
      currentStudy.topic = topic;
      currentStudy.headers = ['日文', '中文', '分類'];
      currentStudy.allValidCards = validCards;
      currentStudy.queue = validCards;

      let startIndex = 0;
      const savedMap = appState.travel.topicProgress || {};
      const savedCardId = savedMap[topic.Topic_ID] || (appState.travel.lastTopicId === topic.Topic_ID ? appState.travel.lastCardId : null);
      if (savedCardId) {
        const foundIdx = validCards.findIndex(c => c._id === savedCardId);
        if (foundIdx !== -1) startIndex = foundIdx;
      }

      currentStudy.currentIndex = startIndex;
      currentStudy.retryCount = 0;
      currentStudy.hasFirstFailed = false;
      currentStudy.statusMode = 'default';
      currentStudy.roundAttemptedCount = 0;
      switchView('study');
      renderCurrentFlashcard();
      return;
    }

    const res = await callGasGet({ action: 'getCards', sheetName: topic.Sheet_Name });
    const validCards = [];
    const clozeRegex = /^(.*?)\[(.+?)\](.*)$/;

    res.cards.forEach(card => {
      const rawQ = String(card[topic.Question_Col] || '').trim();
      const match = rawQ.match(clozeRegex);
      if (match) {
        validCards.push({
          ...card,
          _prefix: match[1],
          _answer: match[2],
          _suffix: match[3]
        });
      }
    });

    if (validCards.length === 0) {
      alert('此主題目前沒有可練習的卡片！');
      return;
    }

    currentStudy.topic = topic;
    currentStudy.headers = res.headers.filter((h, idx) => idx > 0 && h);
    currentStudy.allValidCards = validCards;
    currentStudy.queue = validCards;

    let startIndex = 0;
    const savedMap = appState.travel.topicProgress || {};
    const savedCardId = savedMap[topic.Topic_ID] || (appState.travel.lastTopicId === topic.Topic_ID ? appState.travel.lastCardId : null);
    if (savedCardId) {
      const foundIdx = validCards.findIndex(c => c._id === savedCardId);
      if (foundIdx !== -1) startIndex = foundIdx;
    }

    currentStudy.currentIndex = startIndex;
    currentStudy.retryCount = 0;
    currentStudy.hasFirstFailed = false;
    currentStudy.statusMode = 'default';
    currentStudy.roundAttemptedCount = 0;
    switchView('study');
    renderCurrentFlashcard();
  } catch (err) {
    alert('接續上次進度失敗：' + err.message);
  } finally {
    setLoading(false);
  }
}

function toggleCardFields(side, event) {
  if (event) event.stopPropagation();
  if (side === 'front') {
    document.getElementById('card-hints-area')?.classList.toggle('hidden');
  } else {
    document.getElementById('card-answers-area')?.classList.toggle('hidden');
  }
}

function setupKnowledgePointsUI(side, card) {
  const btn = document.getElementById(`btn-toggle-kp-${side}`);
  const panel = document.getElementById(`card-kp-${side}-area`);
  if (!btn || !panel) return;

  panel.classList.add('hidden');
  panel.innerHTML = '';

  const kps = (card && card._sourceType === 'text' && Array.isArray(card._knowledgePoints))
    ? card._knowledgePoints
    : [];

  if (kps.length === 0) {
    btn.classList.add('hidden');
    return;
  }

  btn.classList.remove('hidden');
  renderKnowledgePointsPanel(side, kps, -1);
}

function toggleKnowledgePanel(side, event) {
  if (event) event.stopPropagation();
  const panel = document.getElementById(`card-kp-${side}-area`);
  if (!panel) return;
  panel.classList.toggle('hidden');
}

function selectKnowledgePointItem(side, idx, event) {
  if (event) event.stopPropagation();
  const card = currentStudy.queue[currentStudy.currentIndex];
  const kps = (card && card._sourceType === 'text' && Array.isArray(card._knowledgePoints))
    ? card._knowledgePoints
    : [];
  const currentSelected = Number(document.getElementById(`card-kp-${side}-area`)?.dataset.selectedIdx ?? -1);
  const nextIdx = (currentSelected === idx) ? -1 : idx;
  renderKnowledgePointsPanel(side, kps, nextIdx);
}

function renderKnowledgePointsPanel(side, kps, selectedIdx) {
  const panel = document.getElementById(`card-kp-${side}-area`);
  if (!panel) return;
  panel.dataset.selectedIdx = String(selectedIdx);

  const accentVar = side === 'front' ? 'var(--front-accent)' : 'var(--back-accent)';
  const paleVar = side === 'front' ? 'var(--front-pale)' : 'var(--back-pale)';

  const selectorButtonsHtml = kps.map((kp, i) => {
    const isSelected = i === selectedIdx;
    return `
      <button type="button" onclick="selectKnowledgePointItem('${side}', ${i}, event)" ondblclick="event.stopPropagation()"
        style="border-color: ${isSelected ? accentVar : paleVar}; background-color: ${isSelected ? accentVar : '#ffffff'}; color: ${isSelected ? '#ffffff' : 'inherit'};"
        class="w-full text-left px-3 py-2 rounded-xl border text-xs sm:text-sm font-bold transition flex items-center justify-between gap-2">
        <span class="truncate">${escapeHtml(kp.title)}</span>
        <span class="shrink-0 text-xs">${isSelected ? '▴' : '▾'}</span>
      </button>
    `;
  }).join('');

  let detailHtml = '';
  if (selectedIdx >= 0 && kps[selectedIdx]) {
    const chosen = kps[selectedIdx];
    const contentFormatted = escapeHtml(chosen.content || '（無詳細說明內容）').replace(/\n/g, '<br>');
    detailHtml = `
      <div style="border-color: ${paleVar}; background-color: #ffffff;" class="mt-2 p-3.5 rounded-xl border space-y-1.5 leading-relaxed">
        <div class="font-bold text-xs sm:text-sm" style="color: ${accentVar};">${escapeHtml(chosen.title)}</div>
        <div class="text-xs sm:text-sm whitespace-pre-line">${contentFormatted}</div>
      </div>
    `;
  }

  panel.innerHTML = `
    <div class="space-y-1.5">${selectorButtonsHtml}</div>
    ${detailHtml}
  `;
}

function startStudySession() {
  const checkedOrder = document.querySelector('input[name="filterMode"]:checked');
  const orderMode = checkedOrder ? checkedOrder.value : 'sheet_order';
  const checkedStatus = document.querySelector('input[name="learningStatus"]:checked');
  const statusMode = checkedStatus ? checkedStatus.value : 'default';

  const minWrongVal = parseInt(document.getElementById('wrong-threshold')?.value) || 1;
  let list = sortCardsByLearningStatus(getUnitFilteredCardList(), statusMode, orderMode, minWrongVal);

  if (list.length === 0) {
    alert('目前符合篩選條件的卡片為 0 張，無法進入練習！請調整標籤或學習狀態條件。');
    return;
  }

  if (currentStudy.topic && currentStudy.topic.Topic_ID) {
    if (!appState.travel.topicFilters || typeof appState.travel.topicFilters !== 'object') {
      appState.travel.topicFilters = {};
    }
    const unitText = document.getElementById('summary-filter-unit')?.textContent || '不限欄位';
    const statusText = document.getElementById('summary-filter-status')?.textContent || '完全未接觸';
    const orderText = document.getElementById('summary-filter-order')?.textContent || '原始';
    const modeText = document.getElementById('summary-filter-mode')?.textContent || '暖身練習';
    appState.travel.topicFilters[currentStudy.topic.Topic_ID] = {
      unit: unitText,
      status: statusText,
      order: orderText,
      mode: modeText
    };
    callGasPost({ action: 'saveTravel', travel: appState.travel }).catch(err => console.error('背景同步篩選紀錄失敗:', err));
  }

  list.forEach(c => {
    c._usedBulbInRound = false;
    c._hasRecordedBulbInRound = false;
    c._attemptedInRound = false;
    c._bulbStage = 0;
    c._hasAwardedBulbStage1 = false;
    c._hasAwardedBulbStage2 = false;
    c._maskEntries = null;
    c._maskRevealOrder = null;
    c._assistMaskStage = 0;
    c._blindBulbStage = 0;
  });
  currentStudy.queue = list;
  currentStudy.currentIndex = 0;
  currentStudy.retryCount = 0;
  currentStudy.hasFirstFailed = false;
  currentStudy.statusMode = statusMode;
  currentStudy.wrongThreshold = minWrongVal;
  currentStudy.roundAttemptedCount = 0;
  switchView('study');
  renderCurrentFlashcard();
}

function updateCardStatsDisplay(stat, isInitial) {
  const badge = document.getElementById('card-stats-badge');
  const practiceNum = isInitial ? (stat.practiceCount + 1) : stat.practiceCount;
  const bulbNum = Number(stat.bulbCount) || 0;
  badge.innerHTML = `
    <span class="flex items-center gap-0.5 sm:gap-1" title="練習次數"><svg viewBox="0 0 24 24" class="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" style="color: var(--misorairo);" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg> <span>${practiceNum}</span></span>
    <span class="flex items-center gap-0.5" style="color: var(--misorairo);" title="答對次數">✓ <span>${stat.correctCount}</span></span>
    <span class="flex items-center gap-0.5 text-slate-500" title="答錯次數">✕ <span>${stat.wrongCount}</span></span>
    <span class="flex items-center gap-0.5 text-slate-400" title="燈泡次數"><svg viewBox="0 0 24 24" class="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18h6"/><path d="M10 22h4"/><path d="M12 2a7 7 0 0 0-4 12.7c.6.5 1 1.3 1 2.1v.2h6v-.2c0-.8.4-1.6 1-2.1A7 7 0 0 0 12 2z"/></svg> <span>${bulbNum}</span></span>
  `;
}

function updateStudyInfoBarKm() {
  const modeBadge = document.getElementById('study-mode-badge');
  const kmEl = document.getElementById('study-current-km');
  if (currentStudy.assistMode === 'warmup') {
    modeBadge.innerHTML = `<svg viewBox="0 0 24 24" class="w-4 h-4 shrink-0 inline-block" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="13.5" cy="4.5" r="1.5"/><path d="M18 11l-3.5-2-2.5 3.5L9 10l-3 3"/><path d="M12 12.5L9.5 17 6 20.5"/><path d="M12 12.5l3 3.5 1.5 4.5"/></svg>`;
  } else if (currentStudy.assistMode === 'assist') {
    modeBadge.innerHTML = `<svg viewBox="0 0 24 24" class="w-4 h-4 shrink-0 inline-block" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="5.5" cy="17.5" r="3.5"/><circle cx="18.5" cy="17.5" r="3.5"/><path d="M15 6h-5l-2 5.5 4.5 2 2.5-4.5"/><path d="M12 13.5V17.5"/><circle cx="16" cy="5.5" r="1"/></svg>`;
  } else {
    modeBadge.innerHTML = `<svg viewBox="0 0 24 24" class="w-4 h-4 shrink-0 inline-block" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M5 11l1.5-4.5A2 2 0 0 1 8.4 5h7.2a2 2 0 0 1 1.9 1.5L19 11"/><rect x="3" y="11" width="18" height="7" rx="2"/><circle cx="7.5" cy="15" r="1.2"/><circle cx="16.5" cy="15" r="1.2"/><line x1="5" y1="18" x2="5" y2="20"/><line x1="19" y1="18" x2="19" y2="20"/></svg>`;
  }
  kmEl.textContent = `${appState.travel.currentKm} km`;
}

function buildTextArticleTitleHeaderHtml(card, side) {
  const accentVar = side === 'front' ? 'var(--front-accent)' : 'var(--back-accent)';
  const paleVar = side === 'front' ? 'var(--front-pale)' : 'var(--back-pale)';
  const inkVar = side === 'front' ? 'var(--front-ink)' : 'var(--back-ink)';
  const titleJa = String(card._titleJa || card._articleTitle || '').trim();
  const titleZh = String(card._titleZh || '').trim();
  if (!titleJa && !titleZh) return '';
  return `
    <div class="pb-2 mb-2 border-b space-y-0.5" style="border-color: ${paleVar}; color: ${inkVar};">
      ${titleJa ? `<div class="japanese-text font-bold text-xs sm:text-sm" style="color: ${accentVar};">${escapeHtml(titleJa)}</div>` : ''}
      ${titleZh && titleZh !== titleJa ? `<div class="text-xs font-medium opacity-85">${escapeHtml(titleZh)}</div>` : ''}
    </div>
  `;
}

let blindRevealTimer = null;

function clearBlindRevealTimer() {
  if (blindRevealTimer) {
    clearTimeout(blindRevealTimer);
    blindRevealTimer = null;
  }
}

function getNonClozeCharEntries(card) {
  const entries = [];
  const prefix = String(card._prefix || '');
  const suffix = String(card._suffix || '');
  for (let i = 0; i < prefix.length; i++) {
    entries.push({ part: 'prefix', idx: i, ch: prefix[i] });
  }
  for (let i = 0; i < suffix.length; i++) {
    entries.push({ part: 'suffix', idx: i, ch: suffix[i] });
  }
  return entries;
}

function ensureCardMaskOrder(card) {
  if (!card._maskEntries || !Array.isArray(card._maskEntries)) {
    const entries = getNonClozeCharEntries(card);
    const shuffled = entries.map((_, i) => i);
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    card._maskEntries = entries;
    card._maskRevealOrder = shuffled;
  }
}

function buildMaskedSegmentHtml(text, part, revealedSet) {
  let html = '';
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === '\n') {
      html += '<br>';
      continue;
    }
    const key = `${part}:${i}`;
    if (revealedSet && revealedSet.has(key)) {
      html += `<span>${escapeHtml(ch)}</span>`;
    } else {
      html += `<span class="inline-block border-b-2 border-dashed mx-[1px] align-baseline select-none text-transparent" style="border-color: var(--front-accent); min-width: 0.9em; line-height: 1.1;">＿</span>`;
    }
  }
  return html;
}

function getRevealedSetForRatio(card, ratio) {
  ensureCardMaskOrder(card);
  const total = card._maskEntries.length;
  const count = ratio >= 1 ? total : Math.ceil(total * ratio);
  const revealed = new Set();
  for (let i = 0; i < count && i < card._maskRevealOrder.length; i++) {
    const entry = card._maskEntries[card._maskRevealOrder[i]];
    revealed.add(`${entry.part}:${entry.idx}`);
  }
  return revealed;
}

function updateNonTextClozeMaskDisplay(card, revealedSet) {
  const prefixEl = document.getElementById('cloze-prefix-span');
  const suffixEl = document.getElementById('cloze-suffix-span');
  if (prefixEl) prefixEl.innerHTML = buildMaskedSegmentHtml(String(card._prefix || ''), 'prefix', revealedSet);
  if (suffixEl) suffixEl.innerHTML = buildMaskedSegmentHtml(String(card._suffix || ''), 'suffix', revealedSet);
}

function renderCurrentFlashcard() {
  clearBlindRevealTimer();
  const card = currentStudy.queue[currentStudy.currentIndex];
  const topic = currentStudy.topic;
  currentStudy.isAnswered = false;

  updateRoundAttemptedDisplay();
  const stat = appState.progress[card._id] || { practiceCount: 0, correctCount: 0, wrongCount: 0, bulbCount: 0 };
  updateCardStatsDisplay(stat, !card._usedBulbInRound);
  updateStudyInfoBarKm();

  document.getElementById('retry-mode-badge').classList.toggle('hidden', currentStudy.retryCount === 0);

  document.getElementById('card-front').classList.remove('hidden');
  document.getElementById('card-back').classList.add('hidden');
  syncFlashcardContainerBorder();

  const isTextCard = card._sourceType === 'text';
  const showAssistGhost = currentStudy.assistMode === 'assist' && Number(card._bulbStage) === 1;
  const placeholderText = showAssistGhost ? card._answer : '請輸入...';
  const inputBgColor = showAssistGhost ? '#f1f5f9' : 'var(--front-light)';

  const frontScrollWrap = document.getElementById('front-prompt-scroll-wrapper');
  const frontActiveStage = document.getElementById('front-active-stage');
  const pastFrontListEl = document.getElementById('text-study-past-front-list');
  const textTitleBox = document.getElementById('text-study-title-box');
  const textPromptBox = document.getElementById('text-study-prompt-box');
  if (isTextCard) {
    const prevAnsweredSameArticle = currentStudy.queue
      .slice(0, currentStudy.currentIndex)
      .filter(prevCard => prevCard._sourceType === 'text' && prevCard._articleId === card._articleId);

    const titleJa = String(card._titleJa || card._articleTitle || '').trim();
    const titleZh = String(card._titleZh || '').trim();
    const hasTitle = Boolean(titleJa || titleZh);

    if (textTitleBox) {
      if (prevAnsweredSameArticle.length === 0 && hasTitle) {
        textTitleBox.classList.remove('hidden');
        textTitleBox.innerHTML = `
          <div class="space-y-0.5">
            ${titleJa ? `<div class="japanese-text text-sm sm:text-base font-bold tracking-wide" style="color: var(--front-accent);">${escapeHtml(titleJa)}</div>` : ''}
            ${titleZh && titleZh !== titleJa ? `<div class="text-sm sm:text-base font-medium opacity-85" style="color: var(--front-ink);">${escapeHtml(titleZh)}</div>` : ''}
          </div>
          <div class="w-24 mx-auto mt-3 border-t" style="border-color: var(--front-pale);"></div>
        `;
      } else {
        textTitleBox.classList.add('hidden');
        textTitleBox.innerHTML = '';
      }
    }

    if (prevAnsweredSameArticle.length > 0) {
      if (frontScrollWrap) {
        frontScrollWrap.className = 'no-scrollbar-scroll flex-1 overflow-y-auto px-1';
        frontScrollWrap.style.maxHeight = '320px';
      }
      if (frontActiveStage) {
        frontActiveStage.style.minHeight = '320px';
      }
      if (pastFrontListEl) {
        pastFrontListEl.classList.remove('hidden');
        const pastTitleHtml = hasTitle ? `
          <div class="past-sentence-muted pb-3 border-b border-dashed text-center space-y-0.5 select-text" style="border-color: var(--front-pale); color: var(--front-ink);">
            ${titleJa ? `<div class="japanese-text text-sm sm:text-base font-bold tracking-wide" style="color: var(--front-accent);">${escapeHtml(titleJa)}</div>` : ''}
            ${titleZh && titleZh !== titleJa ? `<div class="text-sm sm:text-base font-medium whitespace-pre-line">${escapeHtml(titleZh)}</div>` : ''}
          </div>
        ` : '';
        pastFrontListEl.innerHTML = pastTitleHtml + prevAnsweredSameArticle.map(p => `
          <div class="past-sentence-muted pb-3.5 border-b border-dashed text-center space-y-1 select-text" style="border-color: var(--front-pale); color: var(--front-ink);">
            <div class="japanese-text text-sm sm:text-base font-medium leading-relaxed whitespace-pre-line">${escapeHtml(p._jpFull || '')}</div>
            ${p._zh ? `<div class="text-sm sm:text-base font-normal leading-relaxed whitespace-pre-line">${escapeHtml(p._zh)}</div>` : ''}
          </div>
        `).join('');
      }
    } else {
      if (frontScrollWrap) {
        frontScrollWrap.className = 'no-scrollbar-scroll flex-1 flex flex-col justify-center';
        frontScrollWrap.style.maxHeight = '';
      }
      if (frontActiveStage) {
        frontActiveStage.style.minHeight = '';
      }
      if (pastFrontListEl) {
        pastFrontListEl.classList.add('hidden');
        pastFrontListEl.innerHTML = '';
      }
    }
    textPromptBox.classList.remove('hidden');
    document.getElementById('text-study-zh-prompt').textContent = card._zh || '';
  } else {
    if (frontScrollWrap) {
      frontScrollWrap.className = 'no-scrollbar-scroll flex-1 flex flex-col justify-center';
      frontScrollWrap.style.maxHeight = '';
    }
    if (frontActiveStage) {
      frontActiveStage.style.minHeight = '';
    }
    if (pastFrontListEl) {
      pastFrontListEl.classList.add('hidden');
      pastFrontListEl.innerHTML = '';
    }
    if (textTitleBox) {
      textTitleBox.classList.add('hidden');
      textTitleBox.innerHTML = '';
    }
    textPromptBox.classList.add('hidden');

    const sentHintBox = document.getElementById('sentence-prompt-hint-box');
    const sentHintText = document.getElementById('sentence-prompt-hint-text');
    const qHintCol = typeof getTopicQuestionHintCol === 'function' ? getTopicQuestionHintCol(topic) : (topic && topic.Question_Hint_Col ? String(topic.Question_Hint_Col).trim() : '');
    const qHintVal = qHintCol && card[qHintCol] !== undefined ? String(card[qHintCol] || '').trim() : '';
    if (sentHintBox && sentHintText) {
      if (qHintVal) {
        sentHintBox.classList.remove('hidden');
        sentHintText.textContent = qHintVal;
      } else {
        sentHintBox.classList.add('hidden');
        sentHintText.textContent = '';
      }
    }
  }

  if (isTextCard) {
    const sentHintBox = document.getElementById('sentence-prompt-hint-box');
    const sentHintText = document.getElementById('sentence-prompt-hint-text');
    if (sentHintBox) sentHintBox.classList.add('hidden');
    if (sentHintText) sentHintText.textContent = '';
  }

  const qArea = document.getElementById('card-question-area');
  const prefixHtml = escapeHtml(card._prefix).replace(/\n/g, '<br>');
  const suffixHtml = escapeHtml(card._suffix).replace(/\n/g, '<br>');

  if (isTextCard) {
    const lineCount = Math.max(2, Math.min(6, (card._answer.match(/\n/g) || []).length + Math.ceil(card._answer.length / 22)));
    qArea.innerHTML = `
      ${prefixHtml ? `<span class="whitespace-pre-line w-full text-center">${prefixHtml}</span>` : ''}
      <textarea id="cloze-input" rows="${lineCount}" autocomplete="off"
        style="width: 100%; background-color: ${inputBgColor}; color: var(--ink-deep); overflow-y: hidden;"
        onclick="event.stopPropagation()"
        ondblclick="event.stopPropagation()"
        oninput="autoResizeClozeTextarea(this)"
        onkeydown="if(event.key==='Enter' && (event.ctrlKey || event.metaKey)){ event.preventDefault(); event.stopPropagation(); submitClozeAnswer(event); }"
        class="w-full px-3.5 py-2.5 text-center focus:outline-none rounded-xl japanese-text text-xl font-semibold resize-none leading-relaxed tracking-wide"></textarea>
      ${suffixHtml ? `<span class="whitespace-pre-line w-full text-center">${suffixHtml}</span>` : ''}
    `;
  } else {
    const inputWidth = Math.max(card._answer.length * 1.4, 5);
    const modeNow = currentStudy.assistMode;
    let renderedPrefixHtml = prefixHtml;
    let renderedSuffixHtml = suffixHtml;
    if (modeNow === 'assist' || modeNow === 'blind') {
      ensureCardMaskOrder(card);
      const initialRevealed = new Set();
      renderedPrefixHtml = buildMaskedSegmentHtml(String(card._prefix || ''), 'prefix', initialRevealed);
      renderedSuffixHtml = buildMaskedSegmentHtml(String(card._suffix || ''), 'suffix', initialRevealed);
    }
    qArea.innerHTML = `
      <span id="cloze-prefix-span" class="whitespace-pre-line">${renderedPrefixHtml}</span>
      <input type="text" id="cloze-input" autocomplete="off"
        style="width: ${inputWidth}em; max-width: 100%; background-color: ${inputBgColor}; color: var(--ink-deep);"
        onclick="event.stopPropagation()"
        ondblclick="event.stopPropagation()"
        onkeydown="if(event.key==='Enter'){ event.stopPropagation(); submitClozeAnswer(event); }"
        class="px-3 py-1.5 text-center focus:outline-none rounded-xl japanese-text text-xl font-semibold leading-relaxed tracking-wide">
      <span id="cloze-suffix-span" class="whitespace-pre-line">${renderedSuffixHtml}</span>
    `;
  }

  setupKnowledgePointsUI('front', card);
  const hintsArea = document.getElementById('card-hints-area');
  const hintBtn = document.getElementById('btn-toggle-hints');
  hintsArea.classList.add('hidden');

  if (isTextCard) {
    if (hintBtn) hintBtn.classList.add('hidden');
    hintsArea.innerHTML = '';
  } else {
    const hintCols = Array.isArray(topic.Hint_Cols_JSON) ? topic.Hint_Cols_JSON : [];
    const rowIdHtml = `<div><span class="font-bold text-slate-600">Row ID: </span><span>${escapeHtml(card._rowIndex || '—')}</span></div>`;
    if (hintBtn) hintBtn.classList.remove('hidden');
    hintsArea.innerHTML = rowIdHtml + hintCols.map(col =>
      `<div><span class="font-bold text-slate-600">${escapeHtml(col)}：</span><span class="whitespace-pre-line">${escapeHtml(card[col] || '—')}</span></div>`
    ).join('');
  }

  setTimeout(() => {
    const inputEl = document.getElementById('cloze-input');
    if (inputEl) {
      if (inputEl.tagName === 'TEXTAREA') autoResizeClozeTextarea(inputEl);
      inputEl.focus({ preventScroll: true });
    }
    const frontWrap = document.getElementById('front-prompt-scroll-wrapper');
    const activeStage = document.getElementById('front-active-stage');
    if (frontWrap && isTextCard && frontWrap.style.maxHeight) {
      const stageH = Math.max(240, activeStage ? activeStage.offsetHeight : 240);
      frontWrap.style.maxHeight = stageH + 'px';
      if (activeStage) activeStage.style.minHeight = stageH + 'px';
      frontWrap.style.scrollBehavior = 'auto';
      frontWrap.scrollTop = frontWrap.scrollHeight;
      frontWrap.style.scrollBehavior = 'smooth';
    }
  }, 50);

  if (!appState.travel.topicProgress || typeof appState.travel.topicProgress !== 'object') {
    appState.travel.topicProgress = {};
  }
  appState.travel.topicProgress[topic.Topic_ID] = card._id;
  appState.travel.lastTopicId = topic.Topic_ID;
  appState.travel.lastCardId = card._id;
}

function computeCriterionCompletedCount() {
  const total = Array.isArray(currentStudy.queue) ? currentStudy.queue.length : 0;
  const idx = Math.max(0, Number(currentStudy.currentIndex) || 0);
  return Math.min(idx, total);
}

function updateRoundAttemptedDisplay() {
  const el = document.getElementById('study-progress-text');
  if (!el) return;
  const total = Array.isArray(currentStudy.queue) ? currentStudy.queue.length : 0;
  const done = computeCriterionCompletedCount();
  el.textContent = `${done} / ${total}`;
}

function markCardAttemptedInRound(card) {
  if (!card) return;
  if (!card._attemptedInRound) {
    card._attemptedInRound = true;
    currentStudy.roundAttemptedCount = (Number(currentStudy.roundAttemptedCount) || 0) + 1;
  }
  updateRoundAttemptedDisplay();
}

function addBulbMileageOnce(delta) {
  const prevKm = Number(appState.travel.currentKm) || 0;
  const newKm = Math.round(Math.max(0, prevKm + delta) * 100) / 100;
  appState.travel.currentKm = newKm;
  checkTravelMilestones(newKm);
  updateStudyInfoBarKm();
  updateHeaderLocation();
  callGasPost({ action: 'saveTravel', travel: appState.travel })
    .catch(err => console.error('背景同步里程失敗:', err));
}

function focusWithoutPageJump(el) {
  if (!el || typeof el.focus !== 'function') return;
  const winX = window.scrollX || 0;
  const winY = window.scrollY || 0;
  try {
    el.focus({ preventScroll: true });
  } catch (e) {
    el.focus();
  }
  requestAnimationFrame(() => {
    if ((window.scrollX || 0) !== winX || (window.scrollY || 0) !== winY) {
      window.scrollTo(winX, winY);
    }
  });
}

function revealAndFillFrontAnswer(event) {
  if (event) event.stopPropagation();
  const card = currentStudy.queue[currentStudy.currentIndex];
  const topic = currentStudy.topic;
  if (!card || !topic) return;

  const mode = currentStudy.assistMode;
  const inputEl = document.getElementById('cloze-input');

  // 只要按過燈泡，本局即不計入答對／答錯／練習紀錄
  card._usedBulbInRound = true;
  markCardAttemptedInRound(card);
  if (!appState.progress[card._id]) {
    appState.progress[card._id] = { practiceCount: 0, correctCount: 0, wrongCount: 0, bulbCount: 0 };
  }
  if (!card._hasRecordedBulbInRound) {
    card._hasRecordedBulbInRound = true;
    appState.progress[card._id].bulbCount = (Number(appState.progress[card._id].bulbCount) || 0) + 1;
    callGasPost({ action: 'recordBulb', cardId: card._id })
      .catch(err => console.error('背景同步燈泡紀錄失敗:', err));
  }
  updateCardStatsDisplay(appState.progress[card._id], false);
  updateRoundAttemptedDisplay();

  const lockTextFrontBottom = () => {
    if (card._sourceType === 'text') {
      const frontWrap = document.getElementById('front-prompt-scroll-wrapper');
      if (frontWrap && frontWrap.style.maxHeight) {
        frontWrap.style.scrollBehavior = 'auto';
        frontWrap.scrollTop = frontWrap.scrollHeight;
        frontWrap.style.scrollBehavior = 'smooth';
      }
    }
  };

  if (mode === 'assist') {
    if (card._sourceType !== 'text') {
      // 單詞／文法輔助推進：1下→隨機補齊50%、2下→補齊75%、3下→補齊100%並填入填空答案（計分維持不變）
      const mStage = Number(card._assistMaskStage) || 0;
      if (mStage === 0) {
        card._assistMaskStage = 1;
        card._bulbStage = 1;
        updateNonTextClozeMaskDisplay(card, getRevealedSetForRatio(card, 0.5));
        if (!card._hasAwardedBulbStage1) {
          card._hasAwardedBulbStage1 = true;
          addBulbMileageOnce(0.25);
        }
      } else if (mStage === 1) {
        card._assistMaskStage = 2;
        card._bulbStage = 1;
        updateNonTextClozeMaskDisplay(card, getRevealedSetForRatio(card, 0.75));
      } else {
        card._assistMaskStage = 3;
        card._bulbStage = 2;
        updateNonTextClozeMaskDisplay(card, getRevealedSetForRatio(card, 1.0));
        if (inputEl) {
          inputEl.value = card._answer;
        }
        if (!card._hasAwardedBulbStage2) {
          card._hasAwardedBulbStage2 = true;
          addBulbMileageOnce(0.1);
        }
      }
      return;
    }

    const currentStage = Number(card._bulbStage) || 0;
    if (currentStage === 0) {
      // 輔助推進第 1 次按燈泡：顯示灰底答案提示（仍停留在出題正面），直接 +0.25 km
      card._bulbStage = 1;
      if (inputEl) {
        inputEl.placeholder = card._answer;
        inputEl.style.backgroundColor = '#f1f5f9';
        if (inputEl.tagName === 'TEXTAREA') autoResizeClozeTextarea(inputEl);
        lockTextFrontBottom();
      }
      if (!card._hasAwardedBulbStage1) {
        card._hasAwardedBulbStage1 = true;
        addBulbMileageOnce(0.25);
      }
    } else {
      // 輔助推進第 2 次按燈泡：填入完整答案（仍停留在出題正面），直接 +0.1 km
      card._bulbStage = 2;
      if (inputEl) {
        inputEl.value = card._answer;
        if (inputEl.tagName === 'TEXTAREA') autoResizeClozeTextarea(inputEl);
        lockTextFrontBottom();
      }
      if (!card._hasAwardedBulbStage2) {
        card._hasAwardedBulbStage2 = true;
        addBulbMileageOnce(0.1);
      }
    }
    return;
  }

  if (mode === 'blind' && card._sourceType !== 'text') {
    // 單詞／文法盲測挑戰：第 1 次按提示→顯示填空欄以外句子 1 秒後消失；第 2 次按提示→只貼上填空欄答案（後續點擊維持已填入答案不變；計分維持不變）
    const bStage = Number(card._blindBulbStage) || 0;
    if (bStage === 0) {
      card._blindBulbStage = 1;
      clearBlindRevealTimer();
      updateNonTextClozeMaskDisplay(card, getRevealedSetForRatio(card, 1.0));
      blindRevealTimer = setTimeout(() => {
        if (!currentStudy.isAnswered && currentStudy.queue[currentStudy.currentIndex] === card) {
          updateNonTextClozeMaskDisplay(card, new Set());
        }
        blindRevealTimer = null;
      }, 1000);
    } else if (bStage === 1) {
      clearBlindRevealTimer();
      updateNonTextClozeMaskDisplay(card, new Set());
      card._blindBulbStage = 2;
      if (inputEl) {
        inputEl.value = card._answer;
      }
    } else {
      if (inputEl && !inputEl.value) {
        inputEl.value = card._answer;
      }
    }
    return;
  }

  // 暖身練習（warmup）與文本盲測挑戰（blind）：按第 1 次燈泡即填入完整答案（仍停留在出題正面），直接 +0.1 km
  card._bulbStage = 2;
  if (inputEl) {
    inputEl.value = card._answer;
    if (inputEl.tagName === 'TEXTAREA') autoResizeClozeTextarea(inputEl);
    lockTextFrontBottom();
  }
  if (!card._hasAwardedBulbStage2) {
    card._hasAwardedBulbStage2 = true;
    addBulbMileageOnce(0.1);
  }
}

function retryCurrentCard() {
  clearBlindRevealTimer();
  currentStudy.retryCount += 1;
  renderCurrentFlashcard();
}

function autoResizeClozeTextarea(el) {
  if (!el || el.tagName !== 'TEXTAREA') return;
  el.style.height = 'auto';
  el.style.height = Math.max(el.scrollHeight, 64) + 'px';
}

function handleCardBackgroundDblClick(event) {
  if (currentStudy.isAnswered) return;
  if (event.target.tagName === 'INPUT' || event.target.tagName === 'TEXTAREA' || event.target.tagName === 'BUTTON') return;
  evaluateAnswer('', true);
}

let playBtnLastClickTime = 0;

function handlePlaySubmitClick(event) {
  if (event) event.stopPropagation();
  if (currentStudy.isAnswered) return;
  const inputEl = document.getElementById('cloze-input');
  const userInput = inputEl ? inputEl.value : '';
  const hasAnswer = userInput.trim() !== '';

  if (hasAnswer) {
    playBtnLastClickTime = 0;
    evaluateAnswer(userInput, false);
    return;
  }

  // 填空欄為空白時：按一下保持安靜不跳轉，連續按兩下（450ms 內或透過 ondblclick）才送出翻卡
  const now = Date.now();
  if (now - playBtnLastClickTime <= 450) {
    playBtnLastClickTime = 0;
    evaluateAnswer('', true);
  } else {
    playBtnLastClickTime = now;
  }
}

function handlePlaySubmitDblClick(event) {
  if (event) event.stopPropagation();
  if (currentStudy.isAnswered) return;
  const inputEl = document.getElementById('cloze-input');
  const userInput = inputEl ? inputEl.value : '';
  playBtnLastClickTime = 0;
  if (userInput.trim() === '') {
    evaluateAnswer('', true);
  } else {
    evaluateAnswer(userInput, false);
  }
}

function submitClozeAnswer(event) {
  if (event) event.stopPropagation();
  if (currentStudy.isAnswered) return;
  const userInput = document.getElementById('cloze-input').value;
  evaluateAnswer(userInput, false);
}

function toggleResultDetail() {
  const banner = document.getElementById('result-banner');
  banner.classList.toggle('hidden');
}

function calculateScoreDelta(mode, isCorrect, retryCount, hasFirstFailed) {
  if (isCorrect) {
    if (retryCount === 0) {
      if (mode === 'warmup') return 0.2;
      if (mode === 'assist') return 0.5;
      return 1;
    } else if (retryCount === 1) {
      if (mode === 'warmup') return 0.2;
      if (mode === 'assist') return 0.25;
      return 0.5;
    } else {
      return 0;
    }
  } else {
    if (retryCount === 0 && !hasFirstFailed) {
      if (mode === 'warmup') return 0;
      if (mode === 'assist') return -0.25;
      return -0.5;
    }
    return 0;
  }
}

async function evaluateAnswer(userInput, isSkipped) {
  clearBlindRevealTimer();
  currentStudy.isAnswered = true;
  const card = currentStudy.queue[currentStudy.currentIndex];
  markCardAttemptedInRound(card);
  const topic = currentStudy.topic;
  const isCorrect = !isSkipped && userInput !== '' && userInput === card._answer;
  const mode = currentStudy.assistMode;
  const retryCount = currentStudy.retryCount;

  const usedBulb = Boolean(card._usedBulbInRound);
  const bulbStage = Number(card._bulbStage) || 0;
  const isAssistStage1Only = usedBulb && mode === 'assist' && bulbStage === 1;

  if (!appState.progress[card._id]) {
    appState.progress[card._id] = { practiceCount: 0, correctCount: 0, wrongCount: 0, bulbCount: 0 };
  }
  if (!usedBulb) {
    appState.progress[card._id].practiceCount += 1;
    if (isCorrect) appState.progress[card._id].correctCount += 1;
    else appState.progress[card._id].wrongCount += 1;
  }

  updateCardStatsDisplay(appState.progress[card._id], false);
  updateRoundAttemptedDisplay();

  let prevKm = Number(appState.travel.currentKm) || 0;
  let deltaKm = 0;
  if (!usedBulb) {
    deltaKm = calculateScoreDelta(mode, isCorrect, retryCount, currentStudy.hasFirstFailed);
  } else if (isAssistStage1Only) {
    if (isCorrect && !card._hasAwardedAssistStage1Correct) {
      card._hasAwardedAssistStage1Correct = true;
      deltaKm = 0.15;
    } else {
      deltaKm = 0;
    }
  } else {
    deltaKm = 0;
  }

  if (!usedBulb && !isCorrect && retryCount === 0) {
    currentStudy.hasFirstFailed = true;
  }

  let newKm = Math.round(Math.max(0, prevKm + deltaKm) * 100) / 100;
  let actualDelta = Math.round((newKm - prevKm) * 100) / 100;
  appState.travel.currentKm = newKm;
  checkTravelMilestones(newKm);

  updateStudyInfoBarKm();
  updateHeaderLocation();

  document.getElementById('card-front').classList.add('hidden');
  document.getElementById('card-back').classList.remove('hidden');
  syncFlashcardContainerBorder();

  const revSheetKey = card._sourceType === 'text' ? (card._fileKey || card._articleId) : topic.Sheet_Name;
  const revRowKey = card._sourceType === 'text' ? `${card._articleId}:${card._sentenceLabel}` : card._rowIndex;
  updateFlagButtonState(revSheetKey, revRowKey);

  const toggleBtn = document.getElementById('btn-result-toggle');
  const banner = document.getElementById('result-banner');
  const rTitle = document.getElementById('result-title');
  const rDetail = document.getElementById('result-detail');
  const rBadge = document.getElementById('result-km-badge');

  banner.classList.add('hidden');

  if (isAssistStage1Only) {
    if (isCorrect) {
      toggleBtn.style.backgroundColor = '#16a34a';
      toggleBtn.style.borderColor = '#15803d';
      toggleBtn.style.color = '#ffffff';
      toggleBtn.innerHTML = `<svg viewBox="0 0 24 24" class="w-6 h-6" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>`;

      banner.style.backgroundColor = 'var(--back-light)';
      banner.style.borderColor = 'var(--back-pale)';
      banner.style.color = 'var(--ink-deep)';
      rTitle.textContent = '灰底提示下回答正確（不計入答對／答錯紀錄）';
      rDetail.textContent = actualDelta > 0
        ? `已再前進 +${actualDelta} km（累積 ${newKm} km）`
        : `本局已領取過提示答對加分（累積 ${newKm} km）`;
      rBadge.textContent = actualDelta > 0 ? `+${actualDelta} km` : '0 km';
      rBadge.style.backgroundColor = 'var(--back-accent)';
      rBadge.style.color = '#ffffff';
    } else {
      toggleBtn.style.backgroundColor = '#dc2626';
      toggleBtn.style.borderColor = '#b91c1c';
      toggleBtn.style.color = '#ffffff';
      toggleBtn.innerHTML = `<svg viewBox="0 0 24 24" class="w-6 h-6" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>`;

      banner.style.backgroundColor = '#ffe4e6';
      banner.style.borderColor = '#fecdd3';
      banner.style.color = '#881337';
      rTitle.textContent = isSkipped ? '直接查看答案（不扣分・不計入紀錄）' : '灰底提示下回答不正確（不扣分・不計入紀錄）';
      rDetail.innerHTML = `你的輸入：<span class="underline font-bold">${escapeHtml(userInput || '（空白）')}</span> ｜ 正確答案：<span style="color: var(--back-accent);" class="font-bold">${escapeHtml(card._answer)}</span>`;
      rBadge.textContent = '0 km';
      rBadge.style.backgroundColor = '#94a3b8';
      rBadge.style.color = '#ffffff';
    }
  } else if (usedBulb) {
    toggleBtn.style.backgroundColor = '#64748b';
    toggleBtn.style.borderColor = '#475569';
    toggleBtn.style.color = '#ffffff';
    toggleBtn.innerHTML = `<svg viewBox="0 0 24 24" class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18h6"/><path d="M10 22h4"/><path d="M12 2a7 7 0 0 0-4 12.7c.6.5 1 1.3 1 2.1v.2h6v-.2c0-.8.4-1.6 1-2.1A7 7 0 0 0 12 2z"/></svg>`;

    banner.style.backgroundColor = 'var(--back-light)';
    banner.style.borderColor = 'var(--back-pale)';
    banner.style.color = 'var(--ink-deep)';
    rTitle.textContent = mode === 'assist'
      ? '已使用兩次燈泡填入答案（不計入答對／答錯紀錄）'
      : '已使用自動填入答案（本局僅計 +0.1 km）';
    rDetail.textContent = `不再計入一般答對分數與答對／答錯紀錄（累積 ${newKm} km）`;
    rBadge.textContent = '+0.1 km';
    rBadge.style.backgroundColor = 'var(--back-accent)';
    rBadge.style.color = '#ffffff';
  } else if (isCorrect) {
    toggleBtn.style.backgroundColor = '#16a34a';
    toggleBtn.style.borderColor = '#15803d';
    toggleBtn.style.color = '#ffffff';
    toggleBtn.innerHTML = `<svg viewBox="0 0 24 24" class="w-6 h-6" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>`;

    banner.style.backgroundColor = 'var(--back-light)';
    banner.style.borderColor = 'var(--back-pale)';
    banner.style.color = 'var(--ink-deep)';
    rTitle.textContent = retryCount > 0 ? '重新作答正確！' : '回答完全正確！';
    if (actualDelta > 0) {
      rDetail.textContent = `已前進 ${actualDelta} km（累積 ${newKm} km）`;
      rBadge.textContent = `+${actualDelta} km`;
    } else {
      rDetail.textContent = `本次不額外加分（累積 ${newKm} km）`;
      rBadge.textContent = '0 km';
    }
    rBadge.style.backgroundColor = 'var(--back-accent)';
    rBadge.style.color = '#ffffff';
  } else {
    toggleBtn.style.backgroundColor = '#dc2626';
    toggleBtn.style.borderColor = '#b91c1c';
    toggleBtn.style.color = '#ffffff';
    toggleBtn.innerHTML = `<svg viewBox="0 0 24 24" class="w-6 h-6" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>`;

    banner.style.backgroundColor = '#ffe4e6';
    banner.style.borderColor = '#fecdd3';
    banner.style.color = '#881337';
    if (retryCount > 0) {
      rTitle.textContent = isSkipped ? '重答放棄（重答不扣分）' : '重答不正確（重答不扣分）';
    } else {
      rTitle.textContent = isSkipped ? '直接查看答案' : '回答不正確';
    }
    rDetail.innerHTML = `你的輸入：<span class="underline font-bold">${escapeHtml(userInput || '（空白）')}</span> ｜ 正確答案：<span style="color: var(--back-accent);" class="font-bold">${escapeHtml(card._answer)}</span>`;
    rBadge.textContent = actualDelta < 0 ? `${actualDelta} km` : '0 km';
    rBadge.style.backgroundColor = actualDelta < 0 ? '#dc2626' : '#94a3b8';
    rBadge.style.color = '#ffffff';
  }

  const backPrefixHtml = escapeHtml(card._prefix).replace(/\n/g, '<br>');
  const backAnsHtml = escapeHtml(card._answer).replace(/\n/g, '<br>');
  const backSuffixHtml = escapeHtml(card._suffix).replace(/\n/g, '<br>');
  const fullJpHtml = `${backPrefixHtml}<span style="color: var(--back-accent);" class="font-bold mx-0.5">${backAnsHtml}</span>${backSuffixHtml}`;

  setupKnowledgePointsUI('back', card);
  const ansArea = document.getElementById('card-answers-area');
  const ansBtn = document.getElementById('btn-toggle-answers');
  ansArea.classList.add('hidden');

  const backScrollWrap = document.getElementById('back-context-scroll-wrapper');
  const backActiveStage = document.getElementById('back-active-stage');
  const pastBackListEl = document.getElementById('text-study-past-back-list');

  if (card._sourceType === 'text') {
    const backZhHtml = escapeHtml(card._zh || '').replace(/\n/g, '<br>');
    document.getElementById('back-full-sentence').innerHTML = `
      <div class="text-xl font-semibold leading-relaxed tracking-wide" style="color: var(--back-ink);">
        ${backZhHtml}
      </div>
      <div class="w-24 mx-auto my-3.5 border-t" style="border-color: var(--back-pale);"></div>
      <div style="color: var(--back-ink);" class="japanese-text text-xl font-semibold leading-relaxed tracking-wide">${fullJpHtml}</div>
    `;

    if (ansBtn) ansBtn.classList.add('hidden');
    ansArea.innerHTML = '';

    const prevAnsweredSameArticle = currentStudy.queue
      .slice(0, currentStudy.currentIndex)
      .filter(prevCard => prevCard._sourceType === 'text' && prevCard._articleId === card._articleId);

    if (prevAnsweredSameArticle.length > 0) {
      const bTitleJa = String(card._titleJa || card._articleTitle || '').trim();
      const bTitleZh = String(card._titleZh || '').trim();
      const bHasTitle = Boolean(bTitleJa || bTitleZh);
      if (backScrollWrap) {
        backScrollWrap.className = 'no-scrollbar-scroll flex-1 overflow-y-auto px-1';
        backScrollWrap.style.maxHeight = '320px';
      }
      if (backActiveStage) {
        backActiveStage.style.minHeight = '320px';
      }
      if (pastBackListEl) {
        pastBackListEl.classList.remove('hidden');
        const backPastTitleHtml = bHasTitle ? `
          <div class="past-sentence-muted pb-3 border-b border-dashed text-center space-y-0.5 select-text" style="border-color: var(--back-pale); color: var(--back-ink);">
            ${bTitleJa ? `<div class="japanese-text text-sm sm:text-base font-bold tracking-wide" style="color: var(--back-accent);">${escapeHtml(bTitleJa)}</div>` : ''}
            ${bTitleZh && bTitleZh !== bTitleJa ? `<div class="text-sm sm:text-base font-medium whitespace-pre-line">${escapeHtml(bTitleZh)}</div>` : ''}
          </div>
        ` : '';
        pastBackListEl.innerHTML = backPastTitleHtml + prevAnsweredSameArticle.map(p => `
          <div class="past-sentence-muted pb-3.5 border-b border-dashed text-center space-y-1 select-text" style="border-color: var(--back-pale); color: var(--back-ink);">
            <div class="japanese-text text-sm sm:text-base font-medium leading-relaxed whitespace-pre-line">${escapeHtml(p._jpFull || '')}</div>
            ${p._zh ? `<div class="text-sm sm:text-base font-normal leading-relaxed whitespace-pre-line">${escapeHtml(p._zh)}</div>` : ''}
          </div>
        `).join('');
      }
      setTimeout(() => {
        if (backScrollWrap) {
          const bStageH = Math.max(240, backActiveStage ? backActiveStage.offsetHeight : 240);
          backScrollWrap.style.maxHeight = bStageH + 'px';
          if (backActiveStage) backActiveStage.style.minHeight = bStageH + 'px';
          backScrollWrap.style.scrollBehavior = 'auto';
          backScrollWrap.scrollTop = backScrollWrap.scrollHeight;
          backScrollWrap.style.scrollBehavior = 'smooth';
        }
      }, 30);
    } else {
      if (backScrollWrap) {
        backScrollWrap.className = 'no-scrollbar-scroll flex-1 flex flex-col justify-center';
        backScrollWrap.style.maxHeight = '';
      }
      if (backActiveStage) {
        backActiveStage.style.minHeight = '';
      }
      if (pastBackListEl) {
        pastBackListEl.classList.add('hidden');
        pastBackListEl.innerHTML = '';
      }
    }
  } else {
    if (backScrollWrap) {
      backScrollWrap.className = 'no-scrollbar-scroll flex-1 flex flex-col justify-center';
      backScrollWrap.style.maxHeight = '';
    }
    if (backActiveStage) {
      backActiveStage.style.minHeight = '';
    }
    if (pastBackListEl) {
      pastBackListEl.classList.add('hidden');
      pastBackListEl.innerHTML = '';
    }
    const qHintColBack = typeof getTopicQuestionHintCol === 'function' ? getTopicQuestionHintCol(topic) : (topic && topic.Question_Hint_Col ? String(topic.Question_Hint_Col).trim() : '');
    const qHintValBack = qHintColBack && card[qHintColBack] !== undefined ? String(card[qHintColBack] || '').trim() : '';
    if (qHintValBack) {
      const qHintHtml = escapeHtml(qHintValBack).replace(/\n/g, '<br>');
      document.getElementById('back-full-sentence').innerHTML = `
        <div class="text-xl font-semibold leading-relaxed tracking-wide" style="color: var(--back-ink);">
          ${qHintHtml}
        </div>
        <div class="w-24 mx-auto my-3.5 border-t" style="border-color: var(--back-pale);"></div>
        <div style="color: var(--back-ink);" class="japanese-text text-xl font-semibold leading-relaxed tracking-wide">${fullJpHtml}</div>
      `;
    } else {
      document.getElementById('back-full-sentence').innerHTML = `<div style="color: var(--back-ink);">${fullJpHtml}</div>`;
    }
    const ansCols = Array.isArray(topic.Answer_Cols_JSON) ? topic.Answer_Cols_JSON : [];
    const backRowIdHtml = `<div style="color: var(--back-ink);"><span class="font-bold opacity-75">Row ID: </span><span>${escapeHtml(card._rowIndex || '—')}</span></div>`;
    if (ansBtn) ansBtn.classList.remove('hidden');
    ansArea.innerHTML = backRowIdHtml + ansCols.map(col =>
      `<div style="color: var(--back-ink);"><span class="font-bold opacity-75">${escapeHtml(col)}：</span><span class="whitespace-pre-line">${escapeHtml(card[col] || '—')}</span></div>`
    ).join('');
  }

  const syncTasks = [callGasPost({ action: 'saveTravel', travel: appState.travel })];
  if (!usedBulb) {
    syncTasks.push(callGasPost({ action: 'updateProgress', record: { cardId: card._id, isCorrect } }));
  }
  Promise.all(syncTasks).catch(err => console.error('背景同步失敗:', err));
}

// 旗幟按鈕底色與「答案揭曉」橫幅背景色一致（已標記時僅顯示淡外框高亮）
function updateFlagButtonState(sheetName, rowIndex) {
  const btn = document.getElementById('btn-flag-revision');
  const alreadyFlagged = appState.revisions.some(
    r => String(r.Sheet_Name) === String(sheetName) && String(r.Row_Index) === String(rowIndex)
  );
  if (alreadyFlagged) {
    btn.style.backgroundColor = 'var(--back-pale)';
    btn.style.borderColor = 'var(--back-mid)';
    btn.className = 'w-9 h-9 rounded-xl border transition flex items-center justify-center text-base shrink-0 ring-1 ring-black/10';
    btn.title = '已標註需要修訂';
  } else {
    btn.style.backgroundColor = 'var(--back-light)';
    btn.style.borderColor = 'var(--back-pale)';
    btn.className = 'w-9 h-9 rounded-xl border transition flex items-center justify-center text-base shrink-0 hover:opacity-90';
    btn.title = '標註此卡片需要修訂';
  }
}

async function flagCurrentCardForRevision() {
  const card = currentStudy.queue[currentStudy.currentIndex];
  const topic = currentStudy.topic;
  if (!card || !topic) return;

  const secondHeader = currentStudy.headers[0];
  const colBData = card._colB !== undefined ? card._colB : (secondHeader ? card[secondHeader] : '');
  const revSheetKey = card._sourceType === 'text' ? (card._fileKey || card._articleId) : topic.Sheet_Name;
  const revRowKey = card._sourceType === 'text' ? `${card._articleId}:${card._sentenceLabel}` : card._rowIndex;

  const btn = document.getElementById('btn-flag-revision');
  btn.disabled = true;

  try {
    appState.revisions = await callGasPost({
      action: 'addRevision',
      revision: {
        cardId: card._id,
        sheetName: revSheetKey,
        rowIndex: revRowKey,
        colBData: colBData
      }
    });
    updateRevisionBadge();
    updateFlagButtonState(revSheetKey, revRowKey);
  } catch (err) {
    alert('標記修訂失敗：' + err.message);
  } finally {
    btn.disabled = false;
  }
}

function nextCard() {
  clearBlindRevealTimer();
  currentStudy.retryCount = 0;
  currentStudy.hasFirstFailed = false;
  if (currentStudy.currentIndex + 1 < currentStudy.queue.length) {
    currentStudy.currentIndex += 1;
    renderCurrentFlashcard();
  } else {
    currentStudy.currentIndex = currentStudy.queue.length;
    updateRoundAttemptedDisplay();
    alert('🎉 恭喜完成本輪所有卡片練習！');
    switchView('home');
  }
}

