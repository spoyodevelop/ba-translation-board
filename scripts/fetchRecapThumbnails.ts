import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { characters } from "../src/characters/characterList.ts";
import { schoolNames } from "../src/recap/schools.ts";

// 결산과 학생 명부의 캐릭터 섬네일을 SchaleDB 그림에서 한 번만 받아 직접 호스팅한다.
// 핫링크는 SchaleDB 트래픽을 쓰고 경로가 바뀌면 깨지므로 피한다.
// SchaleDB에 없는 NPC와 학원은 건너뛰고 목록만 출력한다. 손으로 같은 경로에 넣으면 된다.

const SCHALE = "https://schaledb.com";
const OUTPUT_DIR = path.resolve(process.cwd(), "public/recap-2026/characters");
const SCHOOL_OUTPUT_DIR = path.resolve(process.cwd(), "public/recap-2026/schools");
// 가장 크게 쓰는 96px 표시를 2배 밀도로 채우는 크기. 원본은 200×226 상반신이고, 아이콘은 120px뿐이라 흐리다.
const SIZE = 192;
// 운영자가 직접 준비한 이미지다. SchaleDB에 나중에 생겨도 덮어쓰지 않는다.
const PROVIDED = new Set(["ikumi", "mami"]);
const CONCURRENCY = 4;
// 학원 엠블럼은 작게만 쓰므로 64px 정사각에 비율을 지켜 넣는다. 원본은 168×152 흰색 투명 PNG다.
const SCHOOL_SIZE = 64;
// SchaleDB 학원 아이콘 이름. 총학생회·샬레·크로노스는 SchaleDB에 없다.
const schaleSchoolIcons: Record<string, string> = {
  trinity: "Trinity",
  millennium: "Millennium",
  gehenna: "Gehenna",
  wildhunt: "WildHunt",
  redwinter: "RedWinter",
  abydos: "Abydos",
  highlander: "Highlander",
  srt: "SRT",
  odyssey: "Odyssey",
  hyakkiyako: "Hyakkiyako",
  shanhaijing: "Shanhaijing",
  valkyrie: "Valkyrie",
  arius: "Arius",
  others: "ETC",
};

type SchaleStudent = { Id: number; PathName: string; Name: string };

async function fetchStudents(): Promise<SchaleStudent[]> {
  const res = await fetch(`${SCHALE}/data/kr/students.min.json`);
  if (!res.ok) throw new Error(`학생 목록을 받지 못했어요. (${res.status})`);
  const data = (await res.json()) as Record<string, SchaleStudent> | SchaleStudent[];
  return Array.isArray(data) ? data : Object.values(data);
}

// 의상 버전도 같은 PathName 접두를 쓰지 않으므로, PathName이 같은 것 중 Id가 가장 작은 기본형을 고른다.
function baseStudentByPath(students: SchaleStudent[]): Map<string, SchaleStudent> {
  const byPath = new Map<string, SchaleStudent>();
  for (const student of [...students].sort((a, b) => a.Id - b.Id)) {
    if (!byPath.has(student.PathName)) byPath.set(student.PathName, student);
  }
  return byPath;
}

async function saveThumbnail(characterId: string, schaleId: number): Promise<number> {
  const res = await fetch(`${SCHALE}/images/student/collection/${schaleId}.webp`);
  const type = res.headers.get("content-type") ?? "";
  // 없는 경로도 200 HTML을 돌려주므로 상태 코드만으로는 알 수 없다.
  if (!res.ok || !type.startsWith("image/")) {
    throw new Error(`${characterId}(${schaleId}) 그림 ${res.status} ${type}`);
  }
  const output = await sharp(Buffer.from(await res.arrayBuffer()))
    .resize(SIZE, SIZE, { fit: "cover", position: "centre" })
    .webp({ quality: 72 })
    .toBuffer();
  await writeFile(path.join(OUTPUT_DIR, `${characterId}.webp`), output);
  return output.length;
}

async function saveSchoolEmblem(schoolId: string, iconName: string): Promise<number> {
  const res = await fetch(`${SCHALE}/images/schoolicon/${iconName}.png`);
  const type = res.headers.get("content-type") ?? "";
  // 없는 경로도 200 HTML을 돌려주므로 상태 코드만으로는 알 수 없다.
  if (!res.ok || !type.startsWith("image/")) {
    throw new Error(`${schoolId}(${iconName}) 엠블럼 ${res.status} ${type}`);
  }
  const output = await sharp(Buffer.from(await res.arrayBuffer()))
    .resize(SCHOOL_SIZE, SCHOOL_SIZE, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .webp({ quality: 85, alphaQuality: 90 })
    .toBuffer();
  await writeFile(path.join(SCHOOL_OUTPUT_DIR, `${schoolId}.webp`), output);
  return output.length;
}

async function fetchSchoolEmblems() {
  await mkdir(SCHOOL_OUTPUT_DIR, { recursive: true });
  const entries = Object.entries(schaleSchoolIcons);
  const results = await Promise.allSettled(
    entries.map(([schoolId, iconName]) => saveSchoolEmblem(schoolId, iconName)),
  );
  const failures = results.flatMap((r) => (r.status === "rejected" ? [String(r.reason)] : []));
  const totalBytes = results.reduce((sum, r) => sum + (r.status === "fulfilled" ? r.value : 0), 0);
  console.log(
    `학원 엠블럼 ${entries.length - failures.length}/${entries.length}개 저장, ` +
      `합계 ${(totalBytes / 1024).toFixed(1)}KB → ${SCHOOL_OUTPUT_DIR}`,
  );
  if (failures.length > 0) console.log(`실패:\n${failures.join("\n")}`);
  const missing = Object.keys(schoolNames).filter((id) => !(id in schaleSchoolIcons));
  console.log(
    `SchaleDB에 없는 학원 ${missing.length}곳 (같은 폴더에 {id}.webp로 넣으세요):\n` +
      missing.map((id) => `${id}\t${schoolNames[id]}`).join("\n"),
  );
}

async function fetchCharacterThumbnails() {
  const byPath = baseStudentByPath(await fetchStudents());
  const targets: { id: string; schaleId: number }[] = [];
  const missing: { id: string; name: string }[] = [];
  for (const character of characters) {
    if (PROVIDED.has(character.id)) continue;
    const student = byPath.get(character.id);
    if (student) targets.push({ id: character.id, schaleId: student.Id });
    else missing.push({ id: character.id, name: character.name });
  }

  await mkdir(OUTPUT_DIR, { recursive: true });
  let totalBytes = 0;
  const failures: string[] = [];
  for (let i = 0; i < targets.length; i += CONCURRENCY) {
    const results = await Promise.allSettled(
      targets.slice(i, i + CONCURRENCY).map((t) => saveThumbnail(t.id, t.schaleId)),
    );
    for (const result of results) {
      if (result.status === "fulfilled") totalBytes += result.value;
      else failures.push(String(result.reason));
    }
  }

  console.log(
    `섬네일 ${targets.length - failures.length}/${targets.length}개 저장, ` +
      `합계 ${(totalBytes / 1024).toFixed(1)}KB → ${OUTPUT_DIR}`,
  );
  if (failures.length > 0) console.log(`실패:\n${failures.join("\n")}`);
  console.log(
    `SchaleDB에 없는 캐릭터 ${missing.length}명 (같은 폴더에 {id}.webp로 넣으세요):\n` +
      missing.map((m) => `${m.id}\t${m.name}`).join("\n"),
  );
}

// 한쪽만 고칠 때 다른 쪽까지 다시 받지 않게 나눠 실행한다.
const target = process.argv[2];
if (target === "characters") await fetchCharacterThumbnails();
else if (target === "schools") await fetchSchoolEmblems();
else throw new Error("characters 또는 schools를 적어 주세요. 예: npm run recap:thumbnails -- characters");
