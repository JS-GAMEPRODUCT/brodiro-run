/** exp et puissance identiques au bit près sur tous les navigateurs. Math.exp et Math.pow varient d'un moteur à l'autre : un score honnête fait sur iPhone pourrait être refusé par le serveur.
 *  Seules les opérations + - * / sont utilisées, car leur résultat est imposé par la norme IEEE 754. */
const HI = 0.693147180369123816490, LO = 1.90821492927058770002e-10, LN2 = 0.6931471805599453;
export function dexp(x: number) { if (x < -700) return 0; const k = Math.floor(x / LN2 + .5), r = x - k * HI - k * LO; let p = 1; for (let i = 14; i > 0; i--) p = 1 + p * r / i; for (let i = 0; i < k; i++) p *= 2; for (let i = 0; i > k; i--) p *= .5; return p; }
export function dln(x: number) { let e = 0; while (x > 1.4142135623730951) { x *= .5; e++; } while (x < .7071067811865476) { x *= 2; e--; } const s = (x - 1) / (x + 1), q = s * s; let t = 0; for (let i = 25; i > 0; i -= 2) t = t * q + 1 / i; return 2 * s * t + e * HI + e * LO; }
export const dpow = (a: number, b: number) => dexp(b * dln(a));
