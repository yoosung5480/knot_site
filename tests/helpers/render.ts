import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { createElement } from "react";
import type { ComponentType } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter, Route, Routes } from "react-router";
import { createServer } from "vite";

const baseline = JSON.parse(
  await readFile(
    new URL("../fixtures/page-module-baseline.json", import.meta.url),
    "utf8",
  ),
);

/** 페이지 테스트가 자기 모듈의 URL을 전달합니다. 이 도우미는 페이지 구현을 import하지 않습니다. */
export async function createRenderer() {
  const previousWindow = Object.getOwnPropertyDescriptor(globalThis, "window");
  Object.assign(globalThis, {
    window: {
      SHOP_BRAND: {
        name: "정담은청",
        subtitle: "손으로 엮는 다정한 일상",
        description: "공방 소개",
      },
    },
  });
  const server = await createServer({
    server: { middlewareMode: true, watch: null, ws: false },
    appType: "custom",
  });
  async function load(file: URL) {
    return server.ssrLoadModule(fileURLToPath(file));
  }
  return {
    async render(file: URL, name: string, props: Record<string, unknown>) {
      const module = await load(file);
      return renderToStaticMarkup(
        createElement(MemoryRouter, {}, createElement(module[name], props)),
      );
    },
    async routeKey(
      file: URL,
      name: string,
      route: string,
      pathname: string,
      key = "default",
    ) {
      const module = await load(file);
      function Probe() {
        return String((module[name] as () => unknown)() ?? "");
      }
      return renderToStaticMarkup(
        createElement(
          MemoryRouter,
          {
            initialEntries: [
              {
                pathname: pathname.split("?")[0],
                search: pathname.includes("?")
                  ? "?" + pathname.split("?")[1]
                  : "",
                key,
              },
            ],
          },
          createElement(
            Routes,
            {},
            createElement(Route, {
              path: route,
              element: createElement(Probe as ComponentType),
            }),
          ),
        ),
      );
    },
    async close() {
      try {
        await server.close();
      } finally {
        if (previousWindow)
          Object.defineProperty(globalThis, "window", previousWindow);
        else Reflect.deleteProperty(globalThis, "window");
      }
    },
  };
}

/** 파일 이동으로 바뀌는 CSS 클래스 이름을 제외한 전체 HTML을 이전 출력과 비교합니다. */
export function assertBaseline(name: string, variant: number, html: string) {
  const digest = createHash("sha256")
    .update(html.replace(/ class="[^"]*"/g, ""))
    .digest("hex");
  assert.equal(
    digest,
    baseline.markup[name][variant],
    `${name} variant ${variant}: 이동 전 HTML 유지`,
  );
}
