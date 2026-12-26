const copyButton = document.querySelector("#copyScript");
const source = document.querySelector("#scriptSource");
const status = document.querySelector("#copyStatus");

async function loadScript() {
  try {
    const response = await fetch("./JapaneseVocabulary.js");
    if (!response.ok) throw new Error("스크립트 다운로드 실패");
    source.value = await response.text();
    copyButton.textContent = "위젯 코드 복사";
    copyButton.disabled = false;
  } catch (_) {
    copyButton.textContent = "코드를 불러오지 못했습니다";
    status.textContent = "인터넷 연결을 확인하고 새로고침하거나 아래 파일 받기를 이용하세요.";
  }
}

copyButton.addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(source.value);
    status.textContent = "복사했습니다. Scriptable에서 +를 눌러 붙여 넣으세요.";
  } catch (_) {
    source.closest("details").open = true;
    source.focus();
    source.select();
    status.textContent = "코드를 선택했습니다. ‘복사’를 누른 뒤 Scriptable에 붙여 넣으세요.";
  }
});

loadScript();
