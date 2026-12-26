import { readFile, writeFile, mkdir } from "node:fs/promises";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

const source = await readFile(new URL("../words.js", import.meta.url), "utf8");
const context = { window: {} };
vm.runInNewContext(source, context, { timeout: 1000 });
const sourceWords = context.window.defaultWords;
if (!Array.isArray(sourceWords) || !sourceWords.length) throw new Error("단어 데이터가 없습니다.");
const ids = new Set();
const words = sourceWords.map((word) => {
  for (const field of ["id", "kanji", "hiragana", "meaning", "tag"]) {
    if (typeof word[field] !== "string" || !word[field].trim()) throw new Error(`잘못된 단어: ${word.id}`);
  }
  if (ids.has(word.id)) throw new Error(`중복 단어 ID: ${word.id}`);
  ids.add(word.id);
  return {
    id: word.id,
    kanji: word.kanji,
    hiragana: word.hiragana,
    meaning: word.meaning,
    categories: [...new Set([word.tag, ...(word.extraTags || [])])]
  };
});
const output = process.argv[2] || fileURLToPath(new URL("../widget/words.json", import.meta.url));
await mkdir(dirname(output), { recursive: true });
await writeFile(output, JSON.stringify({ schemaVersion: 1, total: words.length, words }) + "\n");
console.log(`위젯 단어 ${words.length}개 내보내기 완료`);
