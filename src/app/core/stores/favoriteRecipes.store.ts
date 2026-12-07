import { signal } from '@angular/core';

// Ids de recetas favoritas del usuario. La fuente de verdad es la API;
// este signal es solo el reflejo en memoria (se carga con Recipe.loadFavorites()).
const favList = signal<number[]>([]);

export function setfavList(ids: number[]) {
  favList.set(ids);
}

export function addTofavList(id: number) {
  favList.update(current => current.includes(id) ? current : [...current, id]);
}

export function removeFromfavList(id: number) {
  favList.update(current => current.filter(item => item !== id));
}

export function clearfavList() {
  favList.set([]);
}

export function usefavList() {
  return favList;
}
