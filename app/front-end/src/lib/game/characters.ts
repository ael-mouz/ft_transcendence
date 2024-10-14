export interface Character {
  id: string;
  name: string;
  image: string;
  /** The background of the portrait, so that a panel in this color continues the picture. */
  color: string;
  /** What the character can do in a match, and how it works. */
  attack?: { name: string; text: string };
}

const character = (place: number, name: string, color: string): Character => ({
  id: name.toLowerCase(),
  name,
  image: `/assets/images/players/player-${place}.jpg`,
  color,
});

export const characters: Character[] = [
  character(1, 'Lumen', '#cf3438'),
  character(2, 'Brakk', '#284852'),
  character(3, 'Tamsin', '#f2c544'),
  character(4, 'Nulla', '#1f304e'),
  character(5, 'Aldric', '#b91b3d'),
  character(6, 'Vireo', '#472169'),
  character(7, 'Rusk', '#bf4f28'),
  character(8, 'Oriel', '#36c3cc'),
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
