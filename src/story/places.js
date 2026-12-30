// Outdoor places [x, z, flat radius, height] and interior maps (1 char = 2.4 m).
export const PLACES = {
  village: [0, 0, 46, 4], road: [0, 52, 6, 4], inn: [0, -17, 4, 4], office: [27, -2, 4, 4], clinic: [-24, 8, 4, 4], trail: [50, -14, 4, 4.5],
  house: [80, -32, 14, 6], gate: [-52, -4, 8, 5], hut: [-52, -16, 7, 5], bridge: [-72, -8, 8, 5], forest: [-100, -12, 8, 6], camp: [-150, -46, 11, 9],
  towerA: [-120, 34, 6, 8], towerB: [-188, -6, 6, 12], towerC: [-122, -92, 6, 10], cave: [-198, -160, 13, 18],
  monastery: [16, -214, 25, 30], monroad: [6, -120, 5, 14], settlement: [188, -128, 40, 8], setroad: [118, -88, 5, 8],
  tower: [226, 58, 15, 24], towerroad: [186, -20, 5, 13], valleyroad: [0, 128, 5, 5], valley: [22, 212, 56, 2], sanctuary: [22, 262, 9, 2],
};
export const PATHS = [['road', 'village'], ['village', 'trail', 'house'], ['village', 'gate', 'bridge', 'forest', 'camp', 'cave'], ['gate', 'hut'], ['forest', 'towerA'], ['camp', 'towerB'], ['camp', 'towerC'],
  ['village', 'monroad', 'monastery'], ['house', 'setroad', 'settlement'], ['settlement', 'towerroad', 'tower'], ['road', 'valleyroad', 'valley', 'sanctuary']];
export const PLACE_NAMES = { village: 'Ashwood Village', hut: 'Ranger\'s hut', forest: 'Blackpine trailhead', monroad: 'Mountain road', setroad: 'Settlement road', house: 'Abandoned house', camp: 'Blackpine campsite', cave: 'Hollow Mountain', monastery: 'Monastery', settlement: 'Forgotten Settlement', tower: 'Watchtower', valley: 'Silent Valley' };

// # wall  . floor  _ pit  = crumbling floor  1-9 doors  @ entry  letters = anchors
export const DOORS = { 1: 'room4', 2: 'storage', 3: 'wall', 4: 'admin_key', 5: 'power', 6: 'archive_on', 7: 'clinic_cellar', 8: 'lens', 9: 'gears' };
export const INTERIORS = {
  inn: { name: 'Ashwood Inn', out: 'inn', style: 'wood', map: [
    '#############', '#r..#m..#..k#', '#..h#n..#...#', '##.####1###.#', '#...........#', '#.B.....t...#', '#...........#', '#.......w...#', '######@######'] },
  office: { name: 'Records Office', out: 'office', style: 'wood', map: ['###########', '#a...#..b.#', '#....#....#', '#.........#', '#..s.#..c.#', '#....######', '#@...######', '###########'] },
  house: { name: 'The House', out: 'house', style: 'dark', map: [
    '###############', '#c..#j..M.#s.o#', '#b..#p....#.h.#', '##.###.####...#', '#.........2...#', '#..t...d..#...#', '#.....x...#...#', '#......k..#####', '#####@#########'] },
  cave: { name: 'Hollow Mountain', out: 'cave', style: 'cave', map: [
    '####################', '#@..######..g....###', '#...######.......###', '##.#######...#######', '##.######..q########', '##..__.__......#####', '##..__.__..e...#####', '####...#######.#####',
    '####.f.#######.#####', '##############.#####', '########w......#####', '########.m.....#####', '###########3########', '#########..s...#####', '#########.o..v.#####', '####################'] },
  mon: { name: 'The Monastery', out: 'monastery', style: 'stone', map: ['###############', '#h....#.a...b.#', '#..x..#.......#', '#.............#', '#.....#.......#', '###.#####.#####', '#.............#', '#..l...n....c.#', '#.............#', '#######@#######'] },
  arch: { name: 'Underground Archive', out: 'settlement', outAt: [8, -30], style: 'concrete', map: ['##################', '#@...#....#..a...#', '#....#.b..#......#', '#....==...==.....#', '###.###.###..###.#', '#.c.....#....#d..#', '#.......4....#...#', '#.......#....==..#', '##################'] },
  comms: { name: 'Communications Room', out: 'tower', style: 'concrete', map: ['#########', '#r..o..l#', '#.......#', '#.......#', '#i..@...#', '#########'] },
  facility: { name: 'Facility', out: 'house', outZone: ['house', 'h'], style: 'lab', map: [
    '######################', '#@...#..p..#....n....#', '#....#.....#.........#', '#..........5....m....#', '#....#.....#.........#', '##.#####.#######.#####', '#....b.#.c.#..a..r...#', '#......#...#.........#', '#..q...#...#....k....#', '######################'] },
  shelter: { name: 'The Shelter', out: 'valley', outAt: [44, -4], style: 'dark', map: ['#######', '#w..t.#', '#.....#', '#..@..#', '#######'] },
  sanctuary: { name: 'The Hidden Sanctuary', out: 'sanctuary', style: 'lab', map: ['###############', '#......z......#', '#.............#', '#..v.......w..#', '#......t......#', '#.............#', '#......y......#', '#######6#######', '######...######', '######.s.######', '######...######', '######.e.######', '######...######', '######.@.######', '###############'] },
  clinic: { name: 'The Clinic', out: 'clinic', style: 'wood', map: ['###########', '#b..#..k..#', '#...#.....#', '#.........#', '#...#.....#', '#.d.###7###', '#...#..h..#', '#..@#..c..#', '###########'] },
  school: { name: 'School Cellar', out: 'settlement', outAt: [-22, -6], style: 'concrete', map: ['###############', '#@..#.........#', '#...#..m......#', '#.....p....l..#', '#...#.........#', '#...###8#######', '#.q.#....n....#', '###############'] },
  tunnel: { name: 'The Old Tunnel', out: 'village', style: 'cave', map: ['####################', '#@....#####....w..e#', '#....9.....###.....#', '#..g.#####.....#####', '####################'] },
  dream: { name: '...', out: 'inn', style: 'lab', map: ['#######', '#..z..#', '#.....#', '###.###', '###.###', '###.###', '###.###', '###.###', '###.###', '#.....#', '#..@..#', '#######'] },
  spare: { name: 'A House in Ashwood', out: 'village', style: 'wood', map: ['#########', '#p..#..c#', '#...#...#', '#.......#', '#.t.#..m#', '#..@#...#', '#########'] },
};
export const T = 2.4;
export const ZONE_ORIGIN = Object.fromEntries(Object.keys(INTERIORS).map((k, i) => [k, [2000 + i * 200, 0]]));
export function anchor(zone, ch) {
  const m = INTERIORS[zone].map; const [ox, oz] = ZONE_ORIGIN[zone];
  for (let r = 0; r < m.length; r++) { const c = m[r].indexOf(ch); if (c >= 0) return [ox + c * T, oz + r * T]; }
  throw new Error(`No anchor ${ch} in ${zone}`);
}
