// Level 0: a 4-screen test course. All numbers are pixels. y is "height above the floor top".
export const LEVEL = {
  width: 1920,
  floors: [            // [x, width]  (the gaps between them are pits)
    [0, 700], [790, 500], [1370, 550],
  ],
  platforms: [         // [x, height above floor, width]
    [240, 37, 84],     // a standing jump reaches this
    [380, 76, 84],     // reached from the platform above
    [520, 37, 70],
    [900, 37, 84],
    [1020, 76, 84],
    [1140, 115, 84],
    [1480, 37, 60],
    [1560, 76, 60],
    [1660, 118, 110],  // needs the stairs or a good running jump
  ],
  spawn: 60,
};
