/** 업로드 원본을 줄여 브라우저 저장 공간에 맞는 JPEG로 변환합니다. */
export async function readImage(file: File): Promise<string> {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
    throw new Error("JPG, PNG, WebP 이미지를 선택해 주세요.");
  }
  if (file.size > 10 * 1024 * 1024)
    throw new Error("10MB 이하 사진을 선택해 주세요.");

  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    const scale = Math.min(1, 1000 / Math.max(image.width, image.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(image.width * scale);
    canvas.height = Math.round(image.height * scale);
    const context = canvas.getContext("2d");
    if (!context) throw new Error("이미지를 처리할 수 없습니다.");
    context.fillStyle = "#f8f7f1";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    const result = canvas.toDataURL("image/jpeg", 0.8);
    if (result.length > 700_000)
      throw new Error(
        "사진이 너무 복잡해 저장 크기를 초과합니다. 더 작은 사진을 사용해 주세요.",
      );
    return result;
  } finally {
    URL.revokeObjectURL(url);
  }
}
