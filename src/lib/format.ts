export function formatWon(amount: number): string {
  return `${amount.toLocaleString("ko-KR")}원`;
}

export function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "잠시 후 다시 시도해 주세요.";
}

export function assetUrl(path: string): string {
  if (path.startsWith("data:") || path.startsWith("https://")) return path;
  return `${import.meta.env.BASE_URL}${path}`;
}
