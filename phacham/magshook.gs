var TARGET_FILE_NAME = "Lamvideo";
var TARGET_TAB_NAME = "KhoCongThuc";
var MAX_ITEMS = 40;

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
      "notes"
    ]);
  }
  return { ss: ss, sheet: sheet };
}

// Bấm "Chạy" hàm này 1 lần trong Apps Script để cấp quyền & kiểm tra đúng file Lamvideo
function testKetNoi() {
  var res = getTargetSheet("");
  Logger.log("Đã kết nối file: " + res.ss.getName() + " | Tab: " + res.sheet.getName());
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

function normalizeVi(str) {
  var s = String(str || "").toLowerCase();
  try {
    s = s.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  } catch (e) {}
  return s.replace(/đ/g, "d").replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim();
}

function getDnaSignature(dna) {
  if (!dna || !dna.rows || !dna.rows.length) return "";
  var yBucket = Math.round((Number(dna.yPercent || 0.42)) * 20) / 20;
  var parts = [String(yBucket)];
  for (var i = 0; i < dna.rows.length; i++) {
    var spans = (dna.rows[i] && dna.rows[i].spans) ? dna.rows[i].spans : [];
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
    items.push({
      id: String(r[0]),
      createdAt: r[1] ? String(r[1]) : "",
      type: r[2] ? String(r[2]) : "both",
      name: r[3] ? String(r[3]) : "Công thức AI",
      category: r[4] ? String(r[4]) : "Chung",
      hookDna: safeParseJson(r[5]),
      scenePattern: safeParseJson(r[6]),
      notes: r[7] ? String(r[7]) : ""
    });
  }
  return items;
}

function dedupeAndCap(list) {
  var result = [];
  for (var i = 0; i < list.length; i++) {
    var item = list[i] || {};
    var idStr = String(item.id || ("f_" + Date.now() + "_" + i));
    var typeStr = String(item.type || "both");
    var dnaSig = item.hookDna ? getDnaSignature(item.hookDna) : "";
    var matchedIdx = -1;

    for (var j = 0; j < result.length; j++) {
      var ex = result[j];
      // 1. Trùng ID -> cập nhật đè
      if (ex.id === idStr) {
        matchedIdx = j;
        break;
      }
      // 2. Không gộp đè boss_taste với loại khác
      if (typeStr === "boss_taste" || ex.type === "boss_taste") continue;

      // 3. Trùng cấu trúc Hook DNA -> giữ bản mới hơn
      if (dnaSig && ex.hookDna && getDnaSignature(ex.hookDna) === dnaSig) {
        matchedIdx = j;
        break;
      }
      // 4. Quy tắc kinh nghiệm na ná nhau (>65% từ khóa) -> gộp làm 1
      if (
        !dnaSig &&
        !ex.hookDna &&
        item.notes &&
        ex.notes &&
        isSimilarNotes(item.notes, ex.notes)
      ) {
        matchedIdx = j;
        break;
      }
    }

    var cleanItem = {
      id: idStr,
      createdAt: item.createdAt || new Date().toISOString(),
      type: typeStr,
      name: item.name || "Công thức AI",
      category: item.category || "Chung",
      hookDna: item.hookDna || null,
      scenePattern: item.scenePattern || null,
      notes: item.notes || ""
    };

    if (matchedIdx >= 0) {
      result[matchedIdx] = cleanItem;
    } else {
      result.push(cleanItem);
    }
  }

  // Giữ luôn boss_taste, giới hạn tổng tối đa MAX_ITEMS (40 mẫu)
  var bossItems = [];
  var regularItems = [];
  for (var k = 0; k < result.length; k++) {
    if (result[k].type === "boss_taste" || result[k].id === "boss_taste_profile") {
      bossItems.push(result[k]);
    } else {
      regularItems.push(result[k]);
    }
  }
  var capRegular = Math.max(0, MAX_ITEMS - bossItems.length);
  if (regularItems.length > capRegular) {
    regularItems = regularItems.slice(regularItems.length - capRegular);
  }
  return regularItems.concat(bossItems);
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
    "notes"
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
      it.notes || ""
    ]);
  }
  sheet.clearContents();
  sheet.getRange(1, 1, rows.length, 8).setValues(rows);
}

function doGet(e) {
  try {
    var overrideId = (e && e.parameter && e.parameter.sheetId) ? e.parameter.sheetId : "";
    var ctx = getTargetSheet(overrideId);
    var items = readItemsFromSheet(ctx.sheet);

    return ContentService.createTextOutput(JSON.stringify({
      ok: true,
      fileName: ctx.ss.getName(),
      tabName: ctx.sheet.getName(),
      sheetUrl: ctx.ss.getUrl(),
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
    var ctx = getTargetSheet(body.sheetId || "");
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