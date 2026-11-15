import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";

const root = fileURLToPath(new URL("../src", import.meta.url));

async function styleFiles(directory: string): Promise<string[]> {
  const entries = await readdir(directory, { withFileTypes: true });
  const groups = await Promise.all(
    entries.map((entry) => {
      const file = path.join(directory, entry.name);
      return entry.isDirectory()
        ? styleFiles(file)
        : Promise.resolve(file.endsWith(".css") ? [file] : []);
    }),
  );
  return groups.flat();
}

// 이 저장소의 중첩 @media/선택자를 펼쳐 CSS 파일 분리 전후의 선언과 적용 조건을 비교합니다.
// CSS 클래스 이름이나 파일 위치는 비교하지 않습니다.
function declarations(css: string): string[] {
  const text = css.replace(/\/\*[\s\S]*?\*\//g, "");
  const stack: string[] = [];
  const result: string[] = [];
  let cursor = 0;
  for (const token of text.matchAll(/[{}]/g)) {
    const content = text.slice(cursor, token.index).trim();
    if (token[0] === "{") {
      stack.push(content);
    } else {
      const selector = stack.pop()!;
      if (!selector.startsWith("@")) {
        const scope = stack.join(" ").replace(/\s+/g, " ");
        const body = content
          .replace(/\s+/g, " ")
          .replace(/\s*([:;])\s*/g, "$1");
        for (const part of selector.split(",")) {
          result.push(`${scope}|${part.trim()}|${body}`);
        }
      }
    }
    cursor = token.index + 1;
  }
  assert.equal(stack.length, 0, "CSS 블록이 닫혀야 합니다.");
  return result.sort();
}

test("페이지 이동·주문 결과 CSS 분리 후 기존 스타일 선언을 유지한다", async () => {
  const baseline: { styles: Record<string, string> } = JSON.parse(
    await readFile(
      new URL("./fixtures/page-module-baseline.json", import.meta.url),
      "utf8",
    ),
  );
  const files = await styleFiles(root);
  const current = new Map(
    await Promise.all(
      files.map(
        async (file) =>
          [path.basename(file), await readFile(file, "utf8")] as const,
      ),
    ),
  );
  for (const [name, css] of Object.entries(baseline.styles)) {
    if (name === "Checkout.module.css") continue;
    assert.equal(current.get(name), css, `${name}: 기존 CSS 원문 유지`);
  }
  assert.deepEqual(
    declarations(
      `${current.get("Checkout.module.css")}\n${current.get("OrderResult.module.css")}`,
    ),
    declarations(baseline.styles["Checkout.module.css"]),
    "주문서·주문 결과의 선택자, 선언, 미디어 조건 유지",
  );
});
