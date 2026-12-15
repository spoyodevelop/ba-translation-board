import { createClient } from "@libsql/client/web";

// 첫 요청 때 연결한다. 설정이 빠졌어도 함수나 개발 서버가 시작부터 죽지 않고 조회 오류로 알린다.
export function createReadOnlyDatabase(env: NodeJS.ProcessEnv) {
  let client: ReturnType<typeof createClient> | undefined;
  return () => {
    if (client) return client;
    const url = env.TURSO_DATABASE_URL;
    const authToken = env.TURSO_READ_TOKEN;
    if (!url || !authToken)
      throw new Error("TURSO_DATABASE_URL과 TURSO_READ_TOKEN을 설정하세요.");
    if (!["libsql:", "https:"].includes(new URL(url).protocol))
      throw new Error("원격 DB 주소가 필요합니다.");
    const claims = JSON.parse(
      Buffer.from(authToken.split(".")[1], "base64url").toString(),
    ) as { a?: string };
    // Catch accidental worker credentials; Turso verifies the signature and enforces permissions.
    if (claims.a !== "ro")
      throw new Error("조회 API에는 읽기 전용 토큰을 설정하세요.");
    client = createClient({ url, authToken });
    return client;
  };
}
