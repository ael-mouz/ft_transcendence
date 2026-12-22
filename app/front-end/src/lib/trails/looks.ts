/** You are always the first color, whatever your seat. Chosen to differ in brightness as well as in hue. */
export const riderColors = ['#ff4755', '#4fe3cf', '#ffc857', '#a98bff'];

export function colorOf(seat: number, you: number[], seats: number[]) {
  const order = [...you, ...seats.filter((other) => !you.includes(other))];
  return riderColors[order.indexOf(seat)] ?? riderColors[0];
}
