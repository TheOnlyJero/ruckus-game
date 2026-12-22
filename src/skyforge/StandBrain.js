import { DummyBrain } from '../ai/Brain.js';

/** a test opponent for SKYFORGE: it faces you and guards now and then, and never walks (so it cannot stroll off its island) */
export class StandBrain extends DummyBrain {
  think(me, foe, dt) { super.think(me, foe, dt); this.moveX = 0; }
}
