import sharp from "sharp";

// 8MiB 안에서도 펼치면 매우 큰 이미지가 있어, 작은 서버의 메모리를 다 쓰지 않게 막는다.
const maxInputPixels = 60_000_000;

// 세로로 긴 메뉴판이 많아, 전체를 줄이는 대신 부스 이름이 있는 위쪽을 잘라 쓴다.
export function createPromoThumbnail(bytes: Uint8Array): Promise<Buffer> {
  return sharp(bytes, { limitInputPixels: maxInputPixels })
    .rotate()
    .resize(320, 400, { fit: "cover", position: "top" })
    .webp({ quality: 75 })
    .toBuffer();
}
