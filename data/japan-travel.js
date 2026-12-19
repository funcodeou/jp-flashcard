// ==================== 姆明家族（Moomin）全角色向量頭像 ====================
const MOOMIN_CHARACTERS = [
  { id: 'moomin', name: '姆明 (Moomin)' },
  { id: 'snorkmaiden', name: '歌妮 (Snorkmaiden)' },
  { id: 'moominpappa', name: '姆明爸爸 (Moominpappa)' },
  { id: 'moominmamma', name: '姆明媽媽 (Moominmamma)' },
  { id: 'snufkin', name: '阿金 (Snufkin)' },
  { id: 'little_my', name: '小不點 (Little My)' },
  { id: 'sniff', name: '史力奇 (Sniff)' },
  { id: 'tooticky', name: '杜娣 (Too-ticky)' },
  { id: 'hattifattener', name: '溜溜 (Hattifatteners)' },
  { id: 'mymble', name: '美寶 (Mymble)' },
  { id: 'groke', name: '莫蘭 (The Groke)' },
  { id: 'stinky', name: '史丁奇 (Stinky)' }
];

function getMoominInnerShapes(charId) {
  const fullSvg = getMoominSVG(charId);
  return fullSvg.replace(/^<svg[^>]*>/i, '').replace(/<\/svg>\s*$/i, '');
}

function getMoominSVG(charId) {
  switch (charId) {
    case 'snorkmaiden': // 歌妮（金色瀏海）
      return `<svg viewBox="0 0 64 64" class="w-full h-full">
        <path d="M22,18 L20,9 L28,15 M42,18 L44,9 L36,15" fill="#ffffff" stroke="#334155" stroke-width="2.2" stroke-linejoin="round"/>
        <ellipse cx="32" cy="36" rx="18" ry="17" fill="#ffffff" stroke="#334155" stroke-width="2.2"/>
        <ellipse cx="32" cy="41" rx="15" ry="12" fill="#ffffff" stroke="#334155" stroke-width="2"/>
        <path d="M24,16 Q29,8 33,15 Q37,8 41,16 Q32,19 24,16 Z" fill="#facc15" stroke="#ca8a04" stroke-width="1.4"/>
        <circle cx="26" cy="27" r="2.2" fill="#1e293b"/><circle cx="38" cy="27" r="2.2" fill="#1e293b"/>
        <path d="M22,25 L24,26 M42,25 L40,26" stroke="#334155" stroke-width="1.5"/>
        <circle cx="28" cy="39" r="1" fill="#334155"/><circle cx="36" cy="39" r="1" fill="#334155"/>
      </svg>`;
    case 'moominpappa': // 姆明爸爸（黑色高禮帽）
      return `<svg viewBox="0 0 64 64" class="w-full h-full">
        <path d="M21,23 L19,14 L27,20 M43,23 L45,14 L37,20" fill="#ffffff" stroke="#334155" stroke-width="2.2" stroke-linejoin="round"/>
        <ellipse cx="32" cy="39" rx="17" ry="16" fill="#ffffff" stroke="#334155" stroke-width="2.2"/>
        <ellipse cx="32" cy="44" rx="14" ry="11" fill="#ffffff" stroke="#334155" stroke-width="2"/>
        <rect x="23" y="4" width="18" height="14" rx="1.5" fill="#1e293b"/>
        <ellipse cx="32" cy="18" rx="15" ry="3" fill="#1e293b"/>
        <rect x="23" y="14" width="18" height="2.5" fill="#6894c8"/>
        <circle cx="26" cy="31" r="2" fill="#1e293b"/><circle cx="38" cy="31" r="2" fill="#1e293b"/>
      </svg>`;
    case 'moominmamma': // 姆明媽媽（紅白條紋圍裙領＋手提包）
      return `<svg viewBox="0 0 64 64" class="w-full h-full">
        <path d="M22,18 L20,9 L28,15 M42,18 L44,9 L36,15" fill="#ffffff" stroke="#334155" stroke-width="2.2" stroke-linejoin="round"/>
        <ellipse cx="32" cy="35" rx="17" ry="16" fill="#ffffff" stroke="#334155" stroke-width="2.2"/>
        <ellipse cx="32" cy="40" rx="14" ry="11" fill="#ffffff" stroke="#334155" stroke-width="2"/>
        <circle cx="26" cy="27" r="2" fill="#1e293b"/><circle cx="38" cy="27" r="2" fill="#1e293b"/>
        <path d="M18,52 L46,52 L48,60 L16,60 Z" fill="#dc2626"/>
        <path d="M22,52 L22,60 M28,52 L28,60 M36,52 L36,60 M42,52 L42,60" stroke="#ffffff" stroke-width="2.5"/>
      </svg>`;
    case 'snufkin': // 阿金（綠色尖頂寬簷帽＋黃領巾）
      return `<svg viewBox="0 0 64 64" class="w-full h-full">
        <circle cx="32" cy="37" r="13" fill="#fde68a" stroke="#334155" stroke-width="2"/>
        <polygon points="32,4 16,28 48,28" fill="#4d7c0f" stroke="#365314" stroke-width="2" stroke-linejoin="round"/>
        <ellipse cx="32" cy="28" rx="24" ry="5" fill="#4d7c0f" stroke="#365314" stroke-width="2"/>
        <path d="M17,26 Q32,29 47,26" stroke="#b91c1c" stroke-width="2.5" fill="none"/>
        <circle cx="27" cy="36" r="1.8" fill="#1e293b"/><circle cx="37" cy="36" r="1.8" fill="#1e293b"/>
        <path d="M29,43 Q32,45 35,43" stroke="#334155" stroke-width="1.8" fill="none"/>
        <path d="M22,49 L42,49 L45,58 L19,58 Z" fill="#facc15" stroke="#ca8a04" stroke-width="1.5"/>
      </svg>`;
    case 'little_my': // 小不點（橘紅洋蔥頭＋紅洋裝）
      return `<svg viewBox="0 0 64 64" class="w-full h-full">
        <circle cx="32" cy="11" r="7" fill="#c2410c" stroke="#7c2d12" stroke-width="1.8"/>
        <path d="M26,16 L38,16" stroke="#facc15" stroke-width="2.5"/>
        <path d="M18,32 Q18,17 32,17 Q46,17 46,32 Z" fill="#c2410c" stroke="#7c2d12" stroke-width="1.8"/>
        <circle cx="32" cy="35" r="13" fill="#fef3c7" stroke="#334155" stroke-width="2"/>
        <circle cx="27" cy="33" r="2" fill="#1e293b"/><circle cx="37" cy="33" r="2" fill="#1e293b"/>
        <path d="M25,29 L29,31 M39,29 L35,31" stroke="#334155" stroke-width="1.8"/>
        <path d="M27,41 Q32,44 37,41" stroke="#334155" stroke-width="1.8" fill="none"/>
        <path d="M21,48 L43,48 L47,60 L17,60 Z" fill="#dc2626"/>
      </svg>`;
    case 'sniff': // 史力奇/大耳（棕色長耳）
      return `<svg viewBox="0 0 64 64" class="w-full h-full">
        <path d="M23,23 L14,7 L28,18 M41,23 L50,7 L36,18" fill="#a16207" stroke="#451a03" stroke-width="2" stroke-linejoin="round"/>
        <ellipse cx="32" cy="37" rx="15" ry="16" fill="#b45309" stroke="#451a03" stroke-width="2"/>
        <ellipse cx="32" cy="43" rx="11" ry="10" fill="#d97706" stroke="#451a03" stroke-width="1.8"/>
        <circle cx="27" cy="30" r="2.2" fill="#1e293b"/><circle cx="37" cy="30" r="2.2" fill="#1e293b"/>
        <ellipse cx="32" cy="41" rx="3" ry="2" fill="#451a03"/>
      </svg>`;
    case 'tooticky': // 杜娣（紅白條紋毛衣＋藍帽）
      return `<svg viewBox="0 0 64 64" class="w-full h-full">
        <circle cx="32" cy="35" r="13" fill="#fef3c7" stroke="#334155" stroke-width="2"/>
        <path d="M19,28 Q20,12 32,12 Q44,12 45,28 Z" fill="#2563eb" stroke="#1e3a8a" stroke-width="2"/>
        <circle cx="32" cy="9" r="3.5" fill="#dc2626"/>
        <circle cx="27" cy="33" r="1.8" fill="#1e293b"/><circle cx="37" cy="33" r="1.8" fill="#1e293b"/>
        <path d="M20,48 L44,48 L47,60 L17,60 Z" fill="#ffffff" stroke="#334155" stroke-width="1.8"/>
        <path d="M19,52 L45,52 M18,56 L46,56" stroke="#dc2626" stroke-width="2.5"/>
      </svg>`;
    case 'hattifattener': // 溜溜（白色長條精靈群）
      return `<svg viewBox="0 0 64 64" class="w-full h-full">
        <path d="M18,56 L18,26 Q18,18 24,18 Q30,18 30,26 L30,56 Z" fill="#ffffff" stroke="#334155" stroke-width="2"/>
        <circle cx="22" cy="25" r="1.5" fill="#1e293b"/><circle cx="26" cy="25" r="1.5" fill="#1e293b"/>
        <path d="M34,56 L34,20 Q34,12 40,12 Q46,12 46,20 L46,56 Z" fill="#ffffff" stroke="#334155" stroke-width="2"/>
        <circle cx="38" cy="19" r="1.5" fill="#1e293b"/><circle cx="42" cy="19" r="1.5" fill="#1e293b"/>
      </svg>`;
    case 'mymble': // 美寶（大丸子頭＋粉紫洋裝）
      return `<svg viewBox="0 0 64 64" class="w-full h-full">
        <circle cx="32" cy="11" r="8" fill="#ea580c" stroke="#7c2d12" stroke-width="1.8"/>
        <path d="M18,32 Q18,18 32,18 Q46,18 46,32 Z" fill="#ea580c" stroke="#7c2d12" stroke-width="1.8"/>
        <circle cx="32" cy="35" r="13" fill="#fef3c7" stroke="#334155" stroke-width="2"/>
        <circle cx="27" cy="33" r="1.8" fill="#1e293b"/><circle cx="37" cy="33" r="1.8" fill="#1e293b"/>
        <path d="M28,40 Q32,43 36,40" stroke="#334155" stroke-width="1.8" fill="none"/>
        <path d="M21,48 L43,48 L47,60 L17,60 Z" fill="#f472b6"/>
      </svg>`;
    case 'groke': // 莫蘭（灰紫色巨大身影＋黃眼睛）
      return `<svg viewBox="0 0 64 64" class="w-full h-full">
        <path d="M14,58 Q16,14 32,12 Q48,14 50,58 Z" fill="#64748b" stroke="#334155" stroke-width="2.2"/>
        <circle cx="26" cy="26" r="3" fill="#fef08a"/><circle cx="38" cy="26" r="3" fill="#fef08a"/>
        <circle cx="26" cy="26" r="1.2" fill="#1e293b"/><circle cx="38" cy="26" r="1.2" fill="#1e293b"/>
        <path d="M21,36 L43,36" stroke="#cbd5e1" stroke-width="2.5" stroke-dasharray="3 2"/>
      </svg>`;
    case 'stinky': // 史丁奇（毛茸茸黑棕色小怪）
      return `<svg viewBox="0 0 64 64" class="w-full h-full">
        <circle cx="32" cy="35" r="17" fill="#292524" stroke="#1c1917" stroke-width="2" stroke-dasharray="4 2"/>
        <circle cx="32" cy="35" r="14" fill="#292524"/>
        <circle cx="27" cy="32" r="3.2" fill="#ffffff"/><circle cx="37" cy="32" r="3.2" fill="#ffffff"/>
        <circle cx="27" cy="32" r="1.5" fill="#1c1917"/><circle cx="37" cy="32" r="1.5" fill="#1c1917"/>
        <path d="M24,25 L20,17 M40,25 L44,17" stroke="#292524" stroke-width="2.5"/>
      </svg>`;
    case 'moomin':
    default: // 姆明（經典白色河馬精靈）
      return `<svg viewBox="0 0 64 64" class="w-full h-full">
        <path d="M22,18 L20,9 L28,15 M42,18 L44,9 L36,15" fill="#ffffff" stroke="#334155" stroke-width="2.2" stroke-linejoin="round"/>
        <ellipse cx="32" cy="36" rx="18" ry="17" fill="#ffffff" stroke="#334155" stroke-width="2.2"/>
        <ellipse cx="32" cy="41" rx="15" ry="12" fill="#ffffff" stroke="#334155" stroke-width="2"/>
        <circle cx="26" cy="27" r="2.2" fill="#1e293b"/><circle cx="38" cy="27" r="2.2" fill="#1e293b"/>
        <circle cx="28" cy="39" r="1" fill="#334155"/><circle cx="36" cy="39" r="1" fill="#334155"/>
      </svg>`;
  }
}

const JAPAN_ROUTE = [
  { id: 'tokyo_start', shortName: '東京', name: '東京都（東京車站）', km: 0, x: 395, y: 345, desc: '紅磚東京車站與東京鐵塔，環日本冒險起點！', scene: 'tokyo_tower', colors: ['#6894c8', '#bce2e8'] },
  { id: 'chiba', shortName: '千葉', name: '千葉縣（犬吠埼）', km: 45, x: 418, y: 348, desc: '關東最東端，太平洋海岸與白色犬吠埼燈塔。', scene: 'lighthouse', colors: ['#527db0', '#94cad6'] },
  { id: 'ibaraki', shortName: '茨城', name: '茨城縣（大洗）', km: 95, x: 415, y: 315, desc: '大洗磯前神社海上鳥居迎接著太平洋日出。', scene: 'sea_torii', colors: ['#6894c8', '#89c3eb'] },
  { id: 'tochigi', shortName: '栃木', name: '栃木縣（日光）', km: 150, x: 392, y: 300, desc: '世界遺產日光東照宮與朱紅五重塔。', scene: 'pagoda', colors: ['#5c85b8', '#bce2e8'] },
  { id: 'fukushima', shortName: '福島', name: '福島縣（會津若松）', km: 215, x: 405, y: 270, desc: '白虎隊鶴ヶ城天守閣與雪景。', scene: 'castle', colors: ['#6894c8', '#94cad6'] },
  { id: 'miyagi', shortName: '宮城', name: '宮城縣（松島）', km: 280, x: 422, y: 240, desc: '日本三景之一・松島灣松樹小島群。', scene: 'islands', colors: ['#4d8896', '#bce2e8'] },
  { id: 'iwate', shortName: '岩手', name: '岩手縣（平泉）', km: 355, x: 430, y: 195, desc: '中尊寺金色堂與北國杉林古道。', scene: 'pagoda', colors: ['#6894c8', '#89c3eb'] },
  { id: 'aomori', shortName: '青森', name: '青森縣（弘前・青森）', km: 440, x: 418, y: 155, desc: '弘前城天守閣與滿開蘋果花、睡魔祭。', scene: 'castle', colors: ['#527db0', '#bce2e8'] },
  { id: 'hokkaido', shortName: '北海道', name: '北海道（函館・札幌）', km: 580, x: 465, y: 85, desc: '跨過津輕海峽！札幌時計台與雪原針葉林。', scene: 'hokkaido', colors: ['#6894c8', '#e2f1f5'] },
  { id: 'akita', shortName: '秋田', name: '秋田縣（角館・男鹿）', km: 680, x: 398, y: 185, desc: '角館武家屋敷垂櫻與男鹿半島海岸。', scene: 'sakura_temple', colors: ['#729bc9', '#bce2e8'] },
  { id: 'yamagata', shortName: '山形', name: '山形縣（銀山溫泉）', km: 750, x: 392, y: 225, desc: '大正浪漫風情的銀山溫泉木造湯屋雪夜。', scene: 'onsen', colors: ['#527db0', '#89c3eb'] },
  { id: 'niigata', shortName: '新潟', name: '新潟縣（越後・佐渡）', km: 825, x: 365, y: 265, desc: '越後魚沼金黃稻穗梯田與遠山。', scene: 'terraces', colors: ['#5d96a6', '#bce2e8'] },
  { id: 'gunma', shortName: '群馬', name: '群馬縣（草津溫泉）', km: 880, x: 372, y: 308, desc: '日本三大名泉・草津溫泉湯畑熱氣蒸騰。', scene: 'onsen', colors: ['#6894c8', '#94cad6'] },
  { id: 'saitama', shortName: '埼玉', name: '埼玉縣（川越）', km: 925, x: 382, y: 330, desc: '小江戶川越藏造老街與木造「時之鐘」。', scene: 'pagoda', colors: ['#527db0', '#bce2e8'] },
  { id: 'yamanashi', shortName: '山梨', name: '山梨縣（河口湖）', km: 970, x: 365, y: 350, desc: '河口湖畔倒映著冠雪的絕美逆富士。', scene: 'fuji', colors: ['#6894c8', '#89c3eb'] },
  { id: 'nagano', shortName: '長野', name: '長野縣（松本・上高地）', km: 1035, x: 342, y: 318, desc: '國寶漆黑松本城與北阿爾卑斯連峰。', scene: 'castle', colors: ['#486f99', '#94cad6'] },
  { id: 'toyama', shortName: '富山', name: '富山縣（立山黑部）', km: 1100, x: 325, y: 295, desc: '震撼人心的立山連峰大雪壁與水壩。', scene: 'alps', colors: ['#6894c8', '#bce2e8'] },
  { id: 'ishikawa', shortName: '石川', name: '石川縣（金澤）', km: 1155, x: 305, y: 290, desc: '金澤兼六園徽軫燈籠與庭園池水。', scene: 'sakura_temple', colors: ['#5c85b8', '#94cad6'] },
  { id: 'gifu', shortName: '岐阜', name: '岐阜縣（白川鄉）', km: 1210, x: 312, y: 325, desc: '世界遺產白川鄉童話般的合掌造茅草屋。', scene: 'gassho', colors: ['#5d96a6', '#bce2e8'] },
  { id: 'fukui', shortName: '福井', name: '福井縣（東尋坊）', km: 1265, x: 285, y: 320, desc: '日本海驚濤拍岸的東尋坊懸崖與燈塔。', scene: 'lighthouse', colors: ['#527db0', '#89c3eb'] },
  { id: 'shiga', shortName: '滋賀', name: '滋賀縣（琵琶湖）', km: 1315, x: 280, y: 348, desc: '日本第一大湖琵琶湖與白鬚神社水中鳥居。', scene: 'sea_torii', colors: ['#6894c8', '#94cad6'] },
  { id: 'kyoto', shortName: '京都', name: '京都府（天橋立・京都）', km: 1375, x: 258, y: 345, desc: '伏見稻荷千本朱紅鳥居與古都五重塔。', scene: 'torii_gate', colors: ['#527db0', '#bce2e8'] },
  { id: 'hyogo_north', shortName: '兵庫', name: '兵庫縣北部（城崎溫泉）', km: 1430, x: 235, y: 345, desc: '柳樹垂蔭的城崎溫泉石拱橋與湯屋。', scene: 'onsen', colors: ['#5d96a6', '#94cad6'] },
  { id: 'tottori', shortName: '鳥取', name: '鳥取縣（鳥取砂丘）', km: 1485, x: 210, y: 348, desc: '一望無際的起伏砂丘與日本海夕陽。', scene: 'sand_dunes', colors: ['#6894c8', '#bce2e8'] },
  { id: 'shimane', shortName: '島根', name: '島根縣（出雲大社）', km: 1550, x: 180, y: 352, desc: '結緣聖地出雲大社鳥居與神樂殿。', scene: 'torii_gate', colors: ['#5c85b8', '#89c3eb'] },
  { id: 'yamaguchi', shortName: '山口', name: '山口縣（角島大橋）', km: 1625, x: 142, y: 375, desc: '筆直延伸向翡翠色大海的海上跨海大橋。', scene: 'bridge', colors: ['#4d8896', '#94cad6'] },
  { id: 'fukuoka', shortName: '福岡', name: '福岡縣（太宰府・博多）', km: 1680, x: 132, y: 405, desc: '踏上九州！太宰府天滿宮鳥居與紅梅。', scene: 'torii_gate', colors: ['#6894c8', '#bce2e8'] },
  { id: 'saga', shortName: '佐賀', name: '佐賀縣（唐津・有田）', km: 1725, x: 115, y: 418, desc: '虹之松原海岸與臨海唐津城。', scene: 'castle', colors: ['#527db0', '#89c3eb'] },
  { id: 'nagasaki', shortName: '長崎', name: '長崎縣（稻佐山・眼鏡橋）', km: 1780, x: 108, y: 442, desc: '異國風情教堂尖塔與長崎港璀璨夜景。', scene: 'church_port', colors: ['#486f99', '#94cad6'] },
  { id: 'kumamoto', shortName: '熊本', name: '熊本縣（阿蘇山・熊本城）', km: 1845, x: 135, y: 455, desc: '漆黑雄偉的熊本城天守閣與阿蘇火山。', scene: 'castle', colors: ['#6894c8', '#bce2e8'] },
  { id: 'kagoshima', shortName: '鹿兒島', name: '鹿兒島縣（櫻島）', km: 1920, x: 132, y: 495, desc: '九州最南端，錦江灣上冒著白煙的櫻島火山。', scene: 'volcano', colors: ['#527db0', '#94cad6'] },
  { id: 'okinawa', shortName: '沖繩', name: '沖繩縣（首里城・美之海）', km: 1965, x: 68, y: 550, desc: '跳島南國！琉球首里城守禮門與碧藍珊瑚海。', scene: 'okinawa', colors: ['#4d8896', '#89c3eb'] },
  { id: 'miyazaki', shortName: '宮崎', name: '宮崎縣（高千穗峽）', km: 2020, x: 155, y: 472, desc: '神話之鄉高千穗峽玄武岩峭壁與真名井瀑布。', scene: 'waterfall', colors: ['#5d96a6', '#bce2e8'] },
  { id: 'oita', shortName: '大分', name: '大分縣（別府・由布院）', km: 2080, x: 162, y: 425, desc: '溫泉湧出量日本第一！別府湯煙與由布岳。', scene: 'onsen', colors: ['#6894c8', '#94cad6'] },
  { id: 'hiroshima', shortName: '廣島', name: '廣島縣（嚴島神社）', km: 2145, x: 182, y: 378, desc: '宮島潮汐中的嚴島神社海上朱紅大鳥居。', scene: 'sea_torii', colors: ['#527db0', '#bce2e8'] },
  { id: 'okayama', shortName: '岡山', name: '岡山縣（倉敷美觀）', km: 2200, x: 208, y: 375, desc: '晴天之國岡山，烏城岡山城與倉敷白壁運河。', scene: 'castle', colors: ['#6894c8', '#89c3eb'] },
  { id: 'kagawa', shortName: '香川', name: '香川縣（高松・小豆島）', km: 2245, x: 225, y: 398, desc: '跨海進入四國！壯觀的瀨戶內海跨海大橋。', scene: 'bridge', colors: ['#4d8896', '#bce2e8'] },
  { id: 'ehime', shortName: '愛媛', name: '愛媛縣（道後溫泉）', km: 2305, x: 202, y: 412, desc: '三千年歷史的道後溫泉本館與振鷺閣。', scene: 'onsen', colors: ['#5c85b8', '#94cad6'] },
  { id: 'kochi', shortName: '高知', name: '高知縣（四萬十川）', km: 2375, x: 218, y: 432, desc: '日本最後的清流四萬十川與無欄杆沉下橋。', scene: 'bridge', colors: ['#5d96a6', '#bce2e8'] },
  { id: 'tokushima', shortName: '德島', name: '德島縣（鳴門漩渦）', km: 2435, x: 248, y: 415, desc: '大鳴門橋下震撼的鳴門海峽大漩渦。', scene: 'bridge', colors: ['#527db0', '#89c3eb'] },
  { id: 'wakayama', shortName: '和歌山', name: '和歌山縣（那智瀑布）', km: 2495, x: 268, y: 412, desc: '熊野古道・那智大社朱紅三重塔與飛瀑。', scene: 'waterfall', colors: ['#4d8896', '#94cad6'] },
  { id: 'nara', shortName: '奈良', name: '奈良縣（奈良公園）', km: 2545, x: 272, y: 382, desc: '古都奈良興福寺五重塔與東大寺建築群。', scene: 'pagoda', colors: ['#6894c8', '#bce2e8'] },
  { id: 'mie', shortName: '三重', name: '三重縣（伊勢神宮）', km: 2595, x: 295, y: 392, desc: '日本人心靈的故鄉・伊勢神宮宇治橋大鳥居。', scene: 'torii_gate', colors: ['#5c85b8', '#94cad6'] },
  { id: 'osaka', shortName: '大阪', name: '大阪府（大阪城・道頓堀）', km: 2645, x: 258, y: 372, desc: '天下廚房大阪！金碧輝煌的大阪城天守閣。', scene: 'castle', colors: ['#6894c8', '#89c3eb'] },
  { id: 'hyogo_south', shortName: '兵庫', name: '兵庫縣南部（神戶港）', km: 2685, x: 242, y: 368, desc: '紅色鼓型神戶港塔與海港夜景。', scene: 'kobe_tower', colors: ['#527db0', '#bce2e8'] },
  { id: 'izu', shortName: '伊豆', name: '伊豆半島（下田・熱海）', km: 2810, x: 375, y: 372, desc: '逆時針繞行伊豆半島！城崎海岸燈塔與海灣。', scene: 'lighthouse', colors: ['#4d8896', '#89c3eb'] },
  { id: 'aichi', shortName: '愛知', name: '愛知縣（名古屋城）', km: 2885, x: 318, y: 362, desc: '名古屋城閃耀的金鯱屋脊與雄偉天守。', scene: 'castle', colors: ['#6894c8', '#94cad6'] },
  { id: 'shizuoka', shortName: '靜岡', name: '靜岡縣（三保松原）', km: 2945, x: 352, y: 365, desc: '駿河灣三保松原海岸遠眺壯麗富士山。', scene: 'fuji', colors: ['#5d96a6', '#bce2e8'] },
  { id: 'kanagawa', shortName: '神奈川', name: '神奈川縣（鎌倉・橫濱）', km: 2980, x: 386, y: 356, desc: '橫濱港未來摩天輪與湘南海岸風光。', scene: 'yokohama', colors: ['#527db0', '#89c3eb'] },
  { id: 'tokyo_goal', shortName: '東京', name: '東京都（環日本一圈達成！）', km: 3000, x: 395, y: 345, desc: '恭喜完成 3,000 km 環日本 47 都道府縣大制霸！', scene: 'tokyo_tower', colors: ['#6894c8', '#bce2e8'] }
];


// ==================== 姆明家族角色選擇與渲染 ====================
function renderMoominCharacterGrid() {
  const grid = document.getElementById('moomin-character-grid');
  const currentCharId = appState.travel.character || 'moomin';
  grid.innerHTML = MOOMIN_CHARACTERS.map(ch => {
    const isSelected = ch.id === currentCharId;
    return `
      <button type="button" onclick="selectCharacter('${ch.id}')"
        style="border-color: ${isSelected ? 'var(--misorairo)' : 'var(--usumizuiro)'}; background-color: ${isSelected ? 'var(--bg-tint)' : '#ffffff'};"
        class="p-3 border-2 rounded-2xl hover:bg-[#f3f9fb] transition flex flex-col items-center gap-1.5 shadow-sm">
        <div class="w-14 h-14 flex items-center justify-center">${getMoominSVG(ch.id)}</div>
        <span class="font-bold text-xs leading-tight">${ch.name}</span>
      </button>
    `;
  }).join('');
}

function selectCharacter(charId) {
  appState.travel.character = charId;
  const startKey = `loop${appState.travel.loop}_tokyo_start`;
  if (!appState.travel.unlockedMilestones[startKey]) {
    appState.travel.unlockedMilestones[startKey] = {
      unlockedAt: new Date().toLocaleDateString(),
      customPhoto: ''
    };
  }
  renderMoominCharacterGrid();
  closeModal('modal-character');
  updateTravelUI();
  callGasPost({ action: 'saveTravel', travel: appState.travel });
}

function openCharacterModal() {
  renderMoominCharacterGrid();
  openModal('modal-character');
}

function openAlbumModal() {
  renderMilestonesAlbum();
  openModal('modal-album');
}

function recordPlacePassOnce(stopId, loopNum) {
  if (!appState.travel.guidePassCounts || typeof appState.travel.guidePassCounts !== 'object') {
    appState.travel.guidePassCounts = {};
  }
  if (!appState.travel.guidePassMarkers || typeof appState.travel.guidePassMarkers !== 'object') {
    appState.travel.guidePassMarkers = {};
  }
  const marker = `${loopNum}_${stopId}`;
  if (!appState.travel.guidePassMarkers[marker]) {
    appState.travel.guidePassMarkers[marker] = true;
    appState.travel.guidePassCounts[stopId] = (Number(appState.travel.guidePassCounts[stopId]) || 0) + 1;
  }
}

function getUnlockedArticleCountForPlace(stopId) {
  const map = appState.travel?.guidePassCounts || {};
  const count = Number(map[stopId]) || 0;
  return Math.max(1, count);
}

function openCurrentStopTravelGuide() {
  const currentKm = Number(appState.travel?.currentKm) || 0;
  const idx = getCurrentStopIndex(currentKm);
  const stop = JAPAN_ROUTE[idx] || JAPAN_ROUTE[0];
  if (typeof openTravelGuideModal === 'function') {
    openTravelGuideModal(stop.id, stop.name);
  }
}

function checkTravelMilestones(km) {
  const loop = appState.travel.loop;
  recordPlacePassOnce('tokyo_start', loop);
  for (const stop of JAPAN_ROUTE) {
    const key = `loop${loop}_${stop.id}`;
    if (km >= stop.km) {
      recordPlacePassOnce(stop.id, loop);
      if (!appState.travel.unlockedMilestones[key]) {
        appState.travel.unlockedMilestones[key] = {
          unlockedAt: new Date().toLocaleDateString(),
          customPhoto: ''
        };
        document.getElementById('unlock-city-name').textContent = stop.name;
        document.getElementById('unlock-city-desc').textContent = stop.desc;
        document.getElementById('unlock-illustration').innerHTML = generatePostcardSVG(stop, '');
        openModal('modal-milestone-unlock');
      }
    }
  }
  if (km >= 3000) {
    appState.travel.loop += 1;
    appState.travel.currentKm = 0;
    const nextLoop = appState.travel.loop;
    recordPlacePassOnce('tokyo_start', nextLoop);
    const nextStartKey = `loop${nextLoop}_tokyo_start`;
    appState.travel.unlockedMilestones[nextStartKey] = {
      unlockedAt: new Date().toLocaleDateString(),
      customPhoto: ''
    };
  }
}

// ==================== 外部圖床清單與里程碑圖片輪播 ====================
let travelImagesManifest = {
  baseUrl: 'https://img.momistabi.com/jp-travel/',
  version: '1',
  stops: {}
};
let travelImagesManifestLoaded = false;
const travelSlideIndexMap = {};

function loadTravelImagesManifest() {
  if (travelImagesManifestLoaded) return;
  travelImagesManifestLoaded = true;
  fetch(`data/travel-images.json?t=${Date.now()}`, { cache: 'no-store' })
    .then(res => (res.ok ? res.json() : null))
    .then(data => {
      if (!data || typeof data !== 'object') return;
      const baseUrl = typeof data.baseUrl === 'string' ? data.baseUrl.trim() : '';
      travelImagesManifest = {
        baseUrl: baseUrl ? (baseUrl.endsWith('/') ? baseUrl : baseUrl + '/') : '',
        version: data.version ? String(data.version) : '',
        stops: data.stops && typeof data.stops === 'object' ? data.stops : {}
      };
      if (typeof appState !== 'undefined' && appState.travel) {
        updateTravelUI();
        const albumModal = document.getElementById('modal-album');
        if (albumModal && !albumModal.classList.contains('hidden')) {
          renderMilestonesAlbum();
        }
      }
    })
    .catch(() => {
      // 清單讀取失敗時靜默維持內建 SVG 封面
    });
}

function getStopImageSlides(stop, customPhotoBase64) {
  const slides = [{ type: 'svg' }];
  const stopsMap = travelImagesManifest.stops || {};
  let remoteList = Array.isArray(stopsMap[stop.id]) ? stopsMap[stop.id] : [];
  let folderId = stop.id;
  if (remoteList.length === 0 && stop.id === 'tokyo_goal' && Array.isArray(stopsMap.tokyo_start)) {
    remoteList = stopsMap.tokyo_start;
    folderId = 'tokyo_start';
  }
  const baseUrl = travelImagesManifest.baseUrl || '';
  const version = travelImagesManifest.version || '';
  if (baseUrl && remoteList.length > 0) {
    remoteList.forEach(fileName => {
      if (!fileName || typeof fileName !== 'string') return;
      const hasHash = /-[0-9a-f]{8}\.webp$/i.test(fileName);
      const query = !hasHash && version ? `?v=${encodeURIComponent(version)}` : '';
      slides.push({
        type: 'remote',
        src: `${baseUrl}${encodeURIComponent(folderId)}/${encodeURIComponent(fileName)}${query}`
      });
    });
  }
  if (customPhotoBase64) {
    slides.push({ type: 'custom', src: customPhotoBase64 });
  }
  return slides;
}

function getTravelSlideKey(stopId) {
  const loop = appState?.travel?.loop || 1;
  return `${loop}:${stopId}`;
}

function getTravelSlideIndex(stopId, totalSlides) {
  const key = getTravelSlideKey(stopId);
  const raw = Number(travelSlideIndexMap[key]) || 0;
  if (totalSlides <= 1) return 0;
  return ((raw % totalSlides) + totalSlides) % totalSlides;
}

function renderMilestoneCoverContent(stop, customPhotoBase64, options = {}) {
  const { isCompactThumb = false, showUploadBtn = false, milestoneKey = '' } = options;
  const slides = getStopImageSlides(stop, customPhotoBase64);
  const activeIdx = getTravelSlideIndex(stop.id, slides.length);
  const currentSlide = slides[activeIdx] || { type: 'svg' };
  const hasMultiple = slides.length > 1;
  const safeName = typeof escapeHtml === 'function' ? escapeHtml(stop.name) : stop.name;

  let mediaHtml = '';
  if (currentSlide.type === 'svg') {
    mediaHtml = generatePostcardSVG(stop, '', true);
  } else {
    mediaHtml = `
      <img src="${currentSlide.src}" alt="${safeName}" loading="lazy"
        onerror="handleTravelImageError(this, '${stop.id}', true)"
        class="w-full h-full object-cover select-none">
    `;
  }

  const albumOverlayHtml = !isCompactThumb
    ? `
      <div class="pointer-events-none absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-slate-900/55 to-transparent"></div>
      <div class="pointer-events-none absolute bottom-2 left-3 right-32 text-sm font-bold text-white truncate select-none" style="text-shadow: 0 1px 3px rgba(0,0,0,0.65);">
        ${safeName}
      </div>
    `
    : '';

  const expandBtnHtml = `
    <button type="button" onclick="openTravelLightbox('${stop.id}', event)" title="放大檢視圖片" aria-label="放大檢視圖片"
      class="w-9 h-9 flex items-center justify-center bg-transparent border-0 p-0 text-white cursor-pointer hover:scale-110 active:scale-95 transition-transform"
      style="filter: drop-shadow(0 1.5px 3px rgba(0,0,0,0.82));">
      <svg viewBox="0 0 24 24" class="w-[18px] h-[18px]" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <polyline points="15 3 21 3 21 9"/>
        <polyline points="9 21 3 21 3 15"/>
        <line x1="21" y1="3" x2="14" y2="10"/>
        <line x1="3" y1="21" x2="10" y2="14"/>
      </svg>
    </button>
  `;

  const uploadBtnHtml = showUploadBtn
    ? `
      <label onclick="event.stopPropagation()" title="替換照片" aria-label="替換照片"
        class="w-9 h-9 flex items-center justify-center text-white cursor-pointer hover:scale-110 active:scale-95 transition-transform"
        style="filter: drop-shadow(0 1.5px 3px rgba(0,0,0,0.82));">
        <svg viewBox="0 0 24 24" class="w-[18px] h-[18px]" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/>
          <circle cx="12" cy="13" r="4"/>
        </svg>
        <input type="file" accept="image/*" class="hidden" onchange="handleCustomPhotoUpload(event, '${milestoneKey}', '${stop.id}')">
      </label>
    `
    : '';

  const guideClickHandler = isCompactThumb
    ? `event.stopPropagation(); openCurrentStopTravelGuide()`
    : `event.stopPropagation(); openTravelGuideModal('${stop.id}', '${safeName}')`;

  const guideBtnHtml = `
    <button type="button" onclick="${guideClickHandler}" title="開啟當地旅遊導覽手冊" aria-label="開啟當地旅遊導覽手冊"
      class="w-9 h-9 flex items-center justify-center bg-transparent border-0 p-0 text-white cursor-pointer hover:scale-110 active:scale-95 transition-transform"
      style="filter: drop-shadow(0 1.5px 3px rgba(0,0,0,0.82));">
      <svg viewBox="0 0 24 24" class="w-[18px] h-[18px]" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/>
        <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>
      </svg>
    </button>
  `;

  const coverClickAttr = hasMultiple
    ? `onclick="cycleStopSlide('${stop.id}', event)" title="點擊切換下一張照片"`
    : '';
  const cursorClass = hasMultiple ? 'cursor-pointer' : '';

  return `
    <div ${coverClickAttr} class="w-full h-full relative ${cursorClass}">
      ${mediaHtml}
      ${albumOverlayHtml}
      <div class="absolute bottom-1 right-1 flex items-center gap-0.5 z-10">
        ${expandBtnHtml}
        ${uploadBtnHtml}
        ${guideBtnHtml}
      </div>
    </div>
  `;
}

// ==================== 全螢幕圖片檢視燈箱（縮放＋拖曳＋點擊換下一張） ====================
const travelLightboxState = {
  isOpen: false,
  stopId: null,
  zoom: 1,
  offsetX: 0,
  offsetY: 0,
  dragging: false,
  moved: false,
  startX: 0,
  startY: 0,
  originX: 0,
  originY: 0,
  pinchStartDist: 0,
  pinchStartZoom: 1,
  lastTouchTime: 0,
  bound: false
};

function syncStopCoverDom(stopId) {
  const stop = JAPAN_ROUTE.find(s => s.id === stopId);
  if (!stop || !appState?.travel) return;
  const { loop, unlockedMilestones } = appState.travel;
  const key = `loop${loop}_${stop.id}`;
  const record = unlockedMilestones[key];

  const albumCover = document.getElementById(`album-cover-${stop.id}`);
  if (albumCover) {
    albumCover.innerHTML = renderMilestoneCoverContent(stop, record ? record.customPhoto : '', {
      isCompactThumb: false,
      showUploadBtn: true,
      milestoneKey: key
    });
  }

  const currIdx = getCurrentStopIndex(appState.travel.currentKm);
  const currStop = JAPAN_ROUTE[currIdx];
  const thumbEl = document.getElementById('current-milestone-thumb');
  if (thumbEl && currStop && currStop.id === stop.id) {
    thumbEl.innerHTML = renderMilestoneCoverContent(currStop, record ? record.customPhoto : '', {
      isCompactThumb: true,
      showUploadBtn: false
    });
  }
}

function applyTravelLightboxTransform() {
  const wrap = document.getElementById('lightbox-media-wrap');
  const label = document.getElementById('lightbox-zoom-label');
  const stage = document.getElementById('lightbox-stage');
  if (wrap) {
    wrap.style.transform = `translate3d(${travelLightboxState.offsetX}px, ${travelLightboxState.offsetY}px, 0) scale(${travelLightboxState.zoom})`;
  }
  if (label) {
    label.textContent = `${Math.round(travelLightboxState.zoom * 100)}%`;
  }
  if (stage) {
    stage.style.cursor = travelLightboxState.zoom > 1 ? (travelLightboxState.dragging ? 'grabbing' : 'grab') : 'pointer';
  }
}

function resetTravelLightboxZoom() {
  travelLightboxState.zoom = 1;
  travelLightboxState.offsetX = 0;
  travelLightboxState.offsetY = 0;
  applyTravelLightboxTransform();
}

function setTravelLightboxZoom(nextZoom) {
  const clamped = Math.max(1, Math.min(3.5, Math.round(nextZoom * 100) / 100));
  travelLightboxState.zoom = clamped;
  if (clamped <= 1) {
    travelLightboxState.offsetX = 0;
    travelLightboxState.offsetY = 0;
  }
  applyTravelLightboxTransform();
}

function adjustTravelLightboxZoom(delta) {
  setTravelLightboxZoom(travelLightboxState.zoom + delta);
}

function renderTravelLightboxMedia() {
  const stop = JAPAN_ROUTE.find(s => s.id === travelLightboxState.stopId);
  const titleEl = document.getElementById('lightbox-title');
  const wrap = document.getElementById('lightbox-media-wrap');
  if (!stop || !wrap) return;

  const { loop, unlockedMilestones } = appState.travel;
  const record = unlockedMilestones[`loop${loop}_${stop.id}`];
  const slides = getStopImageSlides(stop, record ? record.customPhoto : '');
  const activeIdx = getTravelSlideIndex(stop.id, slides.length);
  const currentSlide = slides[activeIdx] || { type: 'svg' };
  const safeName = typeof escapeHtml === 'function' ? escapeHtml(stop.name) : stop.name;

  if (titleEl) titleEl.textContent = stop.name;

  if (currentSlide.type === 'svg') {
    wrap.innerHTML = `
      <div class="w-[88vw] max-w-3xl aspect-[5/2] rounded-2xl overflow-hidden shadow-2xl">
        ${generatePostcardSVG(stop, '', true)}
      </div>
    `;
  } else {
    wrap.innerHTML = `
      <img src="${currentSlide.src}" alt="${safeName}" draggable="false"
        onerror="handleTravelImageError(this, '${stop.id}', true)"
        class="max-w-[94vw] max-h-[74vh] w-auto h-auto object-contain rounded-xl shadow-2xl pointer-events-none">
    `;
  }
  resetTravelLightboxZoom();
}

function bindTravelLightboxEvents() {
  if (travelLightboxState.bound) return;
  const stage = document.getElementById('lightbox-stage');
  if (!stage) return;
  travelLightboxState.bound = true;

  // 滑鼠滾輪縮放
  stage.addEventListener('wheel', (e) => {
    if (!travelLightboxState.isOpen) return;
    e.preventDefault();
    const step = e.deltaY < 0 ? 0.25 : -0.25;
    setTravelLightboxZoom(travelLightboxState.zoom + step);
  }, { passive: false });

  // 滑鼠拖曳平移 / 點擊換下一張
  stage.addEventListener('mousedown', (e) => {
    if (e.button !== 0 || Date.now() - travelLightboxState.lastTouchTime < 500) return;
    travelLightboxState.dragging = true;
    travelLightboxState.moved = false;
    travelLightboxState.startX = e.clientX;
    travelLightboxState.startY = e.clientY;
    travelLightboxState.originX = travelLightboxState.offsetX;
    travelLightboxState.originY = travelLightboxState.offsetY;
    applyTravelLightboxTransform();
  });

  window.addEventListener('mousemove', (e) => {
    if (!travelLightboxState.isOpen || !travelLightboxState.dragging) return;
    const dx = e.clientX - travelLightboxState.startX;
    const dy = e.clientY - travelLightboxState.startY;
    if (Math.hypot(dx, dy) > 6) {
      travelLightboxState.moved = true;
    }
    if (travelLightboxState.zoom > 1) {
      travelLightboxState.offsetX = travelLightboxState.originX + dx;
      travelLightboxState.offsetY = travelLightboxState.originY + dy;
      applyTravelLightboxTransform();
    }
  });

  window.addEventListener('mouseup', () => {
    if (!travelLightboxState.dragging) return;
    const wasMoved = travelLightboxState.moved;
    travelLightboxState.dragging = false;
    applyTravelLightboxTransform();
    if (!wasMoved && travelLightboxState.isOpen) {
      stepTravelLightbox(1);
    }
  });

  // 觸控：雙指縮放、單指拖曳平移、輕點換下一張
  stage.addEventListener('touchstart', (e) => {
    if (!travelLightboxState.isOpen) return;
    if (e.touches.length === 2) {
      travelLightboxState.dragging = false;
      travelLightboxState.moved = true;
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      travelLightboxState.pinchStartDist = Math.hypot(dx, dy) || 1;
      travelLightboxState.pinchStartZoom = travelLightboxState.zoom;
    } else if (e.touches.length === 1) {
      travelLightboxState.dragging = true;
      travelLightboxState.moved = false;
      travelLightboxState.startX = e.touches[0].clientX;
      travelLightboxState.startY = e.touches[0].clientY;
      travelLightboxState.originX = travelLightboxState.offsetX;
      travelLightboxState.originY = travelLightboxState.offsetY;
    }
  }, { passive: true });

  stage.addEventListener('touchmove', (e) => {
    if (!travelLightboxState.isOpen) return;
    if (e.touches.length === 2) {
      e.preventDefault();
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      const dist = Math.hypot(dx, dy);
      const scale = dist / (travelLightboxState.pinchStartDist || 1);
      setTravelLightboxZoom(travelLightboxState.pinchStartZoom * scale);
    } else if (e.touches.length === 1 && travelLightboxState.dragging) {
      const dx = e.touches[0].clientX - travelLightboxState.startX;
      const dy = e.touches[0].clientY - travelLightboxState.startY;
      if (Math.hypot(dx, dy) > 8) {
        travelLightboxState.moved = true;
      }
      if (travelLightboxState.zoom > 1) {
        e.preventDefault();
        travelLightboxState.offsetX = travelLightboxState.originX + dx;
        travelLightboxState.offsetY = travelLightboxState.originY + dy;
        applyTravelLightboxTransform();
      }
    }
  }, { passive: false });

  stage.addEventListener('touchend', (e) => {
    if (!travelLightboxState.isOpen) return;
    travelLightboxState.lastTouchTime = Date.now();
    if (e.touches.length === 0) {
      const wasMoved = travelLightboxState.moved;
      travelLightboxState.dragging = false;
      if (!wasMoved) {
        stepTravelLightbox(1);
      }
    }
  });

  // 鍵盤操作
  window.addEventListener('keydown', (e) => {
    if (!travelLightboxState.isOpen) return;
    if (e.key === 'Escape') {
      closeTravelLightbox();
    } else if (e.key === 'ArrowRight' || e.key === ' ') {
      e.preventDefault();
      stepTravelLightbox(1);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      stepTravelLightbox(-1);
    } else if (e.key === '+' || e.key === '=') {
      adjustTravelLightboxZoom(0.35);
    } else if (e.key === '-') {
      adjustTravelLightboxZoom(-0.35);
    } else if (e.key === '0') {
      resetTravelLightboxZoom();
    }
  });
}

function openTravelLightbox(stopId, event) {
  if (event) event.stopPropagation();
  const modal = document.getElementById('modal-travel-lightbox');
  if (!modal) return;
  bindTravelLightboxEvents();
  travelLightboxState.stopId = stopId;
  travelLightboxState.isOpen = true;
  renderTravelLightboxMedia();
  modal.classList.remove('hidden');
}

function closeTravelLightbox() {
  const modal = document.getElementById('modal-travel-lightbox');
  if (modal) modal.classList.add('hidden');
  travelLightboxState.isOpen = false;
  travelLightboxState.dragging = false;
}

function stepTravelLightbox(delta) {
  const stop = JAPAN_ROUTE.find(s => s.id === travelLightboxState.stopId);
  if (!stop || !appState?.travel) return;
  const { loop, unlockedMilestones } = appState.travel;
  const record = unlockedMilestones[`loop${loop}_${stop.id}`];
  const slides = getStopImageSlides(stop, record ? record.customPhoto : '');
  if (slides.length <= 1) return;

  const slideKey = getTravelSlideKey(stop.id);
  const currentIdx = getTravelSlideIndex(stop.id, slides.length);
  travelSlideIndexMap[slideKey] = ((currentIdx + delta) % slides.length + slides.length) % slides.length;
  renderTravelLightboxMedia();
  syncStopCoverDom(stop.id);
}

function handleTravelImageError(imgEl, stopId, isCompactThumb) {
  const stop = JAPAN_ROUTE.find(s => s.id === stopId);
  if (!stop || !imgEl || !imgEl.parentElement) return;
  imgEl.outerHTML = generatePostcardSVG(stop, '', Boolean(isCompactThumb));
}

function cycleStopSlide(stopId, event) {
  if (event) event.stopPropagation();
  const stop = JAPAN_ROUTE.find(s => s.id === stopId);
  if (!stop || !appState?.travel) return;
  const { loop, unlockedMilestones } = appState.travel;
  const key = `loop${loop}_${stop.id}`;
  const record = unlockedMilestones[key];
  const slides = getStopImageSlides(stop, record ? record.customPhoto : '');
  if (slides.length <= 1) return;

  const slideKey = getTravelSlideKey(stop.id);
  const currentIdx = getTravelSlideIndex(stop.id, slides.length);
  travelSlideIndexMap[slideKey] = (currentIdx + 1) % slides.length;
  syncStopCoverDom(stop.id);
}

function initMapNodes() {
  loadTravelImagesManifest();
  const routePoints = JAPAN_ROUTE.map(s => `${s.x},${s.y}`).join(' ');
  document.getElementById('map-route-line').setAttribute('points', routePoints);
  const nodesGroup = document.getElementById('map-nodes-group');
  nodesGroup.innerHTML = JAPAN_ROUTE.map(stop => `
    <g>
      <circle id="node-${stop.id}" cx="${stop.x}" cy="${stop.y}" r="4.5" fill="#94cad6" stroke="#ffffff" stroke-width="1.5">
        <title>${stop.name} (${stop.km} km)</title>
      </circle>
    </g>
  `).join('');
}

function getCurrentStopIndex(km) {
  let idx = 0;
  for (let i = 0; i < JAPAN_ROUTE.length; i++) {
    if (km >= JAPAN_ROUTE[i].km) idx = i;
    else break;
  }
  return idx;
}

function updateHeaderLocation() {
  const idx = getCurrentStopIndex(appState.travel.currentKm);
  const currStop = JAPAN_ROUTE[idx];
  const navTravelBtn = document.getElementById('nav-travel');
  if (navTravelBtn && currStop) {
    navTravelBtn.title = `旅行札記・目前位置：${currStop.name}`;
  }
}

function updateTravelUI() {
  const { character, loop, currentKm, unlockedMilestones } = appState.travel;
  updateHeaderLocation();

  // 若舊資料為 male/female 或空值，預設對應至 moomin / snorkmaiden
  let resolvedCharId = character || 'moomin';
  if (resolvedCharId === 'male') resolvedCharId = 'moomin';
  if (resolvedCharId === 'female') resolvedCharId = 'snorkmaiden';

  const charObj = MOOMIN_CHARACTERS.find(c => c.id === resolvedCharId) || MOOMIN_CHARACTERS[0];
  document.getElementById('travel-avatar-display').innerHTML = getMoominSVG(charObj.id);
  document.getElementById('map-player-avatar').innerHTML = getMoominInnerShapes(charObj.id);
  document.getElementById('travel-character-name').textContent = charObj.name;

  document.getElementById('travel-loop').textContent = loop;
  document.getElementById('travel-km').textContent = currentKm;

  const currentStopIdx = getCurrentStopIndex(currentKm);
  const currStop = JAPAN_ROUTE[currentStopIdx];
  const nextStop = JAPAN_ROUTE[Math.min(currentStopIdx + 1, JAPAN_ROUTE.length - 1)];

  // 若位置剛好在里程碑地點上，僅顯示該地點名稱；若介於兩里程碑之間，則顯示「地點一－地點二」
  const isExactMilestone = Math.abs(currentKm - currStop.km) < 0.001 || currentStopIdx === JAPAN_ROUTE.length - 1;
  const locationDisplayText = isExactMilestone ? currStop.name : `${currStop.name}－${nextStop.name}`;
  document.getElementById('travel-current-location').textContent = locationDisplayText;

  document.getElementById('travel-next-name').textContent = nextStop.shortName + '縣';
  const remainKm = Math.round(Math.max(0, nextStop.km - currentKm) * 100) / 100;
  document.getElementById('travel-next-remain').textContent = remainKm;

  let px = currStop.x;
  let py = currStop.y;
  if (nextStop.km > currStop.km) {
    const ratio = (currentKm - currStop.km) / (nextStop.km - currStop.km);
    px = currStop.x + (nextStop.x - currStop.x) * ratio;
    py = currStop.y + (nextStop.y - currStop.y) * ratio;
  }
  document.getElementById('map-player-marker').setAttribute('transform', `translate(${px}, ${py})`);

  // 已走過路線（深色實線），當完成一圈進入新的一圈時 currentKm 歸零，路線自動重置為起點
  const passedPoints = JAPAN_ROUTE.slice(0, currentStopIdx + 1).map(s => `${s.x},${s.y}`);
  if (currentKm > currStop.km) {
    passedPoints.push(`${px},${py}`);
  }
  document.getElementById('map-progress-line').setAttribute('points', passedPoints.join(' '));

  let unlockedCount = 0;
  const flagsGroup = document.getElementById('map-flags-group');
  let flagsHtml = '';

  JAPAN_ROUTE.forEach((stop, idx) => {
    const isUnlocked = Boolean(unlockedMilestones[`loop${loop}_${stop.id}`]);
    if (isUnlocked) unlockedCount++;
    // 0 km 起點東京站及本圈已走過的里程碑（排除終點未達標時）
    const isPassedThisLoop = (stop.id === 'tokyo_start' || (isUnlocked && currentKm >= stop.km)) && !(stop.id === 'tokyo_goal' && currentKm < 3000);
    const circle = document.getElementById(`node-${stop.id}`);
    if (circle) {
      circle.setAttribute('fill', isPassedThisLoop ? '#e06d53' : '#bce2e8');
      circle.setAttribute('r', isPassedThisLoop ? '4.5' : '4');
    }
    if (isPassedThisLoop) {
      const offsetX = stop.id === 'tokyo_start' ? 5 : 0;
      flagsHtml += `
        <g transform="translate(${stop.x + offsetX}, ${stop.y})" pointer-events="none">
          <line x1="0" y1="0" x2="0" y2="-16" stroke="#2b4159" stroke-width="1.8" stroke-linecap="round"/>
          <path d="M0,-16 L12,-12.5 L0,-9 Z" fill="#e06d53" stroke="#2b4159" stroke-width="1.2" stroke-linejoin="round"/>
        </g>
      `;
    }
  });
  if (flagsGroup) flagsGroup.innerHTML = flagsHtml;
  document.getElementById('travel-unlocked-count').textContent = unlockedCount;

  const currKey = `loop${loop}_${currStop.id}`;
  const currRecord = unlockedMilestones[currKey];
  document.getElementById('current-milestone-thumb').innerHTML =
    renderMilestoneCoverContent(currStop, currRecord ? currRecord.customPhoto : '', {
      isCompactThumb: true,
      showUploadBtn: false
    });
  document.getElementById('current-milestone-title').textContent = currStop.name;
}

function renderMilestonesAlbum() {
  const { loop, unlockedMilestones } = appState.travel;
  const album = document.getElementById('milestones-album');
  album.innerHTML = JAPAN_ROUTE.map(stop => {
    const key = `loop${loop}_${stop.id}`;
    const record = unlockedMilestones[key];
    if (!record) {
      return `
        <div style="background-color: var(--bg-tint); border-color: var(--usumizuiro);" class="border rounded-xl p-3 flex items-center justify-between opacity-70">
          <div class="flex items-center gap-3">
            <div style="background-color: var(--usumizuiro);" class="w-12 h-12 rounded-lg flex items-center justify-center font-bold text-xs">🔒</div>
            <div>
              <div class="font-bold text-sm">${stop.name}</div>
              <div class="text-xs text-slate-500">解鎖門檻：${stop.km} km</div>
            </div>
          </div>
        </div>
      `;
    }
    return `
      <div style="border-color: var(--mizuiro); background-color: var(--bg-tint);" class="border-2 rounded-2xl overflow-hidden shadow-sm hover:shadow-md hover:border-[#6894c8] transition">
        <div id="album-cover-${stop.id}" class="h-36 w-full relative">
          ${renderMilestoneCoverContent(stop, record.customPhoto, {
            isCompactThumb: false,
            showUploadBtn: true,
            milestoneKey: key
          })}
        </div>
        <div onclick="openTravelGuideModal('${stop.id}', '${escapeHtml(stop.name)}')" class="p-3 bg-white space-y-1 cursor-pointer">
          <div class="flex items-center justify-between gap-2">
            <span class="inline-flex items-center gap-1.5 text-xs font-bold tabular-nums" style="color: var(--misorairo);">
              <svg viewBox="0 0 24 24" class="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
              <span>${record.unlockedAt}</span>
              <span class="opacity-45">·</span>
              <span>${stop.km} km</span>
            </span>
          </div>
          <p class="text-xs text-slate-500">${stop.desc}</p>
        </div>
      </div>
    `;
  }).join('');
}

function generatePostcardSVG(stop, customPhotoBase64, isCompactThumb) {
  if (customPhotoBase64) {
    return `<img src="${customPhotoBase64}" alt="${stop.name}" class="w-full h-full object-cover">`;
  }
  const [c1, c2] = stop.colors || ['#6894c8', '#bce2e8'];
  let landmarkLayer = '';

  switch (stop.scene) {
    case 'tokyo_tower':
      landmarkLayer = `
        <rect x="0" y="125" width="400" height="35" fill="#1e293b" opacity="0.55" />
        <rect x="40" y="95" width="22" height="35" fill="#334155" />
        <rect x="70" y="80" width="28" height="50" fill="#1e293b" />
        <rect x="115" y="102" width="24" height="28" fill="#334155" />
        <polygon points="210,128 228,45 234,45 252,128" fill="#ef4444" stroke="#ffffff" stroke-width="1.5" />
        <line x1="231" y1="22" x2="231" y2="45" stroke="#ffffff" stroke-width="2.5" />
        <rect x="220" y="72" width="22" height="5" fill="#ffffff" />
        <rect x="215" y="98" width="32" height="6" fill="#ffffff" />
        <polygon points="315,128 322,35 326,35 333,128" fill="#e2e8f0" />
        <line x1="324" y1="12" x2="324" y2="35" stroke="#ffffff" stroke-width="2" />
        <ellipse cx="324" cy="60" rx="10" ry="3" fill="#89c3eb" />
      `;
      break;
    case 'fuji':
      landmarkLayer = `
        <rect x="0" y="110" width="400" height="50" fill="#2b4159" opacity="0.4" />
        <polygon points="115,110 215,32 245,32 345,110" fill="#2b4159" />
        <polygon points="184,56 215,32 245,32 276,56 258,64 244,54 230,66 216,54 202,64" fill="#ffffff" />
        <polygon points="150,110 218,155 242,155 310,110" fill="#ffffff" opacity="0.3" />
        <path d="M40,122 Q80,118 120,122 M290,128 Q330,124 370,128" stroke="#ffffff" stroke-width="1.5" opacity="0.6" fill="none" />
      `;
      break;
    case 'sea_torii':
      landmarkLayer = `
        <rect x="0" y="108" width="400" height="52" fill="#527db0" opacity="0.45" />
        <path d="M0,118 Q50,112 100,118 T200,118 T300,118 T400,118" stroke="#ffffff" stroke-width="2" opacity="0.7" fill="none" />
        <rect x="205" y="52" width="9" height="68" fill="#dc2626" />
        <rect x="266" y="52" width="9" height="68" fill="#dc2626" />
        <path d="M185,46 Q240,54 295,46 L292,55 Q240,61 188,55 Z" fill="#b91c1c" />
        <rect x="195" y="68" width="90" height="6" fill="#dc2626" />
        <rect x="236" y="54" width="8" height="14" fill="#1e293b" />
      `;
      break;
    case 'torii_gate':
      landmarkLayer = `
        <rect x="0" y="122" width="400" height="38" fill="#2b4159" opacity="0.35" />
        <rect x="190" y="45" width="11" height="80" fill="#dc2626" />
        <rect x="279" y="45" width="11" height="80" fill="#dc2626" />
        <path d="M170,38 Q240,48 310,38 L306,48 Q240,56 174,48 Z" fill="#991b1b" />
        <rect x="180" y="64" width="120" height="7" fill="#dc2626" />
        <rect x="135" y="95" width="10" height="30" fill="#e2e8f0" />
        <polygon points="128,95 140,84 152,95" fill="#94a3b8" />
        <rect x="136" y="88" width="8" height="7" fill="#fef08a" />
      `;
      break;
    case 'castle':
      landmarkLayer = `
        <polygon points="165,135 182,102 298,102 315,135" fill="#475569" />
        <rect x="192" y="82" width="96" height="20" fill="#ffffff" />
        <polygon points="178,84 240,68 302,84" fill="#2b4159" />
        <rect x="206" y="62" width="68" height="16" fill="#ffffff" />
        <polygon points="194,64 240,50 286,64" fill="#2b4159" />
        <rect x="220" y="43" width="40" height="14" fill="#ffffff" />
        <polygon points="210,45 240,30 270,45" fill="#2b4159" />
        <path d="M222,33 L225,24 L229,33 M258,33 L255,24 L251,33" stroke="#facc15" stroke-width="2.5" fill="none" />
      `;
      break;
    case 'pagoda':
      landmarkLayer = `
        <rect x="0" y="128" width="400" height="32" fill="#2b4159" opacity="0.3" />
        <rect x="228" y="38" width="24" height="92" fill="#b91c1c" />
        <polygon points="200,115 240,104 280,115" fill="#2b4159" />
        <polygon points="205,98 240,87 275,98" fill="#2b4159" />
        <polygon points="210,81 240,70 270,81" fill="#2b4159" />
        <polygon points="215,64 240,53 265,64" fill="#2b4159" />
        <polygon points="220,47 240,36 260,47" fill="#2b4159" />
        <line x1="240" y1="15" x2="240" y2="38" stroke="#facc15" stroke-width="2.5" />
      `;
      break;
    case 'gassho':
      landmarkLayer = `
        <rect x="0" y="124" width="400" height="36" fill="#2b4159" opacity="0.35" />
        <polygon points="175,124 235,45 295,124" fill="#78350f" stroke="#fef3c7" stroke-width="2" />
        <polygon points="195,124 235,70 275,124" fill="#fef3c7" />
        <rect x="222" y="92" width="10" height="10" fill="#451a03" />
        <rect x="238" y="92" width="10" height="10" fill="#451a03" />
        <polygon points="95,124 130,78 165,124" fill="#92400e" />
      `;
      break;
    case 'onsen':
      landmarkLayer = `
        <rect x="0" y="122" width="400" height="38" fill="#2b4159" opacity="0.35" />
        <rect x="175" y="75" width="130" height="48" fill="#78350f" />
        <polygon points="162,76 240,48 318,76" fill="#2b4159" />
        <rect x="195" y="88" width="22" height="18" fill="#fef08a" />
        <rect x="230" y="88" width="22" height="18" fill="#fef08a" />
        <rect x="265" y="88" width="22" height="18" fill="#fef08a" />
        <path d="M115,105 Q108,92 115,80 M130,105 Q123,92 130,80 M145,105 Q138,92 145,80" stroke="#ffffff" stroke-width="3" stroke-linecap="round" fill="none" />
        <ellipse cx="130" cy="114" rx="28" ry="8" fill="#bce2e8" opacity="0.85" />
      `;
      break;
    case 'volcano':
      landmarkLayer = `
        <rect x="0" y="118" width="400" height="42" fill="#2b4159" opacity="0.45" />
        <polygon points="120,118 225,52 255,52 360,118" fill="#334155" />
        <circle cx="240" cy="40" r="12" fill="#ffffff" opacity="0.85" />
        <circle cx="255" cy="30" r="16" fill="#e2e8f0" opacity="0.75" />
        <circle cx="275" cy="24" r="14" fill="#cbd5e1" opacity="0.6" />
      `;
      break;
    case 'okinawa':
      landmarkLayer = `
        <rect x="0" y="118" width="400" height="42" fill="#89c3eb" opacity="0.7" />
        <rect x="195" y="65" width="8" height="54" fill="#dc2626" />
        <rect x="277" y="65" width="8" height="54" fill="#dc2626" />
        <polygon points="175,66 240,46 305,66" fill="#b91c1c" />
        <polygon points="185,53 240,38 295,53" fill="#991b1b" />
        <rect x="224" y="64" width="32" height="10" fill="#fef08a" />
        <path d="M125,118 Q130,85 120,62" stroke="#78350f" stroke-width="5" fill="none" />
        <path d="M120,62 Q95,55 88,72 M120,62 Q105,42 125,38 M120,62 Q145,50 152,68" stroke="#16a34a" stroke-width="4" fill="none" />
      `;
      break;
    case 'lighthouse':
      landmarkLayer = `
        <rect x="0" y="118" width="400" height="42" fill="#527db0" opacity="0.45" />
        <polygon points="210,125 235,88 330,88 360,125" fill="#475569" />
        <polygon points="265,88 271,36 283,36 289,88" fill="#ffffff" />
        <rect x="271" y="28" width="12" height="8" fill="#ef4444" />
        <polygon points="271,32 130,15 130,52" fill="#fef08a" opacity="0.4" />
      `;
      break;
    case 'bridge':
      landmarkLayer = `
        <rect x="0" y="108" width="400" height="52" fill="#527db0" opacity="0.5" />
        <rect x="155" y="45" width="7" height="75" fill="#ffffff" />
        <rect x="295" y="45" width="7" height="75" fill="#ffffff" />
        <line x1="60" y1="95" x2="380" y2="95" stroke="#ffffff" stroke-width="4" />
        <path d="M90,95 Q158,48 228,92 Q298,48 365,95" stroke="#ffffff" stroke-width="1.8" fill="none" />
      `;
      break;
    case 'waterfall':
      landmarkLayer = `
        <polygon points="120,160 175,35 285,35 340,160" fill="#2b4159" opacity="0.6" />
        <rect x="218" y="38" width="24" height="105" fill="#e0f2fe" />
        <line x1="224" y1="42" x2="224" y2="140" stroke="#ffffff" stroke-width="2" stroke-dasharray="6 4" />
        <line x1="236" y1="45" x2="236" y2="142" stroke="#ffffff" stroke-width="2" stroke-dasharray="8 4" />
        <ellipse cx="230" cy="144" rx="34" ry="8" fill="#ffffff" opacity="0.75" />
      `;
      break;
    case 'hokkaido':
      landmarkLayer = `
        <rect x="0" y="125" width="400" height="35" fill="#ffffff" opacity="0.85" />
        <rect x="200" y="72" width="80" height="53" fill="#ffffff" />
        <polygon points="192,72 240,48 288,72" fill="#dc2626" />
        <rect x="230" y="32" width="20" height="22" fill="#ffffff" />
        <polygon points="227,32 240,18 253,32" fill="#dc2626" />
        <circle cx="240" cy="42" r="6" fill="#2b4159" />
        <polygon points="135,125 150,75 165,125" fill="#2b4159" />
        <polygon points="310,125 325,80 340,125" fill="#2b4159" />
      `;
      break;
    case 'yokohama':
      landmarkLayer = `
        <rect x="0" y="122" width="400" height="38" fill="#2b4159" opacity="0.45" />
        <circle cx="255" cy="75" r="38" fill="none" stroke="#ffffff" stroke-width="3" />
        <circle cx="255" cy="75" r="26" fill="none" stroke="#bce2e8" stroke-width="1.5" />
        <polygon points="232,122 255,75 278,122" fill="none" stroke="#ffffff" stroke-width="2.5" />
        <path d="M170,122 L170,52 Q205,82 195,122 Z" fill="#ffffff" opacity="0.9" />
      `;
      break;
    case 'kobe_tower':
      landmarkLayer = `
        <rect x="0" y="124" width="400" height="36" fill="#2b4159" opacity="0.45" />
        <path d="M225,124 Q236,75 228,32 L252,32 Q244,75 255,124 Z" fill="#ef4444" stroke="#ffffff" stroke-width="1.5" />
        <rect x="224" y="25" width="32" height="8" rx="2" fill="#ffffff" />
        <line x1="240" y1="12" x2="240" y2="25" stroke="#ffffff" stroke-width="2" />
      `;
      break;
    default:
      landmarkLayer = `
        <path d="M0,160 L110,72 L210,160 Z" fill="#2b4159" opacity="0.2" />
        <path d="M160,160 L275,55 L400,160 Z" fill="#2b4159" opacity="0.3" />
        <circle cx="135" cy="68" r="14" fill="#ffffff" opacity="0.6" />
        <circle cx="152" cy="74" r="11" fill="#bce2e8" opacity="0.7" />
      `;
  }

  const textOverlay = isCompactThumb ? '' : `
    <rect x="0" y="118" width="400" height="42" fill="#2b4159" opacity="0.4" />
    <text x="16" y="145" fill="#ffffff" font-weight="bold" font-size="16" style="text-shadow: 0 2px 4px rgba(0,0,0,0.5);">
      ${stop.name}
    </text>
    <text x="16" y="26" fill="#ffffff" font-weight="bold" font-size="10" opacity="0.95" style="text-shadow: 0 1px 2px rgba(0,0,0,0.35);">
      JAPAN MILESTONE • ${stop.km} KM
    </text>
  `;

  return `
    <svg viewBox="0 0 400 160" preserveAspectRatio="xMidYMid slice" class="w-full h-full block preserve-3d">
      <defs>
        <linearGradient id="grad-${stop.id}-${isCompactThumb ? 't' : 'f'}" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="${c1}" />
          <stop offset="100%" stop-color="${c2}" />
        </linearGradient>
      </defs>
      <rect width="400" height="160" fill="url(#grad-${stop.id}-${isCompactThumb ? 't' : 'f'})" />
      <circle cx="345" cy="38" r="20" fill="#ffffff" opacity="0.45" />
      ${landmarkLayer}
      ${textOverlay}
    </svg>
  `;
}

function handleCustomPhotoUpload(event, milestoneKey, stopId) {
  const file = event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = function (e) {
    const img = new Image();
    img.onload = function () {
      const canvas = document.createElement('canvas');
      const maxW = 480;
      const scale = Math.min(1, maxW / img.width);
      canvas.width = img.width * scale;
      canvas.height = img.height * scale;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

      const compressedBase64 = canvas.toDataURL('image/jpeg', 0.65);
      appState.travel.unlockedMilestones[milestoneKey].customPhoto = compressedBase64;
      const resolvedStopId = stopId || milestoneKey.replace(/^loop\d+_/, '');
      const stop = JAPAN_ROUTE.find(s => s.id === resolvedStopId);
      if (stop) {
        const slides = getStopImageSlides(stop, compressedBase64);
        travelSlideIndexMap[getTravelSlideKey(stop.id)] = slides.length - 1;
      }
      updateTravelUI();
      renderMilestonesAlbum();
      callGasPost({ action: 'saveTravel', travel: appState.travel });
    };
    img.src = e.target.result;
  };
  reader.readAsDataURL(file);
}

