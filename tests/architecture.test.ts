import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { test } from "node:test";

test("기능·디자인·연결부의 의존성 경계를 유지한다", async () => {
  const root = path.resolve("src");
  const contracts = path.join(root, "behavior/contracts");
  for (const relative of await readdir(root, { recursive: true })) {
    if (!/\.tsx?$/.test(relative)) continue;
    const filename = path.join(root, relative);
    const source = await readFile(filename, "utf8");
    const design = relative.startsWith("design/");
    const behavior = relative.startsWith("behavior/");
    if (behavior)
      assert(
        !filename.endsWith(".tsx"),
        `${relative}: 기능에 JSX를 두지 않습니다.`,
      );
    if (design)
      assert(
        !/\b(localStorage|shopApi)\b/.test(source),
        `${relative}: 직접 저장소·API 접근 금지`,
      );
    if (relative === "behavior/contracts.ts")
      assert(
        !source.includes("ReturnType"),
        "계약은 훅 구현으로부터 유도하지 않습니다.",
      );
    // Match static from-imports/re-exports and side-effect imports, including multiline declarations.
    const imports = [
      ...Array.from(
        source.matchAll(
          /\b(import|export)\s+(type\s+)?[^;"']*?\bfrom\s*["']([^"']+)["']/g,
        ),
        (match) => ({
          specifier: match[3],
          typeOnly: match[1] === "import" && Boolean(match[2]),
        }),
      ),
      ...Array.from(
        source.matchAll(/\bimport\s*["']([^"']+)["']/g),
        (match) => ({
          specifier: match[1],
          typeOnly: false,
        }),
      ),
    ];
    for (const { specifier, typeOnly } of imports) {
      if (specifier.startsWith(".")) {
        const target = path
          .resolve(path.dirname(filename), specifier)
          .replace(/\.tsx?$/, "");
        if (
          design &&
          !target.startsWith(path.join(root, "design") + path.sep)
        ) {
          assert.equal(
            target,
            contracts,
            `${relative}: 디자인은 기능의 contracts만 참조합니다.`,
          );
          assert(typeOnly, `${relative}: import type만 허용`);
        }
        if (behavior)
          assert(
            target.startsWith(path.join(root, "behavior") + path.sep),
            `${relative}: 기능은 디자인·연결부에 의존하지 않습니다.`,
          );
      } else {
        if (design || behavior)
          assert(
            ["react", "react-router"].includes(specifier),
            `${relative}: 허용하지 않은 외부 의존성 ${specifier}`,
          );
        if (
          /^behavior\/(api|data|domain|lib)\//.test(relative) ||
          relative === "behavior/contracts.ts"
        ) {
          assert.fail(
            `${relative}: 순수 기능·계약에서 외부 런타임 ${specifier} 참조 금지`,
          );
        }
      }
    }
    if (design || behavior)
      assert(
        !/\b(import|require)\s*\(/.test(source),
        `${relative}: 경계를 우회하는 동적 import 금지`,
      );
  }
});
