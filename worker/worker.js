/**
 * Cloudflare Worker: jp-flashcard-api (https://api.momistabi.com)
 * Bindings:
 *   - DB (D1Database): jp-flashcard-db
 *   - ASSETS (R2Bucket): jp-flashcard-assets
 *   - PUBLIC_ASSETS_BASE (string): https://img.momistabi.com
 *   - API_TOKEN (secret): 個人存取金鑰
 */

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-API-Token",
  "Access-Control-Max-Age": "86400",
};

function jsonOk(data, status = 200) {
  return new Response(JSON.stringify({ status: "success", data }), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      ...CORS_HEADERS,
    },
  });
}

function jsonErr(message, status = 400) {
  return new Response(JSON.stringify({ status: "error", message }), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      ...CORS_HEADERS,
    },
  });
}

function timingSafeEqual(a, b) {
  const sa = String(a || "");
  const sb = String(b || "");
  if (sa.length !== sb.length || sa.length === 0) return false;
  let diff = 0;
  for (let i = 0; i < sa.length; i++) {
    diff |= sa.charCodeAt(i) ^ sb.charCodeAt(i);
  }
  return diff === 0;
}

function isAuthorized(request, env, url) {
  const expected = env.API_TOKEN;
  if (!expected) return true;
  const auth = request.headers.get("Authorization") || "";
  const bearer = auth.startsWith("Bearer ") ? auth.slice(7).trim() : "";
  const headerToken = request.headers.get("X-API-Token") || "";
  const queryToken = url.searchParams.get("token") || "";
  const candidate = bearer || headerToken || queryToken;
  return timingSafeEqual(candidate, expected);
}

function safeJsonParse(raw, fallback) {
  try {
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function sheetObjectKey(sheetName) {
  return `jp-data/sheets/${encodeURIComponent(String(sheetName || "").trim())}.json`;
}

function textFolderObjectKey(folderId) {
  return `jp-data/texts/${encodeURIComponent(String(folderId || "").trim())}.json`;
}

async function readR2Json(env, key, fallback = null) {
  const obj = await env.ASSETS.get(key);
  if (!obj) return fallback;
  try {
    return await obj.json();
  } catch {
    return fallback;
  }
}

async function writeR2Json(env, key, payload, cacheControl = "public, max-age=60") {
  await env.ASSETS.put(key, JSON.stringify(payload), {
    httpMetadata: {
      contentType: "application/json; charset=utf-8",
      cacheControl,
    },
  });
}

async function maybeUploadCustomPhoto(env, milestoneKey, photoVal) {
  const val = String(photoVal || "").trim();
  if (!val || !val.startsWith("data:image/")) return val;
  const match = val.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
  if (!match) return "";
  const mime = match[1];
  const ext = mime.includes("png") ? "png" : mime.includes("webp") ? "webp" : "jpg";
  const binStr = atob(match[2]);
  const bytes = new Uint8Array(binStr.length);
  for (let i = 0; i < binStr.length; i++) bytes[i] = binStr.charCodeAt(i);
  const key = `user-photos/${encodeURIComponent(milestoneKey)}.${ext}`;
  await env.ASSETS.put(key, bytes, {
    httpMetadata: {
      contentType: mime,
      cacheControl: "public, max-age=31536000",
    },
  });
  const base = String(env.PUBLIC_ASSETS_BASE || "https://img.momistabi.com").replace(/\/$/, "");
  return `${base}/${key}?t=${Date.now()}`;
}

async function fetchAllConfigs(env) {
  const { results } = await env.DB.prepare(
    `SELECT topic_id, topic_name, sheet_name, question_col, question_hint_col,
            hint_cols_json, answer_cols_json
     FROM configs ORDER BY sort_order ASC, rowid ASC`
  ).all();

  return (results || []).map((r) => ({
    Topic_ID: r.topic_id,
    Topic_Name: r.topic_name,
    Sheet_Name: r.sheet_name,
    Question_Col: r.question_col || "",
    Question_Hint_Col: r.question_hint_col || "",
    Hint_Cols_JSON: safeJsonParse(r.hint_cols_json, []),
    Answer_Cols_JSON: safeJsonParse(r.answer_cols_json, []),
  }));
}

async function fetchAllRevisions(env) {
  const { results } = await env.DB.prepare(
    `SELECT rev_id, card_id, sheet_name, row_index, col_b_data
     FROM revisions ORDER BY rowid DESC`
  ).all();

  return (results || []).map((r) => ({
    Rev_ID: r.rev_id,
    Card_ID: r.card_id || "",
    Sheet_Name: r.sheet_name,
    Row_Index: r.row_index,
    Col_B_Data: r.col_b_data || "",
  }));
}

async function fetchInitData(env) {
  const [configs, progRes, revisions, travelRow, msRes] = await Promise.all([
    fetchAllConfigs(env),
    env.DB.prepare(
      `SELECT card_id, practice_count, correct_count, wrong_count, bulb_count FROM card_progress`
    ).all(),
    fetchAllRevisions(env),
    env.DB.prepare(
      `SELECT character, loop, current_km, last_topic_id, last_card_id, extra_json
       FROM travel_state WHERE id = 1`
    ).first(),
    env.DB.prepare(
      `SELECT milestone_key, unlocked_at, custom_photo_url FROM travel_milestones`
    ).all(),
  ]);

  const progress = {};
  for (const p of progRes.results || []) {
    const correctCount = Number(p.correct_count) || 0;
    const wrongCount = Number(p.wrong_count) || 0;
    const practiceCount = Math.max(Number(p.practice_count) || 0, correctCount + wrongCount);
    progress[p.card_id] = {
      practiceCount,
      correctCount,
      wrongCount,
      bulbCount: Number(p.bulb_count) || 0,
    };
  }

  const unlockedMilestones = {};
  for (const m of msRes.results || []) {
    unlockedMilestones[m.milestone_key] = {
      unlockedAt: m.unlocked_at || "",
      customPhoto: m.custom_photo_url || "",
    };
  }

  const extra = safeJsonParse(travelRow?.extra_json, {});
  const travel = {
    character: travelRow?.character || "moomin",
    loop: Number(travelRow?.loop) || 1,
    currentKm: Number(travelRow?.current_km) || 0,
    lastTopicId: travelRow?.last_topic_id || null,
    lastCardId: travelRow?.last_card_id || null,
    topicProgress: extra.topicProgress || {},
    topicFilters: extra.topicFilters || {},
    topicQuestionHints: extra.topicQuestionHints || {},
    guidePassCounts: extra.guidePassCounts || {},
    guidePassMarkers: extra.guidePassMarkers || {},
    unlockedMilestones,
  };

  return { configs, progress, revisions, travel };
}

async function saveTravelState(env, travel) {
  if (!travel || typeof travel !== "object") return { ok: true };
  const extra = {
    topicProgress: travel.topicProgress || {},
    topicFilters: travel.topicFilters || {},
    topicQuestionHints: travel.topicQuestionHints || {},
    guidePassCounts: travel.guidePassCounts || {},
    guidePassMarkers: travel.guidePassMarkers || {},
  };

  await env.DB.prepare(
    `INSERT INTO travel_state (id, character, loop, current_km, last_topic_id, last_card_id, extra_json, updated_at)
     VALUES (1, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
     ON CONFLICT(id) DO UPDATE SET
       character = excluded.character,
       loop = excluded.loop,
       current_km = excluded.current_km,
       last_topic_id = excluded.last_topic_id,
       last_card_id = excluded.last_card_id,
       extra_json = excluded.extra_json,
       updated_at = CURRENT_TIMESTAMP`
  )
    .bind(
      String(travel.character || "moomin"),
      Number(travel.loop) || 1,
      Number(travel.currentKm) || 0,
      travel.lastTopicId ? String(travel.lastTopicId) : "",
      travel.lastCardId ? String(travel.lastCardId) : "",
      JSON.stringify(extra)
    )
    .run();

  const milestones = travel.unlockedMilestones;
  if (milestones && typeof milestones === "object") {
    const entries = Object.entries(milestones);
    const stmts = [];
    for (const [mKey, rec] of entries) {
      if (!rec || typeof rec !== "object") continue;
      const photoUrl = await maybeUploadCustomPhoto(env, mKey, rec.customPhoto || "");
      stmts.push(
        env.DB.prepare(
          `INSERT INTO travel_milestones (milestone_key, unlocked_at, custom_photo_url, updated_at)
           VALUES (?, ?, ?, CURRENT_TIMESTAMP)
           ON CONFLICT(milestone_key) DO UPDATE SET
             unlocked_at = excluded.unlocked_at,
             custom_photo_url = excluded.custom_photo_url,
             updated_at = CURRENT_TIMESTAMP`
        ).bind(mKey, String(rec.unlockedAt || ""), photoUrl)
      );
    }
    for (let i = 0; i < stmts.length; i += 50) {
      await env.DB.batch(stmts.slice(i, i + 50));
    }
  }
  return { ok: true };
}

async function handleSaveOrUpdateConfig(env, cfg, isUpdate) {
  const isText = cfg.sourceType === "text" || cfg.sheetName === "__TEXT__";
  const topicId = isUpdate && cfg.topicId
    ? String(cfg.topicId)
    : `T_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const topicName = String(cfg.topicName || cfg.Topic_Name || "").trim();
  const sheetName = isText ? "__TEXT__" : String(cfg.sheetName || cfg.Sheet_Name || "").trim();
  const questionCol = isText ? "" : String(cfg.questionCol || cfg.Question_Col || "");
  const questionHintCol = isText ? "" : String(cfg.questionHintCol || cfg.Question_Hint_Col || "");
  const hintColsJson = isText
    ? JSON.stringify({
        sourceType: "text",
        folderId: String(cfg.folderId || ""),
        folderName: String(cfg.folderName || ""),
        categories: Array.isArray(cfg.categories) ? cfg.categories : [],
        articleIds: Array.isArray(cfg.articleIds) ? cfg.articleIds : [],
      })
    : JSON.stringify(Array.isArray(cfg.hintCols) ? cfg.hintCols : []);
  const answerColsJson = isText
    ? "[]"
    : JSON.stringify(Array.isArray(cfg.answerCols) ? cfg.answerCols : []);

  await env.DB.prepare(
    `INSERT INTO configs (topic_id, topic_name, sheet_name, question_col, question_hint_col, hint_cols_json, answer_cols_json, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
     ON CONFLICT(topic_id) DO UPDATE SET
       topic_name = excluded.topic_name,
       sheet_name = excluded.sheet_name,
       question_col = excluded.question_col,
       question_hint_col = excluded.question_hint_col,
       hint_cols_json = excluded.hint_cols_json,
       answer_cols_json = excluded.answer_cols_json,
       updated_at = CURRENT_TIMESTAMP`
  )
    .bind(topicId, topicName, sheetName, questionCol, questionHintCol, hintColsJson, answerColsJson)
    .run();

  return fetchAllConfigs(env);
}

async function handleImportInitData(env, data) {
  const configs = Array.isArray(data.configs) ? data.configs : [];
  const progress = data.progress && typeof data.progress === "object" ? data.progress : {};
  const revisions = Array.isArray(data.revisions) ? data.revisions : [];
  const travel = data.travel && typeof data.travel === "object" ? data.travel : null;

  const configStmts = configs.map((c, idx) =>
    env.DB.prepare(
      `INSERT INTO configs (topic_id, topic_name, sheet_name, question_col, question_hint_col, hint_cols_json, answer_cols_json, sort_order, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
       ON CONFLICT(topic_id) DO UPDATE SET
         topic_name = excluded.topic_name,
         sheet_name = excluded.sheet_name,
         question_col = excluded.question_col,
         question_hint_col = excluded.question_hint_col,
         hint_cols_json = excluded.hint_cols_json,
         answer_cols_json = excluded.answer_cols_json,
         sort_order = excluded.sort_order,
         updated_at = CURRENT_TIMESTAMP`
    ).bind(
      String(c.Topic_ID || `T_${idx}`),
      String(c.Topic_Name || ""),
      String(c.Sheet_Name || ""),
      String(c.Question_Col || ""),
      String(c.Question_Hint_Col || ""),
      JSON.stringify(c.Hint_Cols_JSON ?? []),
      JSON.stringify(c.Answer_Cols_JSON ?? []),
      idx
    )
  );
  for (let i = 0; i < configStmts.length; i += 50) {
    await env.DB.batch(configStmts.slice(i, i + 50));
  }

  const progEntries = Object.entries(progress);
  const progStmts = progEntries.map(([cardId, p]) =>
    env.DB.prepare(
      `INSERT INTO card_progress (card_id, practice_count, correct_count, wrong_count, bulb_count, updated_at)
       VALUES (?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
       ON CONFLICT(card_id) DO UPDATE SET
         practice_count = excluded.practice_count,
         correct_count = excluded.correct_count,
         wrong_count = excluded.wrong_count,
         bulb_count = excluded.bulb_count,
         updated_at = CURRENT_TIMESTAMP`
    ).bind(
      String(cardId),
      Number(p?.practiceCount) || 0,
      Number(p?.correctCount) || 0,
      Number(p?.wrongCount) || 0,
      Number(p?.bulbCount) || 0
    )
  );
  for (let i = 0; i < progStmts.length; i += 100) {
    await env.DB.batch(progStmts.slice(i, i + 100));
  }

  const revStmts = revisions.map((r, idx) =>
    env.DB.prepare(
      `INSERT INTO revisions (rev_id, card_id, sheet_name, row_index, col_b_data)
       VALUES (?, ?, ?, ?, ?)
       ON CONFLICT(rev_id) DO UPDATE SET
         col_b_data = excluded.col_b_data`
    ).bind(
      String(r.Rev_ID || `REV_${Date.now()}_${idx}`),
      String(r.Card_ID || ""),
      String(r.Sheet_Name || ""),
      String(r.Row_Index || ""),
      String(r.Col_B_Data || "")
    )
  );
  for (let i = 0; i < revStmts.length; i += 50) {
    await env.DB.batch(revStmts.slice(i, i + 50));
  }

  if (travel) {
    await saveTravelState(env, travel);
  }

  return {
    importedConfigs: configs.length,
    importedProgress: progEntries.length,
    importedRevisions: revisions.length,
    importedTravel: Boolean(travel),
  };
}

async function handlePublishContent(env, payload) {
  const now = new Date().toISOString();
  const manifest = (await readR2Json(env, "jp-data/manifest.json", {})) || {};
  manifest.updatedAt = now;

  let publishedSheets = 0;
  let publishedTexts = 0;

  if (Array.isArray(payload.sheets)) {
    const names = [];
    for (const s of payload.sheets) {
      if (!s || !s.sheetName) continue;
      names.push(String(s.sheetName));
      await writeR2Json(env, sheetObjectKey(s.sheetName), {
        sheetName: String(s.sheetName),
        headers: Array.isArray(s.headers) ? s.headers : [],
        cards: Array.isArray(s.cards) ? s.cards : [],
        updatedAt: now,
      });
      publishedSheets++;
    }
    if (Array.isArray(payload.sheetNames) && payload.sheetNames.length > 0) {
      await writeR2Json(env, "jp-data/sheets-index.json", payload.sheetNames);
    } else if (names.length > 0) {
      await writeR2Json(env, "jp-data/sheets-index.json", names);
    }
    manifest.sheetsVersion = now;
  }

  if (Array.isArray(payload.textSubfolders)) {
    await writeR2Json(env, "jp-data/texts-index.json", payload.textSubfolders);
    manifest.textsVersion = now;
  }

  if (Array.isArray(payload.textFolders)) {
    for (const f of payload.textFolders) {
      if (!f || !f.folderId) continue;
      await writeR2Json(env, textFolderObjectKey(f.folderId), {
        folderId: String(f.folderId),
        articles: Array.isArray(f.articles) ? f.articles : [],
        cards: Array.isArray(f.cards) ? f.cards : [],
        updatedAt: now,
      });
      publishedTexts++;
    }
    manifest.textsVersion = now;
  }

  await writeR2Json(env, "jp-data/manifest.json", manifest, "public, max-age=15");
  return { publishedSheets, publishedTexts, updatedAt: now };
}

export default {
  async fetch(request, env) {
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }

    const url = new URL(request.url);
    if (url.pathname === "/health" || url.pathname === "/") {
      return jsonOk({ service: "jp-flashcard-api", ok: true, time: new Date().toISOString() });
    }

    if (!isAuthorized(request, env, url)) {
      return jsonErr("未授權：請確認個人同步金鑰（API Token）是否正確", 401);
    }

    try {
      if (request.method === "GET") {
        const action = url.searchParams.get("action") || "";
        switch (action) {
          case "getInitData":
            return jsonOk(await fetchInitData(env));
          case "getDataManifest":
            return jsonOk(await readR2Json(env, "jp-data/manifest.json", { updatedAt: "" }));
          case "getSheets":
            return jsonOk(await readR2Json(env, "jp-data/sheets-index.json", []));
          case "getCards": {
            const sheetName = url.searchParams.get("sheetName") || "";
            if (!sheetName) return jsonErr("缺少 sheetName 參數", 400);
            const data = await readR2Json(env, sheetObjectKey(sheetName), null);
            if (!data) return jsonErr(`尚未發布工作表「${sheetName}」，請先執行同步題庫`, 404);
            return jsonOk(data);
          }
          case "getTextSubfolders":
            return jsonOk(await readR2Json(env, "jp-data/texts-index.json", []));
          case "getArticleLibrary":
          case "getTextCards": {
            const folderId = url.searchParams.get("folderId") || "";
            if (!folderId) return jsonErr("缺少 folderId 參數", 400);
            const data = await readR2Json(env, textFolderObjectKey(folderId), null);
            if (!data) return jsonErr(`尚未發布文本資料夾（${folderId}），請先執行同步題庫`, 404);
            return jsonOk(data);
          }
          default:
            return jsonErr(`未知的 GET action: ${action}`, 400);
        }
      }

      if (request.method === "POST") {
        const payload = await request.json();
        const action = String(payload?.action || "");

        switch (action) {
          case "saveConfig":
            return jsonOk(await handleSaveOrUpdateConfig(env, payload.config || {}, false));
          case "updateConfig":
            return jsonOk(await handleSaveOrUpdateConfig(env, payload.config || {}, true));
          case "deleteConfigs": {
            const ids = Array.isArray(payload.topicIds) ? payload.topicIds : [];
            if (ids.length > 0) {
              const stmts = ids.map((id) =>
                env.DB.prepare(`DELETE FROM configs WHERE topic_id = ?`).bind(String(id))
              );
              await env.DB.batch(stmts);
            }
            return jsonOk(await fetchAllConfigs(env));
          }
          case "updateProgress": {
            const rec = payload.record || {};
            const cardId = String(rec.cardId || "");
            if (!cardId) return jsonErr("缺少 cardId", 400);
            const isCorrect = Boolean(rec.isCorrect);
            await env.DB.prepare(
              `INSERT INTO card_progress (card_id, practice_count, correct_count, wrong_count, bulb_count, last_result, updated_at)
               VALUES (?, 1, ?, ?, 0, ?, CURRENT_TIMESTAMP)
               ON CONFLICT(card_id) DO UPDATE SET
                 practice_count = practice_count + 1,
                 correct_count = correct_count + ?,
                 wrong_count = wrong_count + ?,
                 last_result = excluded.last_result,
                 updated_at = CURRENT_TIMESTAMP`
            )
              .bind(
                cardId,
                isCorrect ? 1 : 0,
                isCorrect ? 0 : 1,
                isCorrect ? "correct" : "wrong",
                isCorrect ? 1 : 0,
                isCorrect ? 0 : 1
              )
              .run();
            return jsonOk({ ok: true });
          }
          case "recordBulb": {
            const cardId = String(payload.cardId || "");
            if (!cardId) return jsonErr("缺少 cardId", 400);
            await env.DB.prepare(
              `INSERT INTO card_progress (card_id, practice_count, correct_count, wrong_count, bulb_count, updated_at)
               VALUES (?, 0, 0, 0, 1, CURRENT_TIMESTAMP)
               ON CONFLICT(card_id) DO UPDATE SET
                 bulb_count = bulb_count + 1,
                 updated_at = CURRENT_TIMESTAMP`
            )
              .bind(cardId)
              .run();
            return jsonOk({ ok: true });
          }
          case "clearProgress": {
            const ids = Array.isArray(payload.cardIds) ? payload.cardIds : [];
            const stmts = ids.map((id) =>
              env.DB.prepare(`DELETE FROM card_progress WHERE card_id = ?`).bind(String(id))
            );
            for (let i = 0; i < stmts.length; i += 100) {
              await env.DB.batch(stmts.slice(i, i + 100));
            }
            return jsonOk({ cleared: ids.length });
          }
          case "saveTravel":
            return jsonOk(await saveTravelState(env, payload.travel));
          case "addRevision": {
            const rev = payload.revision || {};
            const revId = `REV_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
            await env.DB.prepare(
              `INSERT INTO revisions (rev_id, card_id, sheet_name, row_index, col_b_data)
               VALUES (?, ?, ?, ?, ?)`
            )
              .bind(
                revId,
                String(rev.cardId || ""),
                String(rev.sheetName || ""),
                String(rev.rowIndex || ""),
                String(rev.colBData || "")
              )
              .run();
            return jsonOk(await fetchAllRevisions(env));
          }
          case "deleteRevisions": {
            const ids = Array.isArray(payload.revisionIds) ? payload.revisionIds : [];
            if (ids.length > 0) {
              const stmts = ids.map((id) =>
                env.DB.prepare(`DELETE FROM revisions WHERE rev_id = ?`).bind(String(id))
              );
              await env.DB.batch(stmts);
            }
            return jsonOk(await fetchAllRevisions(env));
          }
          case "importInitData":
            return jsonOk(await handleImportInitData(env, payload.data || {}));
          case "publishContent":
            return jsonOk(await handlePublishContent(env, payload));
          default:
            return jsonErr(`未知的 POST action: ${action}`, 400);
        }
      }

      return jsonErr("不支援的 HTTP 方法", 405);
    } catch (err) {
      console.error(JSON.stringify({ level: "error", message: String(err?.message || err) }));
      return jsonErr(String(err?.message || "伺服器內部錯誤"), 500);
    }
  },
};
