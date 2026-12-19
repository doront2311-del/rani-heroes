// Numbers 1-10: strokes in a 100x100 box and spoken names (with niqqud, for voice only).
import type { Stroke } from "./letters.ts";

const zero = (cx: number, cy: number, rx: number, ry: number): Stroke => {
  const pts: Stroke = [];
  for (let i = 0; i <= 24; i++) {
    const a = -Math.PI / 2 - (i / 24) * Math.PI * 2;
    pts.push([Math.round((cx + rx * Math.cos(a)) * 10) / 10, Math.round((cy + ry * Math.sin(a)) * 10) / 10]);
  }
  return pts;
};

export interface NumberDef {
  n: number;
  name: string;
  strokes: Stroke[];
}

export const NUMBERS: Record<number, NumberDef> = {
  1: { n: 1, name: "אַחַת", strokes: [[[40, 30], [56, 14], [56, 86]]] },
  2: { n: 2, name: "שְׁתַּיִם", strokes: [[[28, 30], [36, 18], [50, 14], [64, 18], [72, 30], [68, 46], [28, 86], [76, 86]]] },
  3: { n: 3, name: "שָׁלוֹשׁ", strokes: [[[28, 22], [50, 14], [70, 22], [70, 38], [50, 49], [70, 60], [72, 76], [50, 87], [28, 80]]] },
  4: { n: 4, name: "אַרְבַּע", strokes: [[[54, 14], [24, 62], [78, 62]], [[62, 14], [62, 88]]] },
  5: { n: 5, name: "חָמֵשׁ", strokes: [[[33, 15], [29, 45], [50, 39], [70, 50], [72, 70], [55, 87], [28, 80]], [[33, 15], [72, 15]]] },
  6: { n: 6, name: "שֵׁשׁ", strokes: [[[66, 15], [42, 28], [28, 58], [34, 82], [54, 87], [70, 72], [66, 55], [46, 51], [30, 62]]] },
  7: { n: 7, name: "שֶׁבַע", strokes: [[[26, 15], [74, 15], [42, 88]]] },
  8: { n: 8, name: "שְׁמוֹנֶה", strokes: [[[66, 22], [50, 13], [32, 22], [35, 40], [65, 58], [70, 76], [50, 88], [30, 76], [35, 58], [65, 40], [68, 22]]] },
  9: { n: 9, name: "תֵּשַׁע", strokes: [[[68, 30], [55, 15], [35, 19], [29, 34], [40, 48], [60, 45], [68, 30], [68, 88]]] },
  10: { n: 10, name: "עֶשֶׂר", strokes: [[[18, 30], [30, 14], [30, 86]], zero(66, 50, 18, 36)] },
};

export const NUMBER_ORDER = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

/** Pictures used for counting and addition (varied, not only bolts). */
export const COUNT_PICS = ["🚗", "⚡", "🍎", "⭐", "🐟", "🎈", "🦆", "🍓", "⚽", "🚀"];
