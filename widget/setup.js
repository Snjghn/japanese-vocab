const copyButton = document.querySelector("#copyScript");
const source = document.querySelector("#scriptSource");
const status = document.querySelector("#copyStatus");
const scopeInput = document.querySelector("#widgetScope");
const intervalInput = document.querySelector("#widgetInterval");
const parameterInput = document.querySelector("#widgetParameter");
const settingsButton = document.querySelector("#copySettings");
const settingsStatus = document.querySelector("#settingsStatus");

async function loadScript() {
  try {
    const response = await fetch("./JapaneseVocabulary.js?v=custom-interval");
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
  const valid = intervalInput.checkValidity() && Number.isSafeInteger(minutes) && minutes >= 1 &&
    Number.isSafeInteger(duration) && Number.isFinite(new Date(Date.now() + duration + 1000).getTime());
  intervalInput.setAttribute("aria-invalid", String(!valid));
  parameterInput.value = valid ? `${scopeInput.value},${minutes}` : "";
  settingsButton.disabled = !valid;
  settingsStatus.textContent = valid
    ? "이 값을 위젯의 Parameter에 붙여 넣으면 적용됩니다."
    : "변경 간격을 1분 이상의 정수로 입력해 주세요.";
}

copyButton.addEventListener("click", () => copyText(source.value, status, source,
  "복사했습니다. Scriptable에서 새 스크립트에 붙여 넣거나 기존 스크립트를 교체하세요."));
settingsButton.addEventListener("click", () => copyText(parameterInput.value, settingsStatus, parameterInput,
  "설정값을 복사했습니다. 잠금 화면 위젯의 Parameter에 붙여 넣으세요."));
scopeInput.addEventListener("change", updateSettings);
intervalInput.addEventListener("input", updateSettings);
document.querySelector(".interval-presets").addEventListener("click", (event) => {
  const button = event.target.closest("[data-interval]");
  if (!button) return;
  intervalInput.value = button.dataset.interval;
  updateSettings();
});

loadScript();
updateSettings();
