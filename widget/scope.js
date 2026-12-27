const VocabularyScope = (() => {
  const aliases = new Map([
    ["학교/직업", "학교/직업 관련"], ["문화", "문화 관련"],
    ["날짜/시간", "날짜/시간 관련"], ["생활 관련", "그 외 생활 관련"],
    ["장소/위치", "장소 및 위치 관련"], ["장소 및 위치", "장소 및 위치 관련"],
    ["형용사", "な 형용사"], ["나 형용사", "な 형용사"],
    ["나 형용사 반대어", "な 형용사 반대어"]
  ]);
  const normalize = (value) => String(value ?? "").normalize("NFKC").trim().replace(/\s+/g, " ").toLowerCase();
  const categoryLabel = (value) => aliases.get(value) || value;

  function getCategories(words) {
    const groups = new Map();
    for (const word of words) {
      for (const raw of word.categories) {
        const label = categoryLabel(raw);
        if (!groups.has(label)) groups.set(label, new Set());
        groups.get(label).add(word.id);
      }
    }
    return [...groups].map(([label, ids]) => ({ value: label, label, count: ids.size }))
      .sort((a, b) => Number(b.value === "N4") - Number(a.value === "N4") || a.label.localeCompare(b.label, "ko"));
  }

  function resolve(words, expression) {
    const index = new Map();
    const labels = new Map();
    const numericIds = new Map();
    const allIds = new Set(words.map((word) => word.id));
    const add = (key, id) => {
      key = normalize(key);
      if (!index.has(key)) index.set(key, new Set());
      index.get(key).add(id);
    };
    for (const word of words) {
      for (const key of [word.id, word.kanji, word.hiragana]) add(key, word.id);
      const idMatch = word.id.match(/^w-(\d+)$/);
      if (idMatch) numericIds.set(Number(idMatch[1]), word.id);
      for (const raw of word.categories) {
        const label = categoryLabel(raw);
        for (const key of [raw, label]) {
          add(key, word.id);
          labels.set(normalize(key), label);
        }
      }
    }
    const terms = String(expression || "전체").normalize("NFKC").split("+").map((term) => term.trim());
    const included = new Set();
    const excluded = new Set();
    let positiveCount = 0;
    let includesAll = false;
    for (const term of terms) {
      const negative = term.startsWith("!");
      const body = negative ? term.slice(1).trim() : term;
      const key = normalize(body);
      if (!key) return { words: [], error: "범위 이름이 비어 있습니다." };
      const isAll = key === "전체" || key === "all";
      let matching = isAll ? allIds : index.get(key);
      if (!matching) {
        const range = key.match(/^w-(\d+)\.\.w-(\d+)$/);
        if (range) {
          const start = Number(range[1]);
          const end = Number(range[2]);
          if (Number.isSafeInteger(start) && Number.isSafeInteger(end) && start <= end &&
              numericIds.has(start) && numericIds.has(end)) {
            matching = new Set([...numericIds].filter(([number]) => number >= start && number <= end).map(([, id]) => id));
          }
        }
      }
      if (!matching || !matching.size) return { words: [], error: `찾을 수 없는 범위: ${body}` };
      const target = negative ? excluded : included;
      for (const id of matching) target.add(id);
      if (!negative) {
        positiveCount += 1;
        if (isAll) includesAll = true;
      }
    }
    const selected = words.filter((word) => (!positiveCount || included.has(word.id)) && !excluded.has(word.id));
    if (!selected.length) return { words: [], error: "선택한 범위에 단어가 없습니다." };
    let label = `선택 범위 · ${selected.length}개`;
    if ((includesAll || !positiveCount) && !excluded.size) label = "일본어 단어장";
    else if (terms.length === 1 && !terms[0].startsWith("!") && labels.has(normalize(terms[0]))) label = labels.get(normalize(terms[0]));
    return { words: selected, label, error: null };
  }

  function formatSelection(words, selectedIds) {
    const selected = words.filter((word) => selectedIds.has(word.id)).map((word) => word.id);
    if (!selected.length) return "";
    const numbered = selected.filter((id) => /^w-\d+$/.test(id))
      .sort((a, b) => Number(a.slice(2)) - Number(b.slice(2)));
    const tokens = selected.filter((id) => !/^w-\d+$/.test(id));
    for (let first = 0; first < numbered.length;) {
      let last = first;
      while (last + 1 < numbered.length && Number(numbered[last + 1].slice(2)) === Number(numbered[last].slice(2)) + 1) last += 1;
      if (last - first >= 2) tokens.push(`${numbered[first]}..${numbered[last]}`);
      else tokens.push(...numbered.slice(first, last + 1));
      first = last + 1;
    }
    return tokens.join("+");
  }

  return { normalize, categoryLabel, getCategories, resolve, formatSelection };
})();
