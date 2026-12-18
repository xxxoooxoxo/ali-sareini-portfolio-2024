// Distances along the Lawn, in metres. Pavilion order determines the
// column layout and which upstairs windows are lit.
export const PAVILIONS = [60, 34, 8, -18, -42];
export const PAVILION_WIDTH = 13;
export const TERRACES = [[47, 76, 0], [-5, 47, 1], [-49, -5, 2]];
const ROOM_WIDTH = 6.5;

// A room texture contains a complete doorway and two windows. Fit whole
// repeats between the pavilion walls, leaving short end returns in brick.
export function roomSections(start, end) {
  const sections = [];
  function gap(a, b) {
    const count = Math.round((b - a) / ROOM_WIDTH);
    const limit = Math.min(b, a + count * ROOM_WIDTH);
    if (count) sections.push({ start: a, end: limit, rooms: count });
    if (limit < b) sections.push({ start: limit, end: b, rooms: 0 });
  }
  let cursor = start;
  for (const z of PAVILIONS.slice().reverse()) {
    const left = z - PAVILION_WIDTH / 2, right = z + PAVILION_WIDTH / 2;
    if (right <= cursor || left >= end) continue;
    if (cursor < left) gap(cursor, left);
    cursor = right;
  }
  if (cursor < end) gap(cursor, end);
  return sections;
}
