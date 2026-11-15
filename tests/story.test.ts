import assert from "node:assert/strict";
import { test } from "node:test";
import type { DescriptionBlock } from "../src/behavior/domain/types.ts";
import {
  groupStoryPages,
  insertStoryBlocks,
  moveStoryBlock,
  prepareStoryBlocks,
  reorderStoryBlock,
} from "../src/behavior/lib/story.ts";

const text = (id: string, content = id): DescriptionBlock => ({
  id,
  type: "text",
  content,
});
const separator = (id: string): DescriptionBlock => ({
  id,
  type: "page-break",
  content: "",
});
const ids = (blocks: DescriptionBlock[]) => blocks.map((block) => block.id);

test("사진·글을 처음·중간·끝에 삽입하고 원본·기존 ID와 배치를 보존한다", () => {
  const blocks = [
    text("a"),
    { ...text("b"), align: "right" as const, width: "half" as const },
  ];
  const image: DescriptionBlock = {
    id: "photo",
    type: "image",
    content: "images/knot-1.svg",
  };
  assert.deepEqual(ids(insertStoryBlocks(blocks, [image], 0)), [
    "photo",
    "a",
    "b",
  ]);
  assert.deepEqual(ids(insertStoryBlocks(blocks, [image], 1)), [
    "a",
    "photo",
    "b",
  ]);
  assert.deepEqual(ids(insertStoryBlocks(blocks, [image])), [
    "a",
    "b",
    "photo",
  ]);
  assert.deepEqual(ids(blocks), ["a", "b"]);
  assert.equal(insertStoryBlocks(blocks, [image], 1)[2], blocks[1]);
});

test("여러 사진을 한 위치에 넣으면 선택 순서를 유지한다", () => {
  const blocks = [text("a"), text("b")];
  const additions: DescriptionBlock[] = [
    { id: "image-1", type: "image", content: "images/1.jpg" },
    { id: "image-2", type: "image", content: "images/2.jpg" },
  ];
  assert.deepEqual(ids(insertStoryBlocks(blocks, additions, 1)), [
    "a",
    "image-1",
    "image-2",
    "b",
  ]);
});

test("드래그는 이동 전 삽입 위치를 기준으로 위·아래·맨끝 이동을 계산한다", () => {
  const blocks = [text("a"), text("b"), text("c"), text("d")];
  assert.deepEqual(ids(reorderStoryBlock(blocks, "a", 3)), [
    "b",
    "c",
    "a",
    "d",
  ]);
  assert.deepEqual(ids(reorderStoryBlock(blocks, "b", 4)), [
    "a",
    "c",
    "d",
    "b",
  ]);
  assert.deepEqual(ids(reorderStoryBlock(blocks, "d", 0)), [
    "d",
    "a",
    "b",
    "c",
  ]);
  assert.deepEqual(ids(blocks), ["a", "b", "c", "d"]);
  assert.equal(reorderStoryBlock(blocks, "b", 1), blocks);
  assert.equal(reorderStoryBlock(blocks, "b", 2), blocks);
  assert.equal(reorderStoryBlock(blocks, "missing", 0), blocks);
});

test("키보드·터치 이동 버튼은 한 칸씩 이동하고 경계를 넘지 않는다", () => {
  const blocks = [text("a"), text("b"), text("c")];
  assert.deepEqual(ids(moveStoryBlock(blocks, "b", -1)), ["b", "a", "c"]);
  assert.deepEqual(ids(moveStoryBlock(blocks, "b", 1)), ["a", "c", "b"]);
  assert.equal(moveStoryBlock(blocks, "a", -1), blocks);
  assert.equal(moveStoryBlock(blocks, "c", 1), blocks);
  assert.equal(moveStoryBlock(blocks, "missing", 1), blocks);
});

test("기존 text/image 자료는 메타데이터 변경 없이 한 장으로 보여준다", () => {
  const old: DescriptionBlock[] = [
    text("old-text"),
    { id: "old-image", type: "image", content: "images/knot-1.svg" },
  ];
  const before = structuredClone(old);
  assert.deepEqual(groupStoryPages(old), [old]);
  assert.deepEqual(old, before);
  assert.equal(old[0].align, undefined);
  assert.equal(old[1].width, undefined);
});

test("페이지 구분을 사진으로 해석하지 않고 빈 장과 연속 구분도 보존한다", () => {
  const blocks = [
    separator("start"),
    text("a"),
    separator("middle"),
    separator("empty"),
    text("b"),
    separator("end"),
  ];
  assert.deepEqual(groupStoryPages(blocks).map(ids), [
    [],
    ["a"],
    [],
    ["b"],
    [],
  ]);
  assert.deepEqual(groupStoryPages([]), [[]]);
});

test("삭제 후 나머지 이야기와 페이지 순서는 기존 ID로 연결된다", () => {
  const blocks = [text("a"), separator("page"), text("b"), text("c")];
  const removedText = blocks.filter((block) => block.id !== "b");
  assert.deepEqual(groupStoryPages(removedText).map(ids), [["a"], ["c"]]);
  const removedPage = blocks.filter((block) => block.id !== "page");
  assert.deepEqual(groupStoryPages(removedPage).map(ids), [["a", "b", "c"]]);
});

test("저장 준비는 빈 글·사진만 제외하고 구분·평문·메타데이터를 보존한다", () => {
  const content = "  <script>실행하지 않는 평문</script>\n글의 줄바꿈  ";
  const story: DescriptionBlock[] = [
    text("blank", "  "),
    { id: "empty-image", type: "image", content: "" },
    separator("page"),
    { ...text("keep", content), align: "center", width: "half" },
  ];
  const prepared = prepareStoryBlocks(story);
  assert.deepEqual(ids(prepared), ["page", "keep"]);
  assert.equal(prepared[1].content, content);
  assert.equal(prepared[1].align, "center");
  assert.equal(prepared[1].width, "half");
  assert.equal(story.length, 4);
});
