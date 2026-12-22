import { attackText, characterIds, CharacterId, characters as looks, characterText } from './arsenal';

export interface Character {
  id: CharacterId;
  name: string;
  image: string;
  /** The background of the portrait, so that a panel in this color continues the picture. */
  color: string;
  attack: { name: string; text: string };
}

const backgrounds: Record<CharacterId, string> = {
  lumen: '#cf3438',
  brakk: '#284852',
  tamsin: '#f2c544',
  nulla: '#1f304e',
  aldric: '#b91b3d',
  vireo: '#472169',
  rusk: '#bf4f28',
  oriel: '#36c3cc',
};

/** The characters as the screens before and after a match show them. */
export const characters: Character[] = characterIds.map((id) => ({
  id,
  name: characterText(id).name,
  image: looks[id].portrait,
  color: backgrounds[id],
  attack: attackText(looks[id].attack),
}));

export const characterOf = (id?: string | null) => characters.find((character) => character.id === id);

const key = 'character';

/** The one this player chose last. */
export function favourite() {
  try {
    return characterOf(localStorage.getItem(key))?.id ?? characters[0].id;
  } catch {
    return characters[0].id;
  }
}

export function keepFavourite(id: string) {
  try {
    localStorage.setItem(key, id);
  } catch {
    // Private windows can refuse to store
  }
}
