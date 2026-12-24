// 학생 이름은 모두 한글로 끝난다.
function hasFinalConsonant(name: string): boolean {
  return (name.charCodeAt(name.length - 1) - 0xac00) % 28 > 0;
}

export function withSubjectParticle(name: string): string {
  return `${name}${hasFinalConsonant(name) ? "이" : "가"}`;
}

export function withObjectParticle(name: string): string {
  return `${name}${hasFinalConsonant(name) ? "을" : "를"}`;
}
