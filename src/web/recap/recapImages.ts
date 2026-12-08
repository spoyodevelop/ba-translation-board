// 섬네일과 엠블럼은 scripts/fetchRecapThumbnails.ts와 직접 넣은 이미지로 채운 정적 파일이다.
// 화면 컴포넌트와 공유 카드 PNG가 같은 경로를 쓰도록 여기서만 정한다.
// 출처는 public/licenses/recap-character-thumbnails.txt에 적는다.
export function characterThumbnailUrl(characterId: string): string {
  return `/recap-2026/characters/${characterId}.webp`;
}

export function schoolEmblemUrl(schoolId: string): string {
  return `/recap-2026/schools/${schoolId}.webp`;
}
