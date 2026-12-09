import assert from "node:assert/strict";
import { test } from "node:test";
import { isComicTitle } from "../src/web/comicTitles.ts";

test("comic titles are picked by the markers authors put in creative titles", () => {
  const cases: [string, boolean][] = [
    ["[만화] 제설하는 레빗소대", true],
    ["만화,피폐) 환각 ~약을 깜빡한 선배~", true],
    ["이치카 4컷만화", true],
    ["[4컷] 티파티 파자마파티", true],
    ["겨울비.manhwa", true],
    ["후부키가 열심히 사는 순간.MANHWA", true],
    ["주리.manwha", true],
    ["노도카만와 쪄왔어", true],
    // 만화가 아닌 글이다.
    ["슈가러쉬 만화책 표지 그림", false],
    ["인생네컷 찍는 케이쨩과 아리스쨩", false],
    ["어딜1도망가 아루지도노", false],
    ["[그림] 히나", false],
  ];
  for (const [title, expected] of cases) assert.equal(isComicTitle(title), expected, title);
});
