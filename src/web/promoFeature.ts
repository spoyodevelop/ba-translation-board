// 홍보는 아직 시제품이라 전용 개발 서버(vite.promo.config.ts)에서만 켠다.
export const promoEnabled = import.meta.env.VITE_PROMO_PROTOTYPE === "1";
