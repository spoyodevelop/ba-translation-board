// 창작 글은 말머리가 '창작' 하나라 목록 정보로는 만화를 가를 수 없다. 본문을 열지 않는 창작 탭 원칙에 따라
// 작성자가 제목에 단 표시로만 고른다. 표시 없이 올린 만화는 빠진다.
// 2026-12 창작 탭 제목에서 실제 쓰임을 보고 고른 표시다. '망가'(야망가·도망가)와 '네컷'(인생네컷)은 오탐이 많아 뺐다.
const comicMarker = /만화|만와|manhwa|manwha|4컷/i;
// 표시를 품었지만 만화 글이 아닌 단어다. 표시를 찾기 전에 지운다.
const notComicWords = /만화책/g;

export function isComicTitle(title: string): boolean {
  return comicMarker.test(title.replace(notComicWords, ""));
}
