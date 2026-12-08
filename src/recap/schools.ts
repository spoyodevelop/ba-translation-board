export const schoolNames: Record<string, string> = {
  trinity: "트리니티 종합학원",
  millennium: "밀레니엄 사이언스 스쿨",
  gehenna: "게헨나 학원",
  wildhunt: "와일드헌트 예술학원",
  redwinter: "붉은겨울 연방학원",
  abydos: "아비도스 고등학교",
  highlander: "하이랜더 철도학원",
  srt: "SRT 특수학원",
  odyssey: "오디세이 해양고등학교",
  hyakkiyako: "백귀야행 연합학원",
  shanhaijing: "산해경 고급중학교",
  federal: "총학생회",
  valkyrie: "발키리 경찰학교",
  arius: "아리우스 분교",
  schale: "샬레",
  kronos: "크로노스 스쿨",
  others: "기타",
};

export function schoolDisplayName(schoolId: string | null): string {
  if (!schoolId) return "기타";
  return schoolNames[schoolId] ?? schoolId;
}
