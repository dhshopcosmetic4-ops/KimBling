var TARGET_FILE_NAME = "Lamvideo";
var TARGET_TAB_NAME = "KhoCongThuc";
var KEO_TAB_NAME = "KeoTroLy";
var MAX_ITEMS = 600;
var MAX_UPGRADE_SLOTS = 30;

var BUCKET_CAPS = {
  hook_text: 200,   // Ngăn 1: hook_dna + scene_text_dna
  color_grade: 150, // Ngăn 2: color_grade_dna
  edit_recipe: 150, // Ngăn 3: edit_recipe + both (bao gồm tối đa 30 nâng cấp JSON)
  music_item: 100,  // Ngăn 4: music_item (Kho nhạc tủ)
  boss_taste: 1     // Ngăn 5: boss_taste (1 hồ sơ cố định)
};

function getSpreadsheet(overrideId) {
  if (overrideId && String(overrideId).trim() !== "") {
    return SpreadsheetApp.openById(String(overrideId).trim());
  }

  var active = SpreadsheetApp.getActiveSpreadsheet();
  if (active) return active;

  var props = PropertiesService.getScriptProperties();
  var savedId = props.getProperty("LAMVIDEO_SHEET_ID");
  if (savedId) {
    try {
      var fSaved = DriveApp.getFileById(savedId);
      if (!fSaved.isTrashed()) return SpreadsheetApp.openById(savedId);
    } catch (e) {}
  }

  var files = DriveApp.getFilesByName(TARGET_FILE_NAME);
  while (files.hasNext()) {
    var file = files.next();
    if (!file.isTrashed()) {
      props.setProperty("LAMVIDEO_SHEET_ID", file.getId());
      return SpreadsheetApp.openById(file.getId());
    }
  }

  var created = SpreadsheetApp.create(TARGET_FILE_NAME);
  props.setProperty("LAMVIDEO_SHEET_ID", created.getId());
  return created;
}

function getTargetSheet(overrideId) {
  var ss = getSpreadsheet(overrideId);
  var sheet = ss.getSheetByName(TARGET_TAB_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(TARGET_TAB_NAME);
  }
  if (sheet.getLastRow() === 0) {
    sheet.appendRow([
      "id",
      "createdAt",
      "type",
      "name",
      "category",
      "hookDnaJson",
      "scenePatternJson",
      "notes",
      "approved"
    ]);
  }
  return { ss: ss, sheet: sheet };
}

function getKeoSheet(overrideId) {
  var ss = getSpreadsheet(overrideId);
  var sheet = ss.getSheetByName(KEO_TAB_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(KEO_TAB_NAME);
  }
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(["key", "updatedAt", "jsonValue"]);
  }
  return { ss: ss, sheet: sheet };
}

function testKetNoi() {
  var res = getTargetSheet("");
  var keoRes = getKeoSheet("");
  Logger.log("Đã kết nối file: " + res.ss.getName() + " | Tab 1: " + res.sheet.getName() + " | Tab 2: " + keoRes.sheet.getName());
  Logger.log("Link Sheet: " + res.ss.getUrl());
}

function safeParseJson(str) {
  if (!str || typeof str !== "string") return null;
  try {
    return JSON.parse(str);
  } catch (err) {
    return null;
  }
}

function readKeoMemoryFromSheet(sheet) {
  var rows = sheet.getDataRange().getValues();
  var out = {};
  var partBuckets = {};
  var hasData = false;
  for (var i = 1; i < rows.length; i++) {
    var k = rows[i][0] ? String(rows[i][0]).trim() : "";
    if (!k) continue;
    var rawCell = rows[i][2] ? String(rows[i][2]) : "";
    var pm = k.match(/^(.+)__part_(\d+)$/);
    if (pm) {
      var baseK = pm[1];
      var idx = parseInt(pm[2], 10) || 0;
      if (!partBuckets[baseK]) partBuckets[baseK] = [];
      partBuckets[baseK][idx] = rawCell;
      hasData = true;
    } else {
      var val = rawCell ? safeParseJson(rawCell) : null;
      if (val !== null) {
        out[k] = val;
        hasData = true;
      }
    }
    if (rows[i][1]) out.updatedAt = String(rows[i][1]);
  }
  var pKeys = Object.keys(partBuckets);
  for (var j = 0; j < pKeys.length; j++) {
    var bk = pKeys[j];
    var joined = partBuckets[bk].join("");
    var parsed = safeParseJson(joined);
    if (parsed !== null) {
      out[bk] = parsed;
      hasData = true;
    }
  }
  if (out.bossTaste && out.bossTaste._appPatches) {
    if (!out.appPatches) out.appPatches = out.bossTaste._appPatches;
    delete out.bossTaste._appPatches;
  }
  return hasData ? out : null;
}

function writeKeoMemoryToSheet(sheet, dataObj) {
  var nowStr = (dataObj && dataObj.updatedAt) ? String(dataObj.updatedAt) : new Date().toISOString();
  var keys = [
    "bossTaste",
    "teachingRules",
    "pngStickerNotes",
    "lastTitlesPack",
    "recentReviewNotes",
    "installedSkills",
    "appPatches",
    "deletedPatchIds"
  ];
  var CHUNK_LIMIT = 38000;
  var rows = [["key", "updatedAt", "jsonValue"]];
  for (var i = 0; i < keys.length; i++) {
    var k = keys[i];
    if (!dataObj || dataObj[k] === undefined) continue;
    var valToWrite = dataObj[k];
    if (k === "bossTaste" && valToWrite && typeof valToWrite === "object") {
      valToWrite = JSON.parse(JSON.stringify(valToWrite));
      delete valToWrite._appPatches;
    }
    var str = JSON.stringify(valToWrite);
    if (str.length <= CHUNK_LIMIT) {
      rows.push([k, nowStr, str]);
    } else {
      var partIdx = 0;
      for (var pos = 0; pos < str.length; pos += CHUNK_LIMIT) {
        rows.push([k + "__part_" + partIdx, nowStr, str.slice(pos, pos + CHUNK_LIMIT)]);
        partIdx++;
      }
    }
  }
  var prevLast = sheet.getLastRow();
  sheet.getRange(1, 1, rows.length, 3).setValues(rows);
  if (prevLast > rows.length) {
    sheet.getRange(rows.length + 1, 1, prevLast - rows.length, 3).clearContent();
  }
}

// ===== GIẢI LINK FACEBOOK & KÉO FILE QUA SERVER GOOGLE (TRÁNH CHẶN MẠNG & CORS) =====
function cleanFbUrlStr(s) {
  if (!s) return "";
  var u = String(s)
    .replace(/\\u0025/gi, "%")
    .replace(/\\u0026/gi, "&")
    .replace(/\\u003C/gi, "<")
    .replace(/\\u003E/gi, ">")
    .replace(/\\\//g, "/")
    .replace(/&amp;/g, "&")
    .trim();
  if (u.indexOf("http") !== 0) return "";
  return u;
}

function extractFbMediaFromHtml(html) {
  if (!html) return { hdUrl: "", sdUrl: "", title: "" };
  var hdPatterns = [
    /"browser_native_hd_url"\s*:\s*"([^"]+)"/,
    /"playable_url_quality_hd"\s*:\s*"([^"]+)"/,
    /"hd_src_no_ratelimit"\s*:\s*"([^"]+)"/,
    /"hd_src"\s*:\s*"([^"]+)"/
  ];
  var sdPatterns = [
    /"browser_native_sd_url"\s*:\s*"([^"]+)"/,
    /"playable_url"\s*:\s*"([^"]+)"/,
    /"sd_src_no_ratelimit"\s*:\s*"([^"]+)"/,
    /"sd_src"\s*:\s*"([^"]+)"/,
    /<meta[^>]+property=["']og:video(?::url)?["'][^>]+content=["']([^"']+)["']/i
  ];
  var hdUrl = "", sdUrl = "", i, m;
  for (i = 0; i < hdPatterns.length; i++) {
    m = html.match(hdPatterns[i]);
    if (m && m[1]) { hdUrl = cleanFbUrlStr(m[1]); if (hdUrl) break; }
  }
  for (i = 0; i < sdPatterns.length; i++) {
    m = html.match(sdPatterns[i]);
    if (m && m[1]) { sdUrl = cleanFbUrlStr(m[1]); if (sdUrl) break; }
  }
  var title = "";
  var tm = html.match(/<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']+)["']/i) || html.match(/<title>([^<]+)<\/title>/i);
  if (tm && tm[1]) {
    title = String(tm[1]).replace(/&amp;/g, "&").replace(/&#039;/g, "'").replace(/&quot;/g, '"').trim();
  }
  return { hdUrl: hdUrl, sdUrl: sdUrl, title: title };
}

function resolveFacebookMediaServer(rawUrl) {
  var curUrl = String(rawUrl || "").trim();
  if (!curUrl || !/^https?:\/\/.*(facebook\.com|fb\.watch|fb\.com)/i.test(curUrl)) {
    return { ok: false, error: "Link không phải Facebook hợp lệ." };
  }
  var desktopHeaders = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
    "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
    "Accept-Language": "vi-VN,vi;q=0.9,en-US;q=0.8",
    "Sec-Fetch-Mode": "navigate"
  };

  for (var hop = 0; hop < 5; hop++) {
    try {
      var rHop = UrlFetchApp.fetch(curUrl, {
        followRedirects: false,
        muteHttpExceptions: true,
        headers: desktopHeaders
      });
      var code = rHop.getResponseCode();
      var hdrs = rHop.getAllHeaders();
      var loc = hdrs.Location || hdrs.location || "";
      if (code >= 300 && code < 400 && loc) {
        if (loc.indexOf("/") === 0) loc = "https://www.facebook.com" + loc;
        curUrl = loc;
        continue;
      }
      var body = rHop.getContentText() || "";
      var found = extractFbMediaFromHtml(body);
      if (found.hdUrl || found.sdUrl) {
        return {
          ok: true,
          platform: "facebook",
          canonicalUrl: curUrl,
          videoUrl: found.hdUrl || found.sdUrl,
          audioUrl: found.sdUrl || found.hdUrl,
          hdUrl: found.hdUrl,
          sdUrl: found.sdUrl,
          title: found.title || "Facebook Reel/Video"
        };
      }
      break;
    } catch (e) {
      break;
    }
  }

  try {
    var pluginUrl = "https://www.facebook.com/plugins/video.php?href=" + encodeURIComponent(curUrl) + "&show_text=0";
    var rPlug = UrlFetchApp.fetch(pluginUrl, {
      followRedirects: true,
      muteHttpExceptions: true,
      headers: desktopHeaders
    });
    var plugBody = rPlug.getContentText() || "";
    var foundPlug = extractFbMediaFromHtml(plugBody);
    if (foundPlug.hdUrl || foundPlug.sdUrl) {
      return {
        ok: true,
        platform: "facebook",
        canonicalUrl: curUrl,
        videoUrl: foundPlug.hdUrl || foundPlug.sdUrl,
        audioUrl: foundPlug.sdUrl || foundPlug.hdUrl,
        hdUrl: foundPlug.hdUrl,
        sdUrl: foundPlug.sdUrl,
        title: foundPlug.title || "Facebook Reel/Video"
      };
    }
  } catch (e2) {}

  return {
    ok: false,
    blockedByFb: true,
    canonicalUrl: curUrl,
    error: "Facebook chặn bóc tự động cho link này (có thể bài viết hạn chế hoặc yêu cầu đăng nhập)."
  };
}

function fetchMediaAsBase64Server(mediaUrl) {
  var u = String(mediaUrl || "").trim();
  if (!/^https:\/\/[^\/]*(fbcdn\.net|facebook\.com|fbsbx\.com|tiktokcdn|tikwm)/i.test(u)) {
    return { ok: false, error: "URL không thuộc danh sách media được phép proxy." };
  }
  try {
    var res = UrlFetchApp.fetch(u, {
      followRedirects: true,
      muteHttpExceptions: true,
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
        "Referer": "https://www.facebook.com/"
      }
    });
    var code = res.getResponseCode();
    if (code < 200 || code >= 300) {
      return { ok: false, error: "Máy chủ media trả mã " + code };
    }
    var blob = res.getBlob();
    var bytes = blob.getBytes();
    if (bytes.length > 20 * 1024 * 1024) {
      return { ok: false, error: "File quá 20MB — hãy tải về máy rồi chọn tệp trực tiếp!" };
    }
    return {
      ok: true,
      mimeType: blob.getContentType() || "video/mp4",
      sizeBytes: bytes.length,
      base64: Utilities.base64Encode(bytes)
    };
  } catch (err) {
    return { ok: false, error: err.message };
  }
}

function normalizeVi(str) {
  var s = String(str || "").toLowerCase();
  try {
    s = s.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  } catch (e) {}
  return s.replace(/đ/g, "d").replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim();
}

function getBucketOfItem(item) {
  var t = String((item && item.type) ? item.type : "both");
  if (t === "boss_taste" || (item && String(item.id) === "boss_taste_profile")) return "boss_taste";
  if (t === "hook_dna" || t === "scene_text_dna") return "hook_text";
  if (t === "color_grade_dna") return "color_grade";
  if (t === "music_item") return "music_item";
  return "edit_recipe";
}

function isAppUpgradeItem(item) {
  return !!(item && String(item.type || "") === "edit_recipe" && ((item.scenePattern && item.scenePattern.isAppUpgrade) || String(item.id || "").indexOf("upg_") === 0));
}

function getDnaSignature(dna) {
  if (!dna) return "";
  if (dna.layers && dna.layers.length) {
    var v2Parts = [];
    for (var i = 0; i < dna.layers.length; i++) {
      var l = dna.layers[i] || {};
      var yB = Math.round((Number(l.y || 0.34)) * 10);
      var cB = Math.round((Number(l.curved || 0)) * 10);
      v2Parts.push(
        (l.role || "headline") + ":" +
        (l.font || "bold") + ":" +
        String(l.color || "#FFFFFF").toUpperCase() + ":" +
        String(l.bg || "none").toUpperCase() + ":" +
        (l.bgStyle || "none") + ":" +
        (l.anim || "pop") + ":" + cB + ":" + yB
      );
    }
    return v2Parts.join("|");
  }
  if (!dna.rows || !dna.rows.length) return "";
  var yBucket = Math.round((Number(dna.yPercent || 0.42)) * 20) / 20;
  var parts = [String(yBucket)];
  for (var r = 0; r < dna.rows.length; r++) {
    var spans = (dna.rows[r] && dna.rows[r].spans) ? dna.rows[r].spans : [];
    var rowSig = [];
    for (var j = 0; j < spans.length; j++) {
      var sp = spans[j] || {};
      rowSig.push(
        (sp.font || "bold") + ":" +
        String(sp.color || "#FFFFFF").toUpperCase() + ":" +
        String(sp.bg || "none").toUpperCase()
      );
    }
    parts.push(rowSig.join("+"));
  }
  return parts.join("|");
}

function getColorGradeSignature(sp) {
  var cg = (sp && sp.colorGrade) ? sp.colorGrade : null;
  if (!cg || typeof cg !== "object") return "";
  var keys = [
    "exposure", "contrast", "highlights", "shadows",
    "skinBright", "skinRosy", "foodWarm", "foliageGreen",
    "skyBlue", "sunsetGlow", "skinSoft", "sharpness", "bwAmount"
  ];
  var sig = [];
  for (var i = 0; i < keys.length; i++) {
    sig.push(Math.round((Number(cg[keys[i]]) || 0) * 20));
  }
  return sig.join(":");
}

function isSimilarNotes(a, b) {
  var na = normalizeVi(a);
  var nb = normalizeVi(b);
  if (!na || !nb) return false;
  if (na === nb) return true;
  var wa = na.split(" ");
  var wb = nb.split(" ");
  if (wa.length < 4 || wb.length < 4) return false;
  var setA = {};
  var i;
  for (i = 0; i < wa.length; i++) {
    if (wa[i].length >= 2) setA[wa[i]] = true;
  }
  var inter = 0;
  var unionCount = Object.keys(setA).length;
  var seenB = {};
  for (i = 0; i < wb.length; i++) {
    var w = wb[i];
    if (w.length < 2 || seenB[w]) continue;
    seenB[w] = true;
    if (setA[w]) inter++;
    else unionCount++;
  }
  return unionCount > 0 && (inter / unionCount) >= 0.65;
}

function readItemsFromSheet(sheet) {
  var rows = sheet.getDataRange().getValues();
  var items = [];
  for (var i = 1; i < rows.length; i++) {
    var r = rows[i];
    if (!r[0]) continue;
    var notesStr = r[7] ? String(r[7]) : "";
    var isApp = (r.length > 8 && (r[8] === true || String(r[8]).toLowerCase() === "true")) ||
                (notesStr.indexOf("Ông chủ đã duyệt") >= 0);
    items.push({
      id: String(r[0]),
      createdAt: r[1] ? String(r[1]) : "",
      type: r[2] ? String(r[2]) : "both",
      name: r[3] ? String(r[3]) : "Công thức AI",
      category: r[4] ? String(r[4]) : "Chung",
      hookDna: safeParseJson(r[5]),
      scenePattern: safeParseJson(r[6]),
      notes: notesStr,
      approved: !!isApp
    });
  }
  return items;
}

function trimBucket(items, cap) {
  if (items.length <= cap) return items;
  var unapproved = [];
  var approved = [];
  for (var i = 0; i < items.length; i++) {
    if (items[i].approved) approved.push(items[i]);
    else unapproved.push(items[i]);
  }
  if (approved.length >= cap) {
    return approved.slice(approved.length - cap);
  }
  var keepUnapproved = cap - approved.length;
  return unapproved.slice(unapproved.length - keepUnapproved).concat(approved);
}

function dedupeAndCap(list) {
  var result = [];
  for (var i = 0; i < list.length; i++) {
    var item = list[i] || {};
    var idStr = String(item.id || ("f_" + Date.now() + "_" + i));
    var typeStr = String(item.type || "both");
    var bucket = getBucketOfItem({ id: idStr, type: typeStr });
    var isUpg = isAppUpgradeItem({ id: idStr, type: typeStr, scenePattern: item.scenePattern });
    var upgKey = isUpg ? ((item.scenePattern && item.scenePattern.upgradeKind ? item.scenePattern.upgradeKind : "") + ":" + ((item.scenePattern && item.scenePattern.upgradeSpec && item.scenePattern.upgradeSpec.id) ? item.scenePattern.upgradeSpec.id : (item.name || ""))) : "";
    var dnaSig = item.hookDna ? getDnaSignature(item.hookDna) : "";
    var cgSig = (bucket === "color_grade") ? getColorGradeSignature(item.scenePattern) : "";
    var musicUrl = (bucket === "music_item" && item.scenePattern && item.scenePattern.tkUrl)
      ? String(item.scenePattern.tkUrl).trim() : "";

    var matchedIdx = -1;
    for (var j = 0; j < result.length; j++) {
      var ex = result[j];
      if (ex.id === idStr) { matchedIdx = j; break; }
      if (bucket === "boss_taste" && getBucketOfItem(ex) === "boss_taste") { matchedIdx = j; break; }
      if (bucket !== getBucketOfItem(ex)) continue;

      if (isUpg && isAppUpgradeItem(ex)) {
        var exUpgKey = ((ex.scenePattern && ex.scenePattern.upgradeKind ? ex.scenePattern.upgradeKind : "") + ":" + ((ex.scenePattern && ex.scenePattern.upgradeSpec && ex.scenePattern.upgradeSpec.id) ? ex.scenePattern.upgradeSpec.id : (ex.name || "")));
        if (upgKey && upgKey === exUpgKey) { matchedIdx = j; break; }
        continue;
      }

      if (musicUrl && ex.scenePattern && String(ex.scenePattern.tkUrl || "").trim() === musicUrl) { matchedIdx = j; break; }
      if (dnaSig && ex.hookDna && getDnaSignature(ex.hookDna) === dnaSig) { matchedIdx = j; break; }
      if (cgSig && getColorGradeSignature(ex.scenePattern) === cgSig) { matchedIdx = j; break; }
      if (!isUpg && !dnaSig && !cgSig && !musicUrl && item.notes && ex.notes && isSimilarNotes(item.notes, ex.notes)) { matchedIdx = j; break; }
    }

    var notesVal = item.notes || "";
    var isApp = !!(item.approved || notesVal.indexOf("Ông chủ đã duyệt") >= 0);
    var cleanItem = {
      id: idStr,
      createdAt: item.createdAt || new Date().toISOString(),
      type: typeStr,
      name: item.name || "Công thức AI",
      category: item.category || "Chung",
      hookDna: item.hookDna || null,
      scenePattern: item.scenePattern || null,
      notes: notesVal,
      approved: isApp
    };

    if (matchedIdx >= 0) {
      cleanItem.approved = cleanItem.approved || !!result[matchedIdx].approved;
      result[matchedIdx] = cleanItem;
    } else {
      result.push(cleanItem);
    }
  }

  var bHook = [], bColor = [], bEditRegular = [], bEditUpgrades = [], bMusic = [], bBoss = [];
  for (var k = 0; k < result.length; k++) {
    var bName = getBucketOfItem(result[k]);
    if (bName === "boss_taste") bBoss.push(result[k]);
    else if (bName === "hook_text") bHook.push(result[k]);
    else if (bName === "color_grade") bColor.push(result[k]);
    else if (bName === "music_item") bMusic.push(result[k]);
    else if (isAppUpgradeItem(result[k])) bEditUpgrades.push(result[k]);
    else bEditRegular.push(result[k]);
  }

  if (bEditUpgrades.length > MAX_UPGRADE_SLOTS) {
    bEditUpgrades = bEditUpgrades.slice(bEditUpgrades.length - MAX_UPGRADE_SLOTS);
  }
  bHook = trimBucket(bHook, BUCKET_CAPS.hook_text);
  bColor = trimBucket(bColor, BUCKET_CAPS.color_grade);
  bEditRegular = trimBucket(bEditRegular, BUCKET_CAPS.edit_recipe - bEditUpgrades.length);
  bMusic = trimBucket(bMusic, BUCKET_CAPS.music_item);
  if (bBoss.length > BUCKET_CAPS.boss_taste) {
    bBoss = bBoss.slice(bBoss.length - BUCKET_CAPS.boss_taste);
  }

  return bHook.concat(bColor, bEditRegular, bEditUpgrades, bMusic, bBoss);
}

function writeItemsToSheet(sheet, items) {
  var rows = [[
    "id",
    "createdAt",
    "type",
    "name",
    "category",
    "hookDnaJson",
    "scenePatternJson",
    "notes",
    "approved"
  ]];
  for (var i = 0; i < items.length; i++) {
    var it = items[i];
    rows.push([
      it.id,
      it.createdAt || new Date().toISOString(),
      it.type || "both",
      it.name || "Công thức AI",
      it.category || "Chung",
      it.hookDna ? JSON.stringify(it.hookDna) : "",
      it.scenePattern ? JSON.stringify(it.scenePattern) : "",
      it.notes || "",
      it.approved ? "true" : "false"
    ]);
  }
  sheet.clearContents();
  sheet.getRange(1, 1, rows.length, 9).setValues(rows);
}

function doGet(e) {
  try {
    var action = (e && e.parameter && e.parameter.action) ? String(e.parameter.action) : "list";
    var overrideId = (e && e.parameter && e.parameter.sheetId) ? e.parameter.sheetId : "";

    if (action === "fbResolve") {
      var fbRes = resolveFacebookMediaServer(e.parameter.url || "");
      return ContentService.createTextOutput(JSON.stringify(fbRes)).setMimeType(ContentService.MimeType.JSON);
    }

    if (action === "fbFetchB64") {
      var b64Res = fetchMediaAsBase64Server(e.parameter.mediaUrl || "");
      return ContentService.createTextOutput(JSON.stringify(b64Res)).setMimeType(ContentService.MimeType.JSON);
    }

    if (action === "keoLoad") {
      var kCtx = getKeoSheet(overrideId);
      var kData = readKeoMemoryFromSheet(kCtx.sheet);
      return ContentService.createTextOutput(JSON.stringify({
        ok: true,
        fileName: kCtx.ss.getName(),
        tabName: kCtx.sheet.getName(),
        sheetUrl: kCtx.ss.getUrl(),
        data: kData
      })).setMimeType(ContentService.MimeType.JSON);
    }

    var ctx = getTargetSheet(overrideId);
    var items = readItemsFromSheet(ctx.sheet);
    return ContentService.createTextOutput(JSON.stringify({
      ok: true,
      fileName: ctx.ss.getName(),
      tabName: ctx.sheet.getName(),
      sheetUrl: ctx.ss.getUrl(),
      maxItems: MAX_ITEMS,
      count: items.length,
      items: items
    })).setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({
      ok: false,
      error: err.message,
      items: []
    })).setMimeType(ContentService.MimeType.JSON);
  }
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  lock.waitLock(8000);
  try {
    var raw = (e && e.postData && e.postData.contents) ? e.postData.contents : "{}";
    var body = JSON.parse(raw);
    var overrideId = body.sheetId || "";

    if (body.action === "keoSave" && body.data) {
      var kCtx = getKeoSheet(overrideId);
      writeKeoMemoryToSheet(kCtx.sheet, body.data);
      return ContentService.createTextOutput(JSON.stringify({
        ok: true,
        fileName: kCtx.ss.getName(),
        tabName: kCtx.sheet.getName(),
        sheetUrl: kCtx.ss.getUrl(),
        data: body.data
      })).setMimeType(ContentService.MimeType.JSON);
    }

    var ctx = getTargetSheet(overrideId);
    var sheet = ctx.sheet;
    var finalItems;
    if (body.action === "replaceAll" && Array.isArray(body.items)) {
      finalItems = dedupeAndCap(body.items);
    } else {
      var existing = readItemsFromSheet(sheet);
      var incoming = (body.action === "syncBatch" && Array.isArray(body.items))
        ? body.items
        : (body.item ? [body.item] : []);
      finalItems = dedupeAndCap(existing.concat(incoming));
    }

    writeItemsToSheet(sheet, finalItems);
    return ContentService.createTextOutput(JSON.stringify({
      ok: true,
      total: finalItems.length,
      maxItems: MAX_ITEMS,
      items: finalItems,
      fileName: ctx.ss.getName(),
      tabName: ctx.sheet.getName(),
      sheetUrl: ctx.ss.getUrl()
    })).setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({
      ok: false,
      error: err.message
    })).setMimeType(ContentService.MimeType.JSON);
  } finally {
    lock.releaseLock();
  }
}