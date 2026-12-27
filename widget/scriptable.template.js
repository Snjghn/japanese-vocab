// 일본어 단어장 · Scriptable 잠금 화면 위젯
// 직사각형 위젯을 선택하세요. Parameter: 전체,60 또는 N4,30 (분 단위)
// 범위 예: N4+동사 / 전체+!동사 / 坂+祖父 / w-491..w-500
// 직사각형: 왼쪽은 큰 단어, 오른쪽은 요미카타와 뜻
// 기존 전체/N4 설정은 60분 간격으로 유지됩니다.
// 설치 안내: https://snjghn.github.io/japanese-vocab/widget/

const SITE_URL = "https://snjghn.github.io/japanese-vocab/";
const DATA_URL = SITE_URL + "widget/words.json";
const MINUTE = 60 * 1000;
const parts = String(args.widgetParameter || "").normalize("NFKC").split(",").map((part) => part.trim());
const minutesOnly = parts.length === 1 && /^-?\d+(?:\.\d+)?$/.test(parts[0]);
const scope = minutesOnly ? "전체" : parts[0] || "전체";
const intervalMinutes = Number(minutesOnly ? parts[0] : parts[1] || 60);
const interval = intervalMinutes * MINUTE;
const fm = FileManager.local();
const cachePath = fm.joinPath(fm.documentsDirectory(), "japanese-vocabulary-widget-v1.json");

function validData(value) {
  return value && value.schemaVersion === 1 && Array.isArray(value.words) && value.words.length > 0 &&
    value.words.every((word) => word &&
      [word.id, word.kanji, word.hiragana, word.meaning].every((text) => typeof text === "string" && text.length > 0) &&
      Array.isArray(word.categories) && word.categories.every((category) => typeof category === "string"));
}

async function loadWords() {
  try {
    const request = new Request(DATA_URL);
    request.timeoutInterval = 8;
    const data = await request.loadJSON();
    if (!validData(data)) throw new Error("단어 목록 형식 오류");
    try { fm.writeString(cachePath, JSON.stringify(data)); } catch (_) {}
    return data.words;
  } catch (_) {
    if (fm.fileExists(cachePath)) {
      try {
        const cached = JSON.parse(fm.readString(cachePath));
        if (validData(cached)) return cached.words;
      } catch (_) {}
    }
    return null;
  }
}

function addLine(widget, value, font, opacity = 1) {
  const line = widget.addText(value);
  line.font = font;
  line.textOpacity = opacity;
  line.lineLimit = 1;
  line.minimumScaleFactor = 0.5;
  return line;
}

function wordStyle(value) {
  const length = [...value].length;
  if (length <= 1) return { size: 48, lines: 1 };
  if (length <= 2) return { size: 36, lines: 1 };
  if (length <= 4) return { size: 26, lines: 2 };
  if (length <= 6) return { size: 24, lines: 2 };
  if (length <= 8) return { size: 19, lines: 2 };
  return { size: 17, lines: 3 };
}

function renderRectangle(widget, word) {
  const width = 76;
  const height = 64;
  widget.addSpacer();
  const row = widget.addStack();
  row.layoutHorizontally();
  row.centerAlignContent();
  row.addSpacer();

  const left = row.addStack();
  left.layoutVertically();
  left.centerAlignContent();
  left.size = new Size(width, height);
  left.addSpacer();
  const style = wordStyle(word.kanji);
  const wordText = addLine(left, word.kanji, Font.boldSystemFont(style.size));
  wordText.lineLimit = style.lines;
  wordText.minimumScaleFactor = 0.6;
  wordText.centerAlignText();
  left.addSpacer();

  row.addSpacer(8);
  const right = row.addStack();
  right.layoutVertically();
  right.size = new Size(width, height);

  const reading = right.addStack();
  reading.layoutVertically();
  reading.size = new Size(width, 28);
  reading.addSpacer();
  const readingText = addLine(reading, word.hiragana, Font.mediumSystemFont(18), 0.9);
  readingText.lineLimit = 2;
  readingText.minimumScaleFactor = 0.6;
  reading.addSpacer();

  right.addSpacer(4);
  const meaning = right.addStack();
  meaning.layoutVertically();
  meaning.size = new Size(width, 32);
  meaning.addSpacer();
  const meaningText = addLine(meaning, word.meaning, Font.boldSystemFont(16));
  meaningText.lineLimit = 2;
  meaningText.minimumScaleFactor = 0.6;
  meaning.addSpacer();

  row.addSpacer();
  widget.addSpacer();
}

const widget = new ListWidget();
widget.url = SITE_URL;
widget.setPadding(3, 4, 3, 4);
const now = Date.now();
const bucket = Math.floor(now / interval);
const nextRefresh = (bucket + 1) * interval + 1000;
const validInterval = parts.length <= 2 && Number.isSafeInteger(intervalMinutes) && intervalMinutes >= 1 &&
  Number.isSafeInteger(interval) && Number.isFinite(new Date(nextRefresh).getTime());
widget.refreshAfterDate = new Date(validInterval ? nextRefresh : now + 60 * MINUTE);
const allWords = validInterval ? await loadWords() : null;
const selection = allWords ? VocabularyScope.resolve(allWords, scope) : null;
const words = selection && selection.words;

if (!validInterval) {
  widget.url = SITE_URL + "widget/#widgetSettings";
  addLine(widget, "변경 간격을 확인해 주세요", Font.boldSystemFont(12));
  widget.addSpacer(3);
  addLine(widget, "예: N4,30 (30분 간격)", Font.systemFont(10));
} else if (!allWords) {
  widget.url = SITE_URL + "widget/";
  addLine(widget, "단어를 불러오지 못했어요", Font.boldSystemFont(12));
  widget.addSpacer(3);
  addLine(widget, "인터넷 연결 후 앱에서 실행", Font.systemFont(10));
} else if (selection.error) {
  widget.url = SITE_URL + "widget/#widgetSettings";
  addLine(widget, "단어 범위를 확인해 주세요", Font.boldSystemFont(12));
  widget.addSpacer(3);
  addLine(widget, selection.error, Font.systemFont(10));
} else {
  const word = words[bucket % words.length];
  const family = config.widgetFamily || "accessoryRectangular";
  if (family === "accessoryInline") {
    addLine(widget, `${word.kanji} · ${word.meaning}`, Font.systemFont(12));
  } else if (family === "accessoryCircular") {
    addLine(widget, word.kanji, Font.boldSystemFont(15));
    addLine(widget, word.meaning, Font.systemFont(9), 0.8);
  } else if (family === "accessoryRectangular") {
    renderRectangle(widget, word);
  } else {
    addLine(widget, selection.label, Font.mediumSystemFont(9), 0.7);
    addLine(widget, word.kanji, Font.boldSystemFont(20));
    if (word.hiragana !== word.kanji) addLine(widget, word.hiragana, Font.systemFont(11), 0.8);
    addLine(widget, word.meaning, Font.mediumSystemFont(11));
  }
}

Script.setWidget(widget);
if (!config.runsInWidget) {
  if (typeof widget.presentAccessoryRectangular === "function") {
    await widget.presentAccessoryRectangular();
  } else {
    const alert = new Alert();
    alert.title = "Scriptable 업데이트가 필요합니다";
    alert.message = "잠금 화면 직사각형 위젯을 지원하는 최신 버전으로 업데이트해 주세요.";
    alert.addAction("확인");
    await alert.presentAlert();
  }
}
Script.complete();
