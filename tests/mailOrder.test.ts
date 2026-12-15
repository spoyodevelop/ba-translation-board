import assert from "node:assert/strict";
import test from "node:test";
import { findMailOrder, isMailOrderOpen } from "../src/promo/mailOrder.ts";

const html = '<a href="https://witchform.com/payform/?uuid=ABCDEFGHIJ">폼</a>';
const deadlineOf = (text: string, publishedAt = "2026-12-15T00:00:00.000Z") =>
  findMailOrder({ html, text, publishedAt })?.deadline;

test("판매 폼 링크가 있는 글만 통판으로 본다", () => {
  assert.equal(
    findMailOrder({ html: "통판은 없어요", text: "통판은 없어요", publishedAt: "2026-12-15T00:00:00.000Z" }),
    null,
  );
  assert.equal(deadlineOf("통판 열었어요"), null);
});

test("작가마다 다르게 적은 마감일을 읽는다", () => {
  assert.equal(deadlineOf("통판은 12월 29일까지 진행하니"), "2026-12-29");
  assert.equal(deadlineOf("기한은 12월 31일 까지에요"), "2026-12-31");
  assert.equal(deadlineOf("12/27일 마감 후 일괄배송"), "2026-12-27");
  assert.equal(deadlineOf("12월 05일 ~ 12월 20일 자정까지 (배송: 12월 23일)"), "2026-12-20");
  assert.equal(deadlineOf("기간은 12월 15일~1월 14일 약 한달"), "2027-01-14");
});

test("마감이 하나로 정해지지 않거나 없는 날짜면 비워 둔다", () => {
  assert.equal(deadlineOf("12월 20일까지 예약, 1월 5일까지 입금"), null);
  assert.equal(deadlineOf("내일 모레까지만 받을게요"), null);
  assert.equal(deadlineOf("2월 31일까지"), null);
});

test("마감일 당일까지는 통판 중이다", () => {
  const order = { formUrl: "", deadline: "2026-12-29" };
  assert.equal(isMailOrderOpen(order, Date.parse("2026-12-29T23:59:00+09:00")), true);
  assert.equal(isMailOrderOpen(order, Date.parse("2026-12-30T00:00:00+09:00")), false);
});

test("폼 주소는 폼 번호만 뽑아 한 모양으로 만든다", () => {
  const formUrlOf = (link: string) =>
    findMailOrder({ html: `<a href="${link}">폼</a>`, text: "", publishedAt: "2026-12-15T00:00:00.000Z" })?.formUrl;
  const payForm = "https://witchform.com/payform/?uuid=ABCDEFGHIJ";
  assert.equal(formUrlOf(payForm), payForm);
  assert.equal(formUrlOf("https://witchform.com/payform/ABCDEFGHIJ"), payForm);
  assert.equal(formUrlOf("https://witchform.com/formViewer/payform.php?uuid=ABCDEFGHIJ&utm=1"), payForm);
  assert.equal(
    formUrlOf("https://witchform.com/deposit_form/1234567"),
    "https://witchform.com/deposit_form/1234567",
  );
  assert.equal(formUrlOf("https://witchform.com/"), undefined);
});
