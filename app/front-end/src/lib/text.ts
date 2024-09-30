import en from '@/text/en.json';

type Keys<T> = { [K in keyof T & string]: T[K] extends string ? K : `${K}.${Keys<T[K]>}` }[keyof T & string];

export type TextKey = Keys<typeof en>;

/**
 * The words of the interface, from src/text/en.json. New screens read all their words this way, so that a
 * translation is one more file. "{name}" in a text is replaced by the value with that name.
 */
export function t(key: TextKey, values: Record<string, string | number> = {}): string {
  const text = key.split('.').reduce<any>((group, part) => group[part], en) as string;
  return text.replace(/\{(\w+)\}/g, (whole, name) => String(values[name] ?? whole));
}
