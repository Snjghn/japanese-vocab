const copyButton = document.querySelector("#copyScript");
const source = document.querySelector("#scriptSource");
const status = document.querySelector("#copyStatus");
const scopeInput = document.querySelector("#widgetScope");
const intervalInput = document.querySelector("#widgetInterval");
const parameterInput = document.querySelector("#widgetParameter");
const settingsButton = document.querySelector("#copySettings");
const settingsStatus = document.querySelector("#settingsStatus");
const scopeCount = document.querySelector("#scopeMatchCount");
const categoryPanel = document.querySelector("#categoryPanel");
const categoryChoices = document.querySelector("#categoryChoices");
const wordPanel = document.querySelector("#wordPanel");
const wordChoices = document.querySelector("#wordChoices");
const wordSearch = document.querySelector("#widgetWordSearch");
const wordCount = document.querySelector("#wordPickerCount");
const moreWords = document.querySelector("#moreWidgetWords");
const customPanel = document.querySelector("#customPanel");
const customInput = document.querySelector("#widgetCustomScope");
const matchingButton = document.querySelector("#selectMatchingWords");
const selectedWords = new Set();
let catalog = null;
let catalogError = false;
let wordLimit = 50;

function createChoice(value, title, detail, attribute) {
  const label = document.createElement("label");
  label.className = "scope-choice";
  const input = document.createElement("input");
  input.type = "checkbox";
  input.value = value;
  input.setAttribute(attribute, value);
  const span = document.createElement("span");
  span.textContent = title;
  const small = document.createElement("small");
  small.textContent = detail;
  span.append(small);
  label.append(input, span);
  return label;
}

function matchingWords() {
  const terms = VocabularyScope.normalize(wordSearch.value).split(/\s+/).filter(Boolean);
  return (catalog || []).filter((word) => {
    const haystack = VocabularyScope.normalize([word.kanji, word.hiragana, word.meaning,
      ...word.categories, ...word.categories.map(VocabularyScope.categoryLabel)].join(" "));
    return terms.every((term) => haystack.includes(term));
  });
}

function renderWords() {
  const matches = matchingWords();
  const fragment = document.createDocumentFragment();
  for (const word of matches.slice(0, wordLimit)) {
    const label = createChoice(word.id, `${word.kanji}（${word.hiragana}）`, word.meaning, "data-word-id");
    label.querySelector("input").checked = selectedWords.has(word.id);
    fragment.append(label);
  }
  wordChoices.replaceChildren(fragment);
  updateWordSummary(matches);
}

function updateWordSummary(matches = matchingWords()) {
  wordCount.textContent = `${selectedWords.size}개 선택 · 검색 결과 ${matches.length}개`;
  moreWords.hidden = matches.length <= wordLimit;
  matchingButton.textContent = `검색 결과 모두 선택 (${matches.length}개)`;
  matchingButton.disabled = !matches.length;
  document.querySelector("#clearWidgetWords").disabled = !selectedWords.size;
}

async function loadCatalog() {
  try {
    const response = await fetch("./words.json");
    if (!response.ok) throw new Error("단어 목록 다운로드 실패");
    const data = await response.json();
    if (data.schemaVersion !== 1 || !Array.isArray(data.words) || !data.words.length || !data.words.every((word) =>
      word && [word.id, word.kanji, word.hiragana, word.meaning].every((text) => typeof text === "string" && text.length > 0) &&
      Array.isArray(word.categories) && word.categories.every((category) => typeof category === "string"))) throw new Error("단어 목록 형식 오류");
    catalog = data.words;
    const options = document.querySelector("#widgetCategoryOptions");
    for (const category of VocabularyScope.getCategories(catalog)) {
      if (category.value !== "N4") options.append(new Option(`${category.label} (${category.count}개)`, category.value));
      categoryChoices.append(createChoice(category.value, category.label, `${category.count}개`, "data-scope-category"));
    }
    renderWords();
  } catch (_) {
    catalogError = true;
  }
  updateSettings();
}

async function loadScript() {
  try {
    const response = await fetch("./JapaneseVocabulary.js?v=flexible-scope");
    if (!response.ok) throw new Error("스크립트 다운로드 실패");
    source.value = await response.text();
    copyButton.textContent = "위젯 코드 복사";
    copyButton.disabled = false;
  } catch (_) {
    copyButton.textContent = "코드를 불러오지 못했습니다";
    status.textContent = "인터넷 연결을 확인하고 새로고침하거나 아래 파일 받기를 이용하세요.";
  }
}

async function copyText(value, feedback, input, message) {
  try {
    await navigator.clipboard.writeText(value);
    feedback.textContent = message;
  } catch (_) {
    const details = input.closest("details");
    if (details) details.open = true;
    input.focus();
    input.select();
    feedback.textContent = "내용을 선택했습니다. ‘복사’를 누른 뒤 Scriptable에 붙여 넣으세요.";
  }
}

function updateSettings() {
  const minutes = Number(intervalInput.value);
  const duration = minutes * 60 * 1000;
  const validInterval = intervalInput.checkValidity() && Number.isSafeInteger(minutes) && minutes >= 1 &&
    Number.isSafeInteger(duration) && Number.isFinite(new Date(Date.now() + duration + 1000).getTime());
  intervalInput.setAttribute("aria-invalid", String(!validInterval));
  const mode = scopeInput.value;
  categoryPanel.hidden = mode !== "__categories__";
  wordPanel.hidden = mode !== "__words__";
  customPanel.hidden = mode !== "__custom__";
  let expression = mode;
  let error = "";
  if (mode === "__categories__") {
    expression = [...categoryChoices.querySelectorAll("input:checked")].map((input) => input.value).join("+");
    if (!expression) error = "분류를 하나 이상 선택해 주세요.";
  } else if (mode === "__words__") {
    expression = VocabularyScope.formatSelection(catalog || [], selectedWords);
    if (!expression) error = "단어를 하나 이상 선택해 주세요.";
  } else if (mode === "__custom__") {
    expression = customInput.value.trim();
    if (!expression) error = "사용할 범위를 입력해 주세요.";
  }
  const selection = catalog && !error ? VocabularyScope.resolve(catalog, expression) : null;
  if (selection && selection.error) error = selection.error;
  if (!catalog) error = catalogError ? "단어 목록을 불러오지 못했습니다. 새로고침해 주세요." : "단어 목록 불러오는 중…";
  scopeCount.textContent = selection && !selection.error ? `위젯에 표시할 단어 ${selection.words.length}개` : error;
  customInput.setAttribute("aria-invalid", String(mode === "__custom__" && Boolean(error)));
  const valid = validInterval && !error && selection && !selection.error;
  parameterInput.value = valid ? `${expression},${minutes}` : "";
  settingsButton.disabled = !valid;
  settingsStatus.textContent = !validInterval ? "변경 간격을 1분 이상의 정수로 입력해 주세요." : error || "이 값을 위젯의 Parameter에 붙여 넣으면 적용됩니다.";
}

copyButton.addEventListener("click", () => copyText(source.value, status, source,
  "복사했습니다. Scriptable에서 새 스크립트에 붙여 넣거나 기존 스크립트를 교체하세요."));
settingsButton.addEventListener("click", () => copyText(parameterInput.value, settingsStatus, parameterInput,
  "설정값을 복사했습니다. 잠금 화면 위젯의 Parameter에 붙여 넣으세요."));
scopeInput.addEventListener("change", updateSettings);
intervalInput.addEventListener("input", updateSettings);
customInput.addEventListener("input", updateSettings);
categoryChoices.addEventListener("change", updateSettings);
wordSearch.addEventListener("input", () => { wordLimit = 50; renderWords(); });
wordChoices.addEventListener("change", (event) => {
  const input = event.target.closest("[data-word-id]");
  if (!input) return;
  if (input.checked) selectedWords.add(input.value);
  else selectedWords.delete(input.value);
  updateWordSummary();
  updateSettings();
});
matchingButton.addEventListener("click", () => {
  for (const word of matchingWords()) selectedWords.add(word.id);
  renderWords();
  updateSettings();
});
document.querySelector("#clearWidgetWords").addEventListener("click", () => {
  selectedWords.clear();
  renderWords();
  updateSettings();
});
moreWords.addEventListener("click", () => { wordLimit += 50; renderWords(); });
document.querySelector(".interval-presets").addEventListener("click", (event) => {
  const button = event.target.closest("[data-interval]");
  if (!button) return;
  intervalInput.value = button.dataset.interval;
  updateSettings();
});

loadScript();
loadCatalog();
updateSettings();
