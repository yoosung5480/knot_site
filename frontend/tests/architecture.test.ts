import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { test } from "node:test";
import { checkPageBoundaries } from "./helpers/pageBoundaries.ts";

function moduleFiles(page = "landing"): Record<string, string> {
  const name = page
    .split("-")
    .map((part) => part[0].toUpperCase() + part.slice(1))
    .join("");
  const base = `src/pages/${page}/`;
  return {
    [`${base}index.ts`]: `export { ${name}Page } from "./${name}Page"; export type { ${name}Model } from "./types";`,
    [`${base}types.ts`]: `import type { Product } from "../../shared/domain/types"; export interface ${name}Model { product?: Product; }`,
    [`${base}${name}Page.tsx`]: `import { use${name} } from "./use${name}"; import { ${name}View } from "./${name}View";`,
    [`${base}${name}View.tsx`]: `import type { ${name}Model } from "./types"; import styles from "./${name}.module.css";`,
    [`${base}use${name}.ts`]: `import type { ${name}Model } from "./types"; import { useState } from "react";`,
    [`${base}${name}.module.css`]: ".page {}",
    "src/shared/domain/types.ts": "export interface Product { id: string; }",
  };
}

test("실제 소스가 Page Module v1.0의 구조·공개 진입점·의존성 방향을 지킨다", async () => {
  const files: Record<string, string> = {};
  for (const directory of ["src", "tests"]) {
    for (const relative of await readdir(directory, { recursive: true })) {
      if (!/\.(tsx?|css)$/.test(relative)) continue;
      const filename = path.posix.join(
        directory,
        relative.split(path.sep).join("/"),
      );
      files[filename] = await readFile(filename, "utf8");
    }
  }
  for (const page of [
    "landing",
    "product-detail",
    "seller",
    "checkout",
    "order-result",
    "not-found",
  ]) {
    assert(
      Object.hasOwn(files, `src/pages/${page}/index.ts`),
      `${page}: 페이지 공개 진입점이 필요합니다.`,
    );
  }
  assert(
    !Object.keys(files).some((file) =>
      /^src\/(behavior|design|app\/pages|app\/connectors)\//.test(file),
    ),
    "이전 디렉토리에 중복 구현을 남기지 않습니다.",
  );
  const issues = checkPageBoundaries(files);
  assert.deepEqual(
    issues,
    [],
    issues
      .map((issue) => `${issue.rule} ${issue.file}: ${issue.message}`)
      .join("\n"),
  );
});

test("공개 index 접근과 같은 모듈의 비공개 구현 테스트를 허용한다", () => {
  const files = {
    ...moduleFiles(),
    "src/app/App.tsx": 'import { LandingPage } from "../pages/landing";',
    "src/pages/landing/Landing.test.ts":
      'import { LandingView } from "./LandingView";',
  };
  assert.deepEqual(checkPageBoundaries(files), []);
});

const violations = [
  [
    "DIRECTION",
    "src/shared/hooks/useShop.ts",
    'import { App } from "../../app/App";',
  ],
  [
    "R-01",
    "tests/outside.test.ts",
    'import("../src/pages/landing/LandingView.tsx");',
  ],
  ["R-01", "src/app/App.tsx", 'import "../pages/landing/LandingView";'],
  [
    "R-01",
    "src/app/App.tsx",
    'import { LandingView } from "../pages/landing/LandingView.tsx";',
  ],
  [
    "R-01",
    "tests/outside.test.ts",
    'export { LandingView } from "../src/pages/landing/LandingView";',
  ],
  [
    "R-02",
    "src/pages/seller/useSeller.ts",
    'import { LandingPage } from "../landing/index.ts";',
  ],
  [
    "R-02",
    "src/shared/hooks/useShop.ts",
    'import { LandingPage } from "../../pages/landing";',
  ],
  [
    "R-03",
    "src/pages/landing/useLanding.ts",
    'import { App } from "../../app/App";',
  ],
  [
    "R-04",
    "src/pages/landing/LandingPage.tsx",
    'import { shopApi } from "../../shared/api/shopApi";',
  ],
  [
    "R-05",
    "src/pages/landing/LandingView.tsx",
    'import { useLanding } from "./useLanding";',
  ],
  [
    "R-06",
    "src/pages/landing/useLanding.ts",
    'import { LandingView } from "./LandingView";',
  ],
  [
    "R-07",
    "src/pages/landing/useLanding.ts",
    'import { Card } from "../../shared/ui/Card";',
  ],
  [
    "R-08",
    "src/pages/landing/LandingView.tsx",
    'import { shopApi } from "../../shared/api/shopApi";',
  ],
  [
    "R-08",
    "src/pages/landing/useLanding.ts",
    'import styles from "./Landing.module.css";',
  ],
  [
    "R-09",
    "src/pages/landing/types.ts",
    'import type { LandingModel } from "./useLanding";',
  ],
  [
    "R-09",
    "src/pages/landing/types.ts",
    'import { Product } from "../../shared/domain/types";',
  ],
  ["R-09", "src/pages/landing/types.ts", "export const state = {};"],
  [
    "R-10",
    "src/pages/landing/LandingView.tsx",
    'import { useState } from "react";',
  ],
  [
    "R-10",
    "src/pages/landing/LandingView.tsx",
    'import { useNavigate as navigate } from "react-router";',
  ],
  ["R-08", "src/pages/landing/LandingView.tsx", 'import React from "react";'],
  [
    "R-08",
    "src/pages/landing/LandingView.tsx",
    'import * as Router from "react-router";',
  ],
  [
    "R-08",
    "src/pages/landing/LandingView.tsx",
    'import { default as React } from "react";',
  ],
  [
    "R-09",
    "src/pages/landing/types.ts",
    'import type { State } from "../../shared/hooks/useShop";',
  ],
  [
    "R-09",
    "src/pages/landing/types.ts",
    'import type { ShopApi } from "../../shared/api/shopApi";',
  ],
  [
    "R-11",
    "src/pages/landing/index.ts",
    'export { LandingView } from "./LandingView";',
  ],
  ["R-11", "src/pages/landing/index.ts", 'export * from "./LandingPage";'],
  [
    "R-11",
    "src/pages/landing/index.ts",
    'export { LandingPage } from "./LandingPage"; export const state = {};',
  ],
  [
    "DYNAMIC",
    "src/pages/landing/useLanding.ts",
    'import("../seller/SellerPage.tsx");',
  ],
  [
    "DYNAMIC",
    "src/pages/landing/useLanding.ts",
    'require("../seller/SellerPage");',
  ],
  [
    "DYNAMIC",
    "src/pages/landing/useLanding.ts",
    'const message = `value: ${import("../seller/SellerPage")}`;',
  ],
] as const;

for (const [rule, file, source] of violations) {
  test(`${rule}: ${file}의 금지된 의존성을 차단한다 (${source})`, () => {
    const files = {
      ...moduleFiles(),
      ...moduleFiles("seller"),
      "src/app/App.tsx": "export function App() {}",
      "src/shared/api/shopApi.ts": "export const shopApi = {};",
      "src/shared/hooks/useShop.ts": "export interface State {}",
      "src/shared/ui/Card.tsx": "export function Card() {}",
      [file]: source,
    };
    assert(
      checkPageBoundaries(files).some(
        (issue) => issue.rule === rule && issue.file === file,
      ),
    );
  });
}

test("주석·일반 문자열의 import 예시는 의존성으로 오해하지 않는다", () => {
  const files = moduleFiles();
  files["src/pages/landing/useLanding.ts"] +=
    '\n// import("../seller/SellerPage")\n/* require("../seller") */\nconst sample = "import(ignored)";';
  assert.deepEqual(checkPageBoundaries(files), []);
});

test("상대 경로의 오타와 필수 파일 누락을 검출한다", () => {
  const files = moduleFiles();
  delete files["src/pages/landing/types.ts"];
  const issues = checkPageBoundaries(files);
  assert(issues.some((issue) => issue.rule === "STRUCTURE"));
  assert(issues.some((issue) => issue.rule === "RESOLUTION"));
});

test("공통 모듈을 거쳐 생긴 런타임 순환 의존성도 검출한다", () => {
  const files = {
    ...moduleFiles(),
    "src/shared/hooks/one.ts":
      'import { two } from "./two"; export const one = two;',
    "src/shared/hooks/two.ts":
      'import { one } from "./one"; export const two = one;',
  };
  assert(checkPageBoundaries(files).some((issue) => issue.rule === "CYCLE"));
});
