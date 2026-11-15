export function formatWon(amount: number): string {
  return `${amount.toLocaleString("ko-KR")}원`;
}

export function assetUrl(path: string): string {
  if (path.startsWith("data:") || path.startsWith("https://")) return path;
  return `${import.meta.env.BASE_URL}${path}`;
}
