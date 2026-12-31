import { cleanName } from '../src/save/profile';
/** Filtre simple des pseudos : il arrête les insultes et usurpations évidentes, pas les contournements imaginatifs. Un pseudo gênant se corrige depuis le tableau de bord. */
const PARTS = ['connard', 'connass', 'encul', 'salope', 'salaud', 'putain', 'pute', 'fdp', 'ntm', 'niquetamere', 'nique', 'batard', 'bougnoul', 'negre', 'youpin', 'bamboula', 'pedale', 'tarlouze', 'tapette', 'pedophil', 'hitler', 'nazi', 'siegheil', 'fuck', 'nigger', 'nigga', 'faggot', 'cunt', 'bitch', 'whore', 'rapist', 'porn', 'administrateur', 'moderateur', 'supabase'];
const WHOLE = ['admin', 'modo', 'moderator', 'system', 'systeme', 'null', 'undefined', 'pd', 'con', 'brodirorun'];
export function checkName(raw: unknown): string | null {
  const n = typeof raw === 'string' ? cleanName(raw) : ''; if ([...n].length < 2 || !/[\p{L}\p{N}]/u.test(n)) return null;
  const k = n.normalize('NFD').toLowerCase().replace(/[0134578$@]/g, c => ({ 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', 8: 'b', $: 's', '@': 'a' })[c]!).replace(/[^\p{L}]/gu, '');
  return WHOLE.includes(k) || PARTS.some(x => k.includes(x)) ? null : n;
}
