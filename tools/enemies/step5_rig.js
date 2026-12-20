const P = require(process.env.CODIXEL + "/core/pixel.js");
const fs = require("fs");
const sprite = P.load("reference/hornet_final.png");
const rig = new P.Rig(sprite)
  .bone("body", null, 17, 17, 22, 21, 0)
  .bone("abdomen", "body", 21, 19, 23, 32, -1)
  .bone("head", "body", 14, 14, 8, 12, 1)
  .bone("wingB", "body", 21, 16, 33, 16, -3)
  .bone("wingF", "body", 19, 13, 34, 3, -2)
  .bind({ joint: 1, paint: {
    head: [[0, 3], [14.5, 3], [14.5, 18.5], [0, 18.5]],
    abdomen: [[21.5, 18.5], [30, 18.5], [30, 34], [15, 34], [15, 29], [19, 24]],
    wingB: [[20.5, 14.6], [35, 14.6], [35, 18], [20.5, 18]],
    wingF: [[17, 0], [36, 0], [36, 12.5], [24, 13.2], [17, 14.2]],
  } });
const grid = P.ruler(sprite, 8, { step: 4 });
rig.drawBones(grid, 0, 0, {}, { scale: 8 });
const own = P.ruler(rig.ownerMap(), 8, { step: 4 });
P.save(P.sheet([{ buf: grid, label: "BONES ON RULER", scale: 1 }, { buf: own, label: "OWNERS", scale: 1 }, rig.legend()], { cols: 3, gap: 8 }), "preview/rig_check.png");
module.exports = { rig, sprite };
