import type { PersonalRecap } from "../../recap/personalRecap.ts";
import { characterThumbnailUrl, schoolEmblemUrl } from "./recapImages.ts";
import { rankColor } from "./recapStyles.ts";

const W = 1080;
const H = 1440;

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function drawTruncated(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
) {
  if (ctx.measureText(text).width <= maxWidth) {
    ctx.fillText(text, x, y);
    return;
  }
  let out = text;
  while (out.length > 1 && ctx.measureText(`${out}…`).width > maxWidth) {
    out = out.slice(0, -1);
  }
  ctx.fillText(`${out}…`, x, y);
}

// 섬네일 하나를 못 불러와도 카드 저장은 이어가야 하므로 실패는 null로 돌려 이니셜로 대신한다.
function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const image = new Image();
    image.decoding = "async";
    image.onload = () => resolve(image);
    image.onerror = () => resolve(null);
    image.src = src;
  });
}

function drawCharacterThumb(
  ctx: CanvasRenderingContext2D,
  image: HTMLImageElement | null,
  name: string,
  cx: number,
  cy: number,
  size: number,
  fontStack: string,
) {
  const r = size / 2;
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  const plate = ctx.createRadialGradient(cx, cy - r * 0.3, 0, cx, cy, r);
  plate.addColorStop(0, "rgba(98, 198, 245, 0.22)");
  plate.addColorStop(1, "rgba(255, 255, 255, 0.05)");
  ctx.fillStyle = plate;
  ctx.fill();
  ctx.clip();
  if (image) {
    ctx.drawImage(image, cx - r, cy - r, size, size);
  } else {
    ctx.fillStyle = "#9b9da1";
    ctx.font = `800 ${Math.round(size * 0.42)}px ${fontStack}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(name.slice(0, 1), cx, cy);
  }
  ctx.restore();

  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.strokeStyle = "rgba(255, 255, 255, 0.14)";
  ctx.lineWidth = 2;
  ctx.stroke();
}

export async function exportPersonalRecapPng(
  personal: PersonalRecap,
  periodLabel: string,
): Promise<void> {
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const fontStack =
    '"Pretendard Variable", Pretendard, -apple-system, BlinkMacSystemFont, "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';

  const top3 = personal.topCharacters.slice(0, 3);
  const [top3Images, hiddenGemImage, topSchoolImage] = await Promise.all([
    Promise.all(top3.map((char) => loadImage(characterThumbnailUrl(char.id)))),
    personal.hiddenGem ? loadImage(characterThumbnailUrl(personal.hiddenGem.id)) : null,
    personal.topSchool ? loadImage(schoolEmblemUrl(personal.topSchool.id)) : null,
  ]);

  // 배경 그라데이션
  const bg = ctx.createRadialGradient(W * 0.92, H * 0.06, 40, W * 0.5, H * 0.35, H * 0.95);
  bg.addColorStop(0, "#1f3247");
  bg.addColorStop(0.36, "#18202c");
  bg.addColorStop(1, "#0e1117");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // 헤일로 링 장식
  ctx.save();
  ctx.strokeStyle = "rgba(98, 198, 245, 0.22)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(W - 90, 120, 220, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = "rgba(240, 207, 133, 0.24)";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(W - 90, 120, 165, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // 외곽 테두리
  roundRect(ctx, 44, 44, W - 88, H - 88, 42);
  ctx.strokeStyle = "rgba(240, 207, 133, 0.36)";
  ctx.lineWidth = 3;
  ctx.stroke();

  const padX = 96;
  const contentW = W - padX * 2;

  // 상단 메타
  ctx.fillStyle = "#62c6f5";
  ctx.font = `800 24px ${fontStack}`;
  ctx.fillText("SCHALE ARCHIVE · 2026 RECAP", padX, 128);

  ctx.fillStyle = "#9b9da1";
  ctx.font = `600 24px ${fontStack}`;
  ctx.textAlign = "right";
  ctx.fillText(periodLabel, W - padX, 128);
  ctx.textAlign = "left";

  // 칭호 배지
  const badgeText = `✦ ${personal.persona.badge}`;
  ctx.font = `800 24px ${fontStack}`;
  const badgeW = ctx.measureText(badgeText).width + 44;
  roundRect(ctx, padX, 166, badgeW, 50, 25);
  ctx.fillStyle = "rgba(240, 207, 133, 0.16)";
  ctx.fill();
  ctx.strokeStyle = "rgba(240, 207, 133, 0.45)";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = "#f0cf85";
  ctx.fillText(badgeText, padX + 22, 199);

  // 메인 칭호
  ctx.fillStyle = "#f4f6f8";
  ctx.font = `800 56px ${fontStack}`;
  drawTruncated(ctx, personal.persona.title, padX, 294, contentW);

  ctx.fillStyle = "#c2c7d0";
  ctx.font = `500 27px ${fontStack}`;
  drawTruncated(ctx, personal.persona.subtitle, padX, 344, contentW);

  // 3열 핵심 지표
  const kpiY = 392;
  const kpiGap = 22;
  const kpiW = (contentW - kpiGap * 2) / 3;
  const kpiH = 152;
  const kpis = [
    { val: `${personal.matchedStories.toLocaleString("ko-KR")}편`, label: "함께한 이야기" },
    { val: `${personal.uniqueCharactersMet}명`, label: "만난 학생" },
    {
      val: personal.busiestMonth ? personal.busiestMonth.label : "-",
      label: personal.busiestMonth
        ? `최다 열람 (${personal.busiestMonth.count}편)`
        : "가장 활발한 달",
    },
  ];
  kpis.forEach((item, i) => {
    const x = padX + i * (kpiW + kpiGap);
    roundRect(ctx, x, kpiY, kpiW, kpiH, 24);
    ctx.fillStyle = "rgba(12, 15, 22, 0.72)";
    ctx.fill();
    ctx.strokeStyle = "rgba(255, 255, 255, 0.1)";
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = "#ffffff";
    ctx.font = `800 46px ${fontStack}`;
    ctx.fillText(item.val, x + 28, kpiY + 76);

    ctx.fillStyle = "#9b9da1";
    ctx.font = `600 23px ${fontStack}`;
    ctx.fillText(item.label, x + 28, kpiY + 120);
  });

  // 번역 / 창작 비율 바
  const barY = 588;
  const trPct = Math.round((personal.translationRead / Math.max(personal.matchedStories, 1)) * 100);
  const crPct = 100 - trPct;
  ctx.fillStyle = "#d6d7d9";
  ctx.font = `700 24px ${fontStack}`;
  ctx.fillText(`번역 ${personal.translationRead}편 (${trPct}%)`, padX, barY);
  ctx.textAlign = "right";
  ctx.fillText(`창작 ${personal.creativeRead}편 (${crPct}%)`, W - padX, barY);
  ctx.textAlign = "left";

  roundRect(ctx, padX, barY + 18, contentW, 20, 10);
  ctx.fillStyle = "#1b202b";
  ctx.fill();
  const trW = Math.max(0, (contentW * trPct) / 100);
  if (trW > 0) {
    roundRect(ctx, padX, barY + 18, trW, 20, 10);
    ctx.fillStyle = "#62c6f5";
    ctx.fill();
  }
  if (crPct > 0) {
    const crX = padX + trW + (trW > 0 ? 6 : 0);
    const crW = Math.max(0, contentW - trW - (trW > 0 ? 6 : 0));
    roundRect(ctx, crX, barY + 18, crW, 20, 10);
    ctx.fillStyle = "#a7b2e6";
    ctx.fill();
  }

  // 내가 가장 자주 만나본 학생 Top 3
  const topY = 678;
  ctx.fillStyle = "#62c6f5";
  ctx.font = `800 22px ${fontStack}`;
  ctx.fillText("MY TOP STUDENTS", padX, topY);

  const maxC = top3[0]?.count ?? 1;
  top3.forEach((char, idx) => {
    const rowY = topY + 32 + idx * 96;
    roundRect(ctx, padX, rowY, contentW, 78, 20);
    ctx.fillStyle = idx === 0 ? "rgba(240, 207, 133, 0.12)" : "rgba(18, 22, 30, 0.72)";
    ctx.fill();
    ctx.strokeStyle =
      idx === 0 ? "rgba(240, 207, 133, 0.4)" : "rgba(255, 255, 255, 0.08)";
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = rankColor(idx + 1);
    ctx.font = `800 28px ${fontStack}`;
    ctx.fillText(`${idx + 1}위`, padX + 26, rowY + 49);

    drawCharacterThumb(ctx, top3Images[idx], char.name, padX + 132, rowY + 39, 68, fontStack);

    ctx.fillStyle = "#ffffff";
    ctx.font = `800 32px ${fontStack}`;
    drawTruncated(ctx, char.name, padX + 182, rowY + 50, 190);

    // 미니 바
    const trackX = padX + 390;
    const trackW = contentW - 550;
    roundRect(ctx, trackX, rowY + 32, trackW, 14, 7);
    ctx.fillStyle = "#11151d";
    ctx.fill();
    roundRect(ctx, trackX, rowY + 32, Math.max(24, (trackW * char.count) / maxC), 14, 7);
    ctx.fillStyle = idx === 0 ? "#f0cf85" : "#62c6f5";
    ctx.fill();

    ctx.fillStyle = "#e6e9ef";
    ctx.font = `700 28px ${fontStack}`;
    ctx.textAlign = "right";
    ctx.fillText(`${char.count}편`, W - padX - 26, rowY + 49);
    ctx.textAlign = "left";
  });

  // 하단 2열 하이라이트 (최애 학원 + 나만의 취향 픽)
  const boxY = 1020;
  const boxGap = 24;
  const boxW = (contentW - boxGap) / 2;
  const boxH = 196;

  // Box 1: 최애 학원
  roundRect(ctx, padX, boxY, boxW, boxH, 24);
  ctx.fillStyle = "rgba(18, 22, 30, 0.78)";
  ctx.fill();
  ctx.strokeStyle = "rgba(98, 198, 245, 0.3)";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = "#62c6f5";
  ctx.font = `800 22px ${fontStack}`;
  ctx.fillText("가장 자주 찾은 학원", padX + 30, boxY + 52);
  // 학원 이름이 길어 이름 줄과 겹치지 않게 라벨 줄 오른쪽 위에 둔다.
  if (topSchoolImage) {
    const emblemSize = 56;
    ctx.save();
    ctx.globalAlpha = 0.85;
    ctx.drawImage(topSchoolImage, padX + boxW - 24 - emblemSize, boxY + 20, emblemSize, emblemSize);
    ctx.restore();
  }
  ctx.fillStyle = "#ffffff";
  ctx.font = `800 36px ${fontStack}`;
  drawTruncated(
    ctx,
    personal.topSchool ? personal.topSchool.name : "아직 집계 중",
    padX + 30,
    boxY + 114,
    boxW - 60,
  );
  ctx.fillStyle = "#9b9da1";
  ctx.font = `600 24px ${fontStack}`;
  ctx.fillText(
    personal.topSchool
      ? `${personal.topSchool.count}편 · ${personal.topSchool.sharePct}%`
      : "",
    padX + 30,
    boxY + 158,
  );

  // Box 2: 나만의 취향 픽 또는 최애 단짝
  const box2X = padX + boxW + boxGap;
  roundRect(ctx, box2X, boxY, boxW, boxH, 24);
  ctx.fillStyle = "rgba(240, 207, 133, 0.1)";
  ctx.fill();
  ctx.strokeStyle = "rgba(240, 207, 133, 0.38)";
  ctx.lineWidth = 2;
  ctx.stroke();

  if (personal.hiddenGem) {
    ctx.fillStyle = "#f0cf85";
    ctx.font = `800 22px ${fontStack}`;
    ctx.fillText(`✦ 나만의 취향 픽 (전체 ${personal.hiddenGem.globalRank}위)`, box2X + 30, boxY + 52);
    const thumbSize = 104;
    drawCharacterThumb(
      ctx,
      hiddenGemImage,
      personal.hiddenGem.name,
      box2X + boxW - 30 - thumbSize / 2,
      boxY + 118,
      thumbSize,
      fontStack,
    );
    ctx.fillStyle = "#ffffff";
    ctx.font = `800 38px ${fontStack}`;
    drawTruncated(
      ctx,
      personal.hiddenGem.name,
      box2X + 30,
      boxY + 114,
      boxW - 60 - thumbSize - 16,
    );
    ctx.fillStyle = "#d6d7d9";
    ctx.font = `600 24px ${fontStack}`;
    ctx.fillText(`내 서재에서 ${personal.hiddenGem.count}편 열람`, box2X + 30, boxY + 158);
  } else if (personal.topDuos[0]) {
    const duo = personal.topDuos[0];
    ctx.fillStyle = "#f0cf85";
    ctx.font = `800 22px ${fontStack}`;
    ctx.fillText("✦ 자주 함께 본 단짝", box2X + 30, boxY + 52);
    ctx.fillStyle = "#ffffff";
    ctx.font = `800 34px ${fontStack}`;
    drawTruncated(
      ctx,
      `${duo.firstName} & ${duo.secondName}`,
      box2X + 30,
      boxY + 114,
      boxW - 60,
    );
    ctx.fillStyle = "#d6d7d9";
    ctx.font = `600 24px ${fontStack}`;
    ctx.fillText(`${duo.count}편 함께 등장`, box2X + 30, boxY + 158);
  } else {
    ctx.fillStyle = "#f0cf85";
    ctx.font = `800 22px ${fontStack}`;
    ctx.fillText("✦ 팔로우 원작 작가", box2X + 30, boxY + 52);
    ctx.fillStyle = "#ffffff";
    ctx.font = `800 38px ${fontStack}`;
    ctx.fillText(`${personal.followedArtistCount}명`, box2X + 30, boxY + 114);
  }

  // 푸터 워터마크
  ctx.fillStyle = "rgba(255, 255, 255, 0.14)";
  ctx.fillRect(padX, 1280, contentW, 2);
  ctx.fillStyle = "#9b9da1";
  ctx.font = `600 24px ${fontStack}`;
  ctx.fillText("블루아카이브 번역·창작 탭 모아보기", padX, 1334);
  ctx.textAlign = "right";
  ctx.fillStyle = "#62c6f5";
  ctx.fillText("ba-translation-board.vercel.app", W - padX, 1334);

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/png"),
  );
  if (!blob) return;

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "kivotos-recap-2026.png";
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
