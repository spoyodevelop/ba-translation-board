import { promoAuthorKey } from "./types.ts";
import type { Promo } from "./types.ts";

// 관심 작가 한 명이 쓰는 작성자 키들이다(promoAuthorKey). 양쪽 사이트에 올린 작가는 키가 두 개다.
// 묶어 두어야 다음 홍보를 한쪽에만 올려도 알아보고, 해제할 때 반대쪽 키가 남지 않는다.
export type FavoriteArtist = string[];

export function promoArtist(promo: Promo): FavoriteArtist {
  return [...new Set(promo.links.map((link) => promoAuthorKey(link.source, link.author)))];
}

const isSameArtist = (a: FavoriteArtist, b: FavoriteArtist) => a.some((key) => b.includes(key));

export function addFavorite(favorites: FavoriteArtist[], artist: FavoriteArtist): FavoriteArtist[] {
  const same = favorites.filter((favorite) => isSameArtist(favorite, artist));
  return [...removeFavorite(favorites, artist), [...new Set([...same.flat(), ...artist])]];
}

export function removeFavorite(
  favorites: FavoriteArtist[],
  artist: FavoriteArtist,
): FavoriteArtist[] {
  return favorites.filter((favorite) => !isSameArtist(favorite, artist));
}

export function createFavoriteCheck(favorites: FavoriteArtist[]): (promo: Promo) => boolean {
  const keys = new Set(favorites.flat());
  return (promo) => promoArtist(promo).some((key) => keys.has(key));
}
