// 两张机制试验地图。坐标从左上角 (0,0) 起，门状态和探查次数留给每次运行单独记录。
(function (root) {
  'use strict';
  const sample = {
    version: 1,
    start: 'office',
    maps: [
      {
        id: 'office', name: '值班室', spawn: [5, 3],
        rows: [
          '###############',
          '#.....#......~#',
          '#.....#..##...#',
          '#.....#.......#',
          '#.............#',
          '#.....#.......#',
          '#..##.#..##...#',
          '#~....#......~#',
          '###############'
        ],
        objects: [
          {id:'cement', kind:'echo', x:6, y:3},
          {id:'officeDoor', kind:'door', x:6, y:4, open:false},
          {id:'cot', kind:'bed', x:3, y:3},
          {id:'toPlatform', kind:'portal', x:12, y:4, to:'platform', landings:[[2,4],[2,5]]}
        ]
      },
      {
        id: 'platform', name: '地铁站台', spawn: [2, 4],
        rows: [
          '###############',
          '#......#......#',
          '#..##..#......#',
          '#......#......#',
          '#.............#',
          '#......#......#',
          '#..##..#..##..#',
          '#~~~~~~#~~~~~~#',
          '###############'
        ],
        objects: [
          {id:'toOffice', kind:'portal', x:1, y:4, to:'office', landings:[[11,4],[11,5]]},
          {id:'bench', kind:'bed', x:4, y:4},
          {id:'ironDoor', kind:'door', x:7, y:4, open:false},
          {id:'lurker', kind:'monster', x:10, y:2, size:2}
        ]
      }
    ]
  };
  if (typeof module === 'object' && module.exports) module.exports = sample;
  else root.HCSample = sample;
})(globalThis);
