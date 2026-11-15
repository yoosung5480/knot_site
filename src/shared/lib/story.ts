import type { DescriptionBlock } from "../domain/types.ts";

function insertionIndex(index: number, length: number): number {
  if (!Number.isInteger(index)) return length;
  return Math.max(0, Math.min(index, length));
}

/** index는 기존 블록 사이의 위치입니다. 0은 맨 앞, length는 맨 뒤입니다. */
export function insertStoryBlocks(
  blocks: DescriptionBlock[],
  additions: DescriptionBlock[],
  index = blocks.length,
): DescriptionBlock[] {
  const position = insertionIndex(index, blocks.length);
  return [
    ...blocks.slice(0, position),
    ...additions,
    ...blocks.slice(position),
  ];
}

/** 이동 전 배열의 삽입 위치를 받으므로 아래로 이동할 때 제거한 한 칸을 보정합니다. */
export function reorderStoryBlock(
  blocks: DescriptionBlock[],
  blockId: string,
  targetIndex: number,
): DescriptionBlock[] {
  const from = blocks.findIndex((block) => block.id === blockId);
  if (from < 0) return blocks;
  const gap = insertionIndex(targetIndex, blocks.length);
  const to = gap > from ? gap - 1 : gap;
  if (from === to) return blocks;
  const next = blocks.filter((block) => block.id !== blockId);
  next.splice(to, 0, blocks[from]);
  return next;
}

export function moveStoryBlock(
  blocks: DescriptionBlock[],
  blockId: string,
  direction: -1 | 1,
): DescriptionBlock[] {
  const from = blocks.findIndex((block) => block.id === blockId);
  const to = from + direction;
  if (from < 0 || to < 0 || to >= blocks.length) return blocks;
  return reorderStoryBlock(blocks, blockId, direction === 1 ? to + 1 : to);
}

/** 기존 text/image 배열도 그대로 한 장이 됩니다. 빈 장은 편집 중에도 유지합니다. */
export function groupStoryPages(
  blocks: DescriptionBlock[],
): DescriptionBlock[][] {
  const pages: DescriptionBlock[][] = [[]];
  for (const block of blocks) {
    if (block.type === "page-break") pages.push([]);
    else pages[pages.length - 1].push(block);
  }
  return pages;
}

/** 저장 시 빈 내용만 제외하며 페이지 구분과 정렬·폭·ID는 그대로 둡니다. */
export function prepareStoryBlocks(
  blocks: DescriptionBlock[],
): DescriptionBlock[] {
  return blocks.filter(
    (block) => block.type === "page-break" || block.content.trim(),
  );
}
