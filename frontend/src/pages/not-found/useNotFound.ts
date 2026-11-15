import type { NotFoundModel } from "./types";

export function useNotFound(): NotFoundModel {
  return {
    title: "페이지를 찾을 수 없어요.",
    homeLabel: "작품 둘러보기",
    homePath: "/",
  };
}
