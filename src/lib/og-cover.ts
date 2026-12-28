// opengraph-image 는 메타에 1200×630 PNG 라고 적는다. 그 표기와 어긋나 잘리는 표지는 공유 이미지로 쓰지 않는다.
export const OG_IMAGE_SIZE = { width: 1200, height: 630 };
export const OG_IMAGE_CONTENT_TYPE = "image/png";

const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
/** 1200:630 에서 벗어나도 되는 비율 */
const RATIO_TOLERANCE = 0.02;

/** 표지 파일을 그대로 공유 이미지로 쓸 수 있는지. PNG 이고 비율이 1200×630 과 비슷해야 한다. */
export function isShareCover(data: Buffer): boolean {
  if (data.length < 24 || !data.subarray(0, 8).equals(PNG_SIGNATURE)) return false;
  // PNG 의 첫 청크(IHDR)에 너비와 높이가 차례로 있다.
  const ratio = data.readUInt32BE(16) / data.readUInt32BE(20);
  return Math.abs(ratio / (1200 / 630) - 1) <= RATIO_TOLERANCE;
}
