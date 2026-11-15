import path from "node:path";

export interface BoundaryIssue {
  rule: string;
  file: string;
  message: string;
}

interface Token {
  value: string;
  string?: boolean;
}

interface Dependency {
  specifier: string;
  typeOnly: boolean;
  declaration: Token[];
}

// A small lexical scanner, not a TypeScript parser. Strings/comments are skipped;
// template interpolation is scanned as code so it cannot hide import()/require().
function tokenize(source: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;
  function code(interpolation = false) {
    let braces = 0;
    while (i < source.length) {
      const char = source[i];
      if (/\s/.test(char)) {
        i++;
        continue;
      }
      if (source.startsWith("//", i)) {
        i = source.indexOf("\n", i + 2);
        if (i < 0) i = source.length;
        continue;
      }
      if (source.startsWith("/*", i)) {
        const end = source.indexOf("*/", i + 2);
        i = end < 0 ? source.length : end + 2;
        continue;
      }
      if (char === "'" || char === '"') {
        const quote = char;
        const start = ++i;
        while (i < source.length && source[i] !== quote) {
          i += source[i] === "\\" ? 2 : 1;
        }
        tokens.push({ value: source.slice(start, i), string: true });
        i++;
        continue;
      }
      if (char === "`") {
        i++;
        while (i < source.length && source[i] !== "`") {
          if (source[i] === "\\") i += 2;
          else if (source.startsWith("${", i)) {
            i += 2;
            code(true);
          } else i++;
        }
        i++;
        continue;
      }
      if (char === "}" && interpolation && braces === 0) {
        i++;
        return;
      }
      if (char === "{") braces++;
      if (char === "}") braces--;
      const word = /^[A-Za-z_$][\w$]*/.exec(source.slice(i));
      if (word) {
        tokens.push({ value: word[0] });
        i += word[0].length;
      } else {
        tokens.push({ value: char });
        i++;
      }
    }
  }
  code();
  return tokens;
}

function dependencies(tokens: Token[]) {
  const found: Dependency[] = [];
  let dynamic = false;
  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i];
    if (token.string) continue;
    const next = tokens[i + 1]?.value;
    if (
      (token.value === "import" || token.value === "require") &&
      next === "("
    ) {
      dynamic = true;
      if (tokens[i + 2]?.string) {
        found.push({
          specifier: tokens[i + 2].value,
          typeOnly: false,
          declaration: tokens.slice(i, i + 4),
        });
      }
      continue;
    }
    if (token.value === "import" && tokens[i + 1]?.string) {
      found.push({
        specifier: next,
        typeOnly: false,
        declaration: tokens.slice(i, i + 2),
      });
      i++;
      continue;
    }
    const importing = token.value === "import" && next !== "." && next !== "(";
    const exporting =
      token.value === "export" && ["{", "*", "type"].includes(next);
    if (!importing && !exporting) continue;
    let cursor = i + 1;
    while (
      cursor < tokens.length &&
      ![";", "from"].includes(tokens[cursor].value)
    )
      cursor++;
    if (tokens[cursor]?.value !== "from" || !tokens[cursor + 1]?.string)
      continue;
    found.push({
      specifier: tokens[cursor + 1].value,
      typeOnly: next === "type",
      declaration: tokens.slice(i, cursor + 2),
    });
    i = cursor + 1;
  }
  return { found, dynamic };
}

const pageOf = (file: string) => /^src\/pages\/([^/]+)\//.exec(file)?.[1];
const isTest = (file: string) => /\.test\.tsx?$/.test(file);
const pascal = (name: string) =>
  name
    .split("-")
    .map((part) => part[0].toUpperCase() + part.slice(1))
    .join("");

function resolve(
  file: string,
  specifier: string,
  files: Record<string, string>,
) {
  const target = path.posix.normalize(
    path.posix.join(path.posix.dirname(file), specifier),
  );
  return [
    target,
    `${target}.ts`,
    `${target}.tsx`,
    `${target}/index.ts`,
    `${target}/index.tsx`,
  ].find((candidate) => Object.hasOwn(files, candidate));
}

/** Checks import contracts; R-10 state ownership still needs behavior tests/review. */
export function checkPageBoundaries(
  files: Record<string, string>,
): BoundaryIssue[] {
  const issues: BoundaryIssue[] = [];
  const graph = new Map<string, string[]>();
  const add = (rule: string, file: string, message: string) =>
    issues.push({ rule, file, message });
  const pages = new Set(
    Object.keys(files)
      .map(pageOf)
      .filter((page): page is string => Boolean(page)),
  );
  for (const page of pages) {
    const name = pascal(page);
    for (const required of [
      "index.ts",
      "types.ts",
      `${name}Page.tsx`,
      `${name}View.tsx`,
      `use${name}.ts`,
      `${name}.module.css`,
    ]) {
      const filename = `src/pages/${page}/${required}`;
      if (!Object.hasOwn(files, filename))
        add("STRUCTURE", filename, "필수 Page Module 파일이 없습니다.");
    }
  }

  for (const [file, source] of Object.entries(files)) {
    if (!/\.tsx?$/.test(file) || file.endsWith(".d.ts")) continue;
    const page = pageOf(file);
    const ownDir = page ? `src/pages/${page}/` : "";
    const name = page ? pascal(page) : "";
    const base = path.posix.basename(file);
    const pageFile = page && base === `${name}Page.tsx`;
    const hookFile = page && base === `use${name}.ts`;
    const viewFile = page && /View\.tsx$/.test(base);
    const typesFile = page && base === "types.ts";
    const indexFile = page && base === "index.ts";
    const tokens = tokenize(source);
    const { found, dynamic } = dependencies(tokens);
    const production = file.startsWith("src/") && !isTest(file);
    if (production) graph.set(file, []);
    if (production && dynamic)
      add(
        "DYNAMIC",
        file,
        "정적 경계를 우회하는 import()/require()는 허용하지 않습니다.",
      );
    if (typesFile) {
      if (
        tokens.some(
          (token) =>
            !token.string &&
            [
              "const",
              "let",
              "var",
              "function",
              "class",
              "enum",
              "ReturnType",
            ].includes(token.value),
        )
      ) {
        add("R-09", file, "types.ts는 명시적인 타입 계약만 선언합니다.");
      }
    }
    if (indexFile) {
      const remaining = [...tokens];
      for (const dependency of found) {
        const start = remaining.indexOf(dependency.declaration[0]);
        if (start >= 0) remaining.splice(start, dependency.declaration.length);
        const target = resolve(file, dependency.specifier, files);
        const publicPage =
          target === `${ownDir}${name}Page.tsx` && !dependency.typeOnly;
        const publicTypes =
          target === `${ownDir}types.ts` && dependency.typeOnly;
        const values = dependency.declaration.map((token) => token.value);
        if (
          values[0] !== "export" ||
          values.includes("*") ||
          (!publicPage && !publicTypes)
        ) {
          add(
            "R-11",
            file,
            "index.ts는 Page와 공개 타입만 명시적으로 재수출합니다.",
          );
        }
        if (
          publicPage &&
          values
            .slice(2, values.indexOf("}"))
            .some((value) => ![name + "Page", ","].includes(value))
        ) {
          add("R-11", file, "Page 이외의 구현을 공개할 수 없습니다.");
        }
      }
      if (remaining.some((token) => token.value !== ";"))
        add(
          "R-11",
          file,
          "index.ts에서 구현·상태·추가 export를 선언할 수 없습니다.",
        );
    }

    for (const dependency of found) {
      const { specifier, typeOnly, declaration } = dependency;
      if (specifier.includes("\\")) {
        add("RESOLUTION", file, "이스케이프된 모듈 경로는 허용하지 않습니다.");
        continue;
      }
      if (!specifier.startsWith(".")) {
        if (page && !isTest(file)) {
          if (
            pageFile ||
            indexFile ||
            typesFile ||
            !["react", "react-router"].includes(specifier)
          ) {
            add(
              typesFile ? "R-09" : "R-04",
              file,
              `허용하지 않은 외부 의존성: ${specifier}`,
            );
          }
          if (
            viewFile &&
            !typeOnly &&
            ["react", "react-router"].includes(specifier)
          ) {
            if (declaration.some((token) => /^use[A-Z]/.test(token.value))) {
              add(
                "R-10",
                file,
                "React·라우터 Hook은 usePage.ts에서 소유합니다.",
              );
            }
            if (
              declaration[1]?.value !== "{" ||
              declaration.some((token) => token.value === "default")
            ) {
              add(
                "R-08",
                file,
                "View는 이름이 명확한 UI 요소만 import하며 default/namespace import는 허용하지 않습니다.",
              );
            }
          }
        }
        continue;
      }
      const target = resolve(file, specifier, files);
      if (!target) {
        add("RESOLUTION", file, `찾을 수 없는 상대 경로: ${specifier}`);
        continue;
      }
      if (production && !typeOnly && /\.tsx?$/.test(target) && !isTest(target))
        graph.get(file)?.push(target);
      const targetPage = pageOf(target);
      if (targetPage && targetPage !== page) {
        if (page || file.startsWith("src/shared/"))
          add(
            "R-02",
            file,
            `페이지 간 또는 shared→page 의존성 금지: ${target}`,
          );
        else if (target !== `src/pages/${targetPage}/index.ts`)
          add(
            "R-01",
            file,
            `페이지 공개 index를 통해서만 접근합니다: ${target}`,
          );
      }
      if (file.startsWith("src/shared/") && target.startsWith("src/app/")) {
        add(
          "DIRECTION",
          file,
          `공통 모듈은 App 조율 계층에 의존하지 않습니다: ${target}`,
        );
      }
      if (!page || isTest(file)) continue;
      if (/^src\/app\//.test(target))
        add("R-03", file, `페이지는 App 계층을 참조하지 않습니다: ${target}`);
      if (targetPage && targetPage !== page) continue;
      const local = target.startsWith(ownDir);
      if (
        pageFile &&
        ![
          `${ownDir}use${name}.ts`,
          `${ownDir}${name}View.tsx`,
          `${ownDir}types.ts`,
        ].includes(target)
      ) {
        add(
          "R-04",
          file,
          `Page는 자신의 Hook/View/타입만 결합합니다: ${target}`,
        );
      }
      if (hookFile && /View\.tsx$/.test(target))
        add("R-06", file, `Hook→View 의존성 금지: ${target}`);
      if (viewFile && /\/use[^/]+\.tsx?$/.test(target))
        add("R-05", file, `View→Hook 의존성 금지: ${target}`);
      if (
        hookFile &&
        !(
          target === `${ownDir}types.ts` ||
          /^src\/shared\/(api|domain|data|hooks|lib)\//.test(target) ||
          target === "src/shared/types.ts"
        )
      ) {
        add(
          "R-07",
          file,
          `Hook은 자신의 타입과 공통 기능만 참조합니다: ${target}`,
        );
      }
      if (
        viewFile &&
        !(
          target === `${ownDir}types.ts` ||
          (local &&
            (/View\.tsx$/.test(target) || target.endsWith(".module.css"))) ||
          target.startsWith("src/shared/ui/")
        )
      ) {
        add(
          "R-08",
          file,
          `View는 자신의 타입/CSS/UI와 공통 UI만 참조합니다: ${target}`,
        );
      }
      const commonTypes =
        /^src\/shared\/(?:.*\/)?types\.ts$/.test(target) ||
        /^src\/shared\/domain\/[^/]*types[^/]*\.ts$/i.test(target);
      if (typesFile && (!typeOnly || !commonTypes))
        add(
          "R-09",
          file,
          `types.ts는 공통 타입만 import type으로 참조합니다: ${target}`,
        );
      if (local && target.endsWith(".module.css") && !viewFile)
        add("R-08", file, "페이지 CSS는 View에서만 참조합니다.");
      if (local && target === `${ownDir}${name}Page.tsx` && !indexFile)
        add("R-04", file, "Page는 공개 index에서만 참조합니다.");
      if (local && target === `${ownDir}use${name}.ts` && !pageFile)
        add("R-04", file, "페이지 Hook은 Page에서만 참조합니다.");
      if (local && target === `${ownDir}${name}View.tsx` && !pageFile)
        add("R-04", file, "페이지 최상위 View는 Page에서만 참조합니다.");
    }
  }

  const visiting = new Set<string>();
  const visited = new Set<string>();
  function visit(file: string, chain: string[]) {
    if (visiting.has(file)) {
      add("CYCLE", file, [...chain, file].join(" → "));
      return;
    }
    if (visited.has(file)) return;
    visiting.add(file);
    for (const target of graph.get(file) ?? []) visit(target, [...chain, file]);
    visiting.delete(file);
    visited.add(file);
  }
  for (const file of graph.keys()) visit(file, []);
  return issues;
}
