const JAPANESE_RAINBOW_PALETTES = [
  {
    hueId: 'red', hueName: '紅', dot: '#e83929',
    themes: [
      { id: 'red_sakura', name: '桜色・退紅', light: '#fef4f6', pale: '#fdede4', mid: '#f4b3c2', accent: '#d96b86', ink: '#4a1d28' },
      { id: 'red_sango',  name: '珊瑚・紅梅', light: '#fdf2f2', pale: '#f5b1aa', mid: '#e8837b', accent: '#c94a42', ink: '#471816' },
      { id: 'red_akane',  name: '茜色・甚三紅', light: '#fcf1f1', pale: '#ee827c', mid: '#d95b56', accent: '#b7282e', ink: '#421214' }
    ]
  },
  {
    hueId: 'orange', hueName: '橙', dot: '#ee7800',
    themes: [
      { id: 'org_anzu',   name: '杏色・肌色', light: '#fef6ee', pale: '#f7b977', mid: '#eba052', accent: '#d67824', ink: '#4a280a' },
      { id: 'org_mikan',  name: '蜜柑・柑子', light: '#fef5eb', pale: '#f6ad49', mid: '#eb9128', accent: '#c96a0e', ink: '#472405' },
      { id: 'org_kaki',   name: '柿色・洗朱', light: '#fdf2ec', pale: '#f08300', mid: '#d96b14', accent: '#b84c0a', ink: '#421b04' }
    ]
  },
  {
    hueId: 'yellow', hueName: '黃', dot: '#f8b500',
    themes: [
      { id: 'yel_tamago', name: '卵色・鳥の子', light: '#fefbec', pale: '#fcd575', mid: '#f0be48', accent: '#c99316', ink: '#453105' },
      { id: 'yel_yamabuki', name: '山吹・菜の花', light: '#fef9e7', pale: '#f8b500', mid: '#e09f00', accent: '#b57c00', ink: '#422d00' },
      { id: 'yel_ukon',   name: '鬱金・刈安', light: '#fcf9eb', pale: '#fabf14', mid: '#d9a114', accent: '#a8790a', ink: '#3d2b03' }
    ]
  },
  {
    hueId: 'green', hueName: '綠', dot: '#3eb370',
    themes: [
      { id: 'grn_wakaba', name: '若葉・若竹', light: '#f2faf5', pale: '#b9d08b', mid: '#88b872', accent: '#4d8c46', ink: '#1b3818' },
      { id: 'grn_moegi',  name: '萌黄・浅緑', light: '#f1f9f4', pale: '#a8c97f', mid: '#68be8d', accent: '#2e8b57', ink: '#143824' },
      { id: 'grn_tokiwa', name: '常盤・青竹', light: '#eff8f5', pale: '#7ebeab', mid: '#47885e', accent: '#007b43', ink: '#0d3320' }
    ]
  },
  {
    hueId: 'blue', hueName: '藍', dot: '#6894c8',
    themes: [
      { id: 'blu_mizu',   name: '薄水・御空', light: '#e4f3f7', pale: '#bce2e8', mid: '#94cad6', accent: '#6894c8', ink: '#2b4159' },
      { id: 'blu_sora',   name: '空色・勿忘草', light: '#edf6fc', pale: '#a0d8ef', mid: '#89c3eb', accent: '#4c8dcb', ink: '#1e354d' },
      { id: 'blu_asagi',  name: '浅葱・新橋', light: '#ebf7f9', pale: '#83ccd2', mid: '#48929b', accent: '#007bbb', ink: '#123647' }
    ]
  },
  {
    hueId: 'indigo', hueName: '靛', dot: '#1e50a2',
    themes: [
      { id: 'ind_ruri',   name: '瑠璃・群青', light: '#eff3fa', pale: '#8491c3', mid: '#5a70b5', accent: '#1e50a2', ink: '#162647' },
      { id: 'ind_hanada', name: '縹色・紺青', light: '#eef2f8', pale: '#7a99cf', mid: '#4d73b8', accent: '#274a78', ink: '#132238' },
      { id: 'ind_kachi',  name: '勝色・鉄紺', light: '#edf1f7', pale: '#6c84b5', mid: '#465d8f', accent: '#192f60', ink: '#0f1b38' }
    ]
  },
  {
    hueId: 'purple', hueName: '紫', dot: '#884898',
    themes: [
      { id: 'pur_fuji',   name: '藤色・薄紫', light: '#f6f2fa', pale: '#bbbcde', mid: '#9b95c9', accent: '#7065a8', ink: '#2c254a' },
      { id: 'pur_ayame',  name: '菖蒲・桔梗', light: '#f6f1f9', pale: '#cc7eb1', mid: '#a6689c', accent: '#7e3b7a', ink: '#3b1839' },
      { id: 'pur_edomura',name: '江戸紫・京紫', light: '#f5f0f8', pale: '#b481bb', mid: '#8e5499', accent: '#674196', ink: '#2e1a47' }
    ]
  }
];

let paletteTarget = 'front'; // 'front' (出題卡片) 或 'back' (答案卡片)
let activePaletteHue = 'blue';
let frontThemeId = localStorage.getItem('jp_flashcard_front_theme_id') || 'blu_mizu';
let backThemeId  = localStorage.getItem('jp_flashcard_back_theme_id')  || 'grn_wakaba';

function findThemeById(themeId) {
  for (const group of JAPANESE_RAINBOW_PALETTES) {
    const t = group.themes.find(item => item.id === themeId);
    if (t) return { theme: t, hueId: group.hueId };
  }
  return null;
}

function applyCardTheme(target, themeId) {
  let found = findThemeById(themeId);
  if (!found) {
    found = target === 'back'
      ? { theme: JAPANESE_RAINBOW_PALETTES[3].themes[0], hueId: 'green' }
      : { theme: JAPANESE_RAINBOW_PALETTES[4].themes[0], hueId: 'blue' };
  }
  const { theme, hueId } = found;
  const root = document.documentElement;

  if (target === 'back') {
    backThemeId = theme.id;
    localStorage.setItem('jp_flashcard_back_theme_id', backThemeId);
    root.style.setProperty('--back-light', theme.light);
    root.style.setProperty('--back-pale', theme.pale);
    root.style.setProperty('--back-mid', theme.mid);
    root.style.setProperty('--back-accent', theme.accent);
    root.style.setProperty('--back-ink', theme.ink);
  } else {
    frontThemeId = theme.id;
    localStorage.setItem('jp_flashcard_front_theme_id', frontThemeId);
    root.style.setProperty('--front-light', theme.light);
    root.style.setProperty('--front-pale', theme.pale);
    root.style.setProperty('--front-mid', theme.mid);
    root.style.setProperty('--front-accent', theme.accent);
    root.style.setProperty('--front-ink', theme.ink);
  }
  activePaletteHue = hueId;
  syncFlashcardContainerBorder();
}

function syncFlashcardContainerBorder() {
  const container = document.getElementById('flashcard-container');
  const backEl = document.getElementById('card-back');
  if (!container || !backEl) return;
  const isShowingBack = !backEl.classList.contains('hidden');
  container.style.borderColor = isShowingBack ? 'var(--back-mid)' : 'var(--front-mid)';
}

function switchPaletteTarget(target) {
  paletteTarget = target;
  const targetThemeId = target === 'back' ? backThemeId : frontThemeId;
  const found = findThemeById(targetThemeId);
  if (found) activePaletteHue = found.hueId;
  renderPaletteModal();
}

function openPaletteModal() {
  const backEl = document.getElementById('card-back');
  const isShowingBack = backEl && !backEl.classList.contains('hidden');
  switchPaletteTarget(isShowingBack ? 'back' : 'front');
  openModal('modal-palette');
}

function selectPaletteHue(hueId) {
  activePaletteHue = hueId;
  renderPaletteModal();
}

function renderPaletteModal() {
  const frontObj = findThemeById(frontThemeId)?.theme || JAPANESE_RAINBOW_PALETTES[4].themes[0];
  const backObj  = findThemeById(backThemeId)?.theme  || JAPANESE_RAINBOW_PALETTES[3].themes[0];

  document.getElementById('badge-front-color').style.backgroundColor = frontObj.accent;
  document.getElementById('badge-back-color').style.backgroundColor = backObj.accent;

  const tabFront = document.getElementById('tab-palette-front');
  const tabBack  = document.getElementById('tab-palette-back');
  if (paletteTarget === 'front') {
    tabFront.className = 'py-2.5 px-3 rounded-xl font-bold text-sm transition flex items-center justify-center gap-2 bg-white shadow-sm ring-2 ring-[#6894c8]';
    tabBack.className  = 'py-2.5 px-3 rounded-xl font-bold text-sm transition flex items-center justify-center gap-2 text-slate-500 hover:bg-white/60';
  } else {
    tabBack.className  = 'py-2.5 px-3 rounded-xl font-bold text-sm transition flex items-center justify-center gap-2 bg-white shadow-sm ring-2 ring-[#6894c8]';
    tabFront.className = 'py-2.5 px-3 rounded-xl font-bold text-sm transition flex items-center justify-center gap-2 text-slate-500 hover:bg-white/60';
  }

  const hueBar = document.getElementById('rainbow-hue-bar');
  hueBar.innerHTML = JAPANESE_RAINBOW_PALETTES.map(group => {
    const isSel = group.hueId === activePaletteHue;
    return `
      <button type="button" onclick="selectPaletteHue('${group.hueId}')"
        class="flex-1 py-2 rounded-xl flex flex-col items-center gap-1 transition ${isSel ? 'bg-white shadow-sm ring-2 ring-[#6894c8]' : 'hover:bg-white/60'}">
        <span class="w-6 h-6 rounded-full border border-black/10 shadow-inner" style="background-color: ${group.dot};"></span>
        <span class="text-xs font-bold">${group.hueName}</span>
      </button>
    `;
  }).join('');

  const activeIdForTarget = paletteTarget === 'back' ? backThemeId : frontThemeId;
  const group = JAPANESE_RAINBOW_PALETTES.find(g => g.hueId === activePaletteHue) || JAPANESE_RAINBOW_PALETTES[4];
  const optionsEl = document.getElementById('japanese-palette-options');
  optionsEl.innerHTML = group.themes.map(t => {
    const isCurrent = t.id === activeIdForTarget;
    return `
      <button type="button" onclick="applyCardTheme('${paletteTarget}', '${t.id}'); renderPaletteModal();"
        style="border-color: ${isCurrent ? t.accent : '#e2e8f0'}; background-color: ${t.light};"
        class="p-3.5 rounded-2xl border-2 text-left space-y-2.5 transition hover:scale-[1.02] shadow-sm">
        <div class="flex items-center gap-1.5">
          <span class="w-6 h-6 rounded-lg border border-black/10" style="background-color: ${t.pale};"></span>
          <span class="w-6 h-6 rounded-lg border border-black/10" style="background-color: ${t.mid};"></span>
          <span class="w-6 h-6 rounded-lg border border-black/10" style="background-color: ${t.accent};"></span>
        </div>
        <div class="flex items-center justify-between">
          <span class="font-bold text-xs" style="color: ${t.ink};">${t.name}</span>
          ${isCurrent ? `<span class="text-xs font-black" style="color: ${t.accent};">✓</span>` : ''}
        </div>
      </button>
    `;
  }).join('');
}

