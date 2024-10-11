export interface Character {
  id: string;
  name: string;
  image: string;
  /** The background of the portrait, so that a panel in this color continues the picture. */
  color: string;
  attack: string;
  text: string;
}

const character = (place: number, name: string, color: string, attack: string, text: string): Character => ({
  id: name.toLowerCase(),
  name,
  image: `/assets/images/players/player-${place}.jpg`,
  color,
  attack,
  text,
});

export const characters: Character[] = [
  character(1, 'Lumen', '#cf3438', 'Blind Spot', 'The ball vanishes for a moment.'),
  character(2, 'Brakk', '#284852', 'Hammerfall', 'A much faster return.'),
  character(3, 'Tamsin', '#f2c544', 'Sunspin', 'A return that curves.'),
  character(4, 'Nulla', '#1f304e', 'Stasis', 'The rival’s paddle slows down.'),
  character(5, 'Aldric', '#b91b3d', 'Last Stand', 'A barrier behind your paddle.'),
  character(6, 'Vireo', '#472169', 'Crosswire', 'The rival’s controls swap.'),
  character(7, 'Rusk', '#bf4f28', 'Feint', 'The ball turns at the middle of the table.'),
  character(8, 'Oriel', '#36c3cc', 'Long Reach', 'Your paddle grows.'),
];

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
