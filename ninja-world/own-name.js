// The text a race made by a player travels as, and which names are allowed in it. Used by the game (clans.js, own-race.js) and by the server (api/online.js).
//   '74103a26c94|Duskfang|Kimi'   ancestor, body, horns, their size, skin, more eyes, colour of the eyes, both colours, gift, giant attack | name | who made it
const PARTS = /^[0-9][0-9a-n][0-4][0-2][0-9a-f][0-3][0-9a-d][0-9a-d][0-9a-d][0-9a-b][0-9]$/;
// other players read these names. Letters may be doubled or spaced out, so the runs count as one letter
const BAD = /n+i+g{2,}|n+i+g+[ae]+r|n+i+g+a+|n+e+g+r+o|f+a+g{2,}|f+a+g+o+t|f+u+c*k+|p+h+u+c+k|s+h+[iy]+t|c+u+n+t|b+[iy]+t+c+h|r+a+p+[ei]+|n+a+z+i|h+i+t+l+e+r|h+e+i+l|p+o+r+n|p+e+n+i+s|v+a+g+i+n|w+h+o+r+e|s+l+u+t|r+e+t+a+r+d|k+i+k+e+|p+e+d+o+|p+u+s+s+y+|d+i+c+k|c+o+c+k|a+s+s+h+o+l+e|c+h+i+n+k|t+r+a+n+n+y|k+k+k|j+i+z+z|d+i+l+d+o|m+o+l+e+s+t|i+n+c+e+s+t|s+u+i+c+i+d+e|k+y+s$|t+w+a+t|w+a+n+k|b+o+n+e+r|d+y+k+e|s+p+i+c+k|g+o+o+k/;
export const rude = v => BAD.test(String(v).normalize('NFKD').toLowerCase().replace(/[013457@$!]/g, c => ({ 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', '@': 'a', $: 's', '!': 'i' })[c]).replace(/[^a-z]/g, ''));
export const nameOk = v => /^[A-Z][a-z]{2,11}$/.test(v) && !rude(v);
// letters only, one capital: how a typed name is written
export const tidyName = v => { const s = String(v || '').normalize('NFKD').replace(/[^A-Za-z]/g, '').slice(0, 12).toLowerCase(); return s && s[0].toUpperCase() + s.slice(1); };
export const splitCode = code => { const [parts, name, by, more] = typeof code === 'string' && code.length < 48 ? code.split('|') : []; return more === undefined && PARTS.test(parts || '') && nameOk(name || '') && /^[\p{L}\p{N} _.'-]{1,16}$/u.test(by || '') && !rude(by) ? { n: [...parts].map(c => parseInt(c, 36)), name, by } : null; };
export const joinCode = ({ n, name, by }) => `${n.map(v => v.toString(36)).join('')}|${name}|${String(by || 'Ninja').replace(/[^\p{L}\p{N} _.'-]/gu, '').trim().slice(0, 16) || 'Ninja'}`;
// up to eight of them, for one player
export const cleanCodes = L => Array.isArray(L) ? [...new Set(L.slice(0, 8).filter(c => splitCode(c)))] : [];

// the name of a fused attack: one to three words of letters, 3 to 20 long. As a text it travels as '1893|Moon Reaper'
export const tidyMix = v => String(v || '').normalize('NFKD').replace(/[^A-Za-z ]/g, '').replace(/ +/g, ' ').trimStart().slice(0, 20).toLowerCase().replace(/(^| )[a-z]/g, c => c.toUpperCase());
// a bad word split over two words counts when one of them is only a splinter, so "Trap Eater" is fine
export const mixNameOk = v => typeof v === 'string' && v.length >= 3 && v.length <= 20 && /^[A-Z][a-z]+( [A-Z][a-z]+){0,2}$/.test(v) && !v.split(' ').some(rude) && !(v.split(' ').some(w => w.length < 4) && rude(v));
export const cleanMixes = L => Array.isArray(L) ? L.slice(0, 3).filter(s => { const [n, name, more] = typeof s === 'string' && s.length < 30 ? s.split('|') : []; return more === undefined && /^\d{1,5}$/.test(n) && mixNameOk(name); }) : [];
