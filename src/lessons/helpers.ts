/** Small real tools for the lessons. There is no AI in here. */

export const cap = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : s);
export const words = (s: string) => s.trim().split(/\s+/).filter(Boolean);
const SLANG: Record<string, string> = {
  u: 'you',
  ur: 'your',
  teh: 'the',
  thx: 'thanks',
  pls: 'please',
  plz: 'please',
  tmrw: 'tomorrow',
  cant: "can't",
  dont: "don't",
  im: "I'm",
  i: 'I',
  wont: "won't",
  recieve: 'receive',
  adress: 'address',
  definately: 'definitely',
  becuase: 'because',
  r: 'are',
  ya: 'you',
  wanna: 'want to',
  gonna: 'going to',
  meting: 'meeting',
  alot: 'a lot',
};
export const typos = (s: string) =>
  words(s).filter((w) => SLANG[w.toLowerCase().replace(/[^a-z]/g, '')] && w !== 'I');
export const fixText = (s: string) => {
  let r = words(s)
    .map((w) =>
      w.replace(
        /[a-z]+/i,
        (m) =>
          SLANG[m.toLowerCase()] ||
          (/^(mon|tues|wednes|thurs|fri|satur|sun)day$/i.test(m) ? cap(m.toLowerCase()) : m),
      ),
    )
    .join(' ');
  r = cap(r);
  return /[.!?]$/.test(r) ? r : r + '.';
};
/** A tiny calculator: + - * / ^ and brackets. Returns null when there is nothing to work out. */
export function calc(s: string) {
  const t = s
    .toLowerCase()
    .replace(/times|multiplied by|×/g, '*')
    .replace(/(\d)\s*x\s*(?=\d)/g, '$1*')
    .replace(/divided by|÷/g, '/')
    .replace(/plus/g, '+')
    .replace(/minus/g, '-')
    .replace(/(\d),(\d{3})/g, '$1$2');
  const m = t.match(/[\d(][\d\s.+\-*/^()]*[\d)]/);
  if (!m || !/[+\-*/^]/.test(m[0])) return null;
  const k = m[0].match(/\d+\.?\d*|[+\-*/^()]/g) ?? [];
  let i = 0;
  const atom = (): number => {
    if (k[i] === '(') {
      i++;
      const v = sum();
      i++;
      return v;
    }
    if (k[i] === '-') {
      i++;
      return -atom();
    }
    return parseFloat(k[i++]);
  };
  const pow = (): number => {
    const a = atom();
    if (k[i] === '^') {
      i++;
      return a ** pow();
    }
    return a;
  };
  const mul = (): number => {
    let a = pow();
    while (k[i] === '*' || k[i] === '/') a = k[i++] === '*' ? a * pow() : a / pow();
    return a;
  };
  const sum = (): number => {
    let a = mul();
    while (k[i] === '+' || k[i] === '-') a = k[i++] === '+' ? a + mul() : a - mul();
    return a;
  };
  const v = sum();
  return isFinite(v) ? { e: m[0].trim(), v: Math.round(v * 1e6) / 1e6 } : null;
}
export const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MON =
  'january february march april may june july august september october november december'.split(
    ' ',
  );
/** Finds a date such as "14 July 2027" and the weekday it falls on. */
export function dayOf(s: string) {
  const m = s.toLowerCase().match(/(\d{1,2})(?:st|nd|rd|th)?\s+(?:of\s+)?([a-z]{3,9})\s+(\d{4})/);
  if (!m) return null;
  const k = MON.findIndex((x) => x.startsWith(m[2].slice(0, 3)));
  if (k < 0) return null;
  return { e: `${m[1]} ${cap(MON[k])} ${m[3]}`, v: new Date(+m[3], k, +m[1]).getDay() };
}
/** Answers "how many r in strawberry". */
export function letters(s: string) {
  const m = s.match(
    /how many\s+(?:letter\s+)?["']?([a-z])["']?(?:'?s)?\s+(?:are\s+)?(?:there\s+)?in\s+(?:the\s+word\s+)?["']?([a-z]+)/i,
  );
  return m
    ? {
        l: m[1].toLowerCase(),
        w: m[2],
        v: [...m[2].toLowerCase()].filter((x) => x === m[1].toLowerCase()).length,
      }
    : null;
}
/** Title, text and search keywords of each page. */
const HANDBOOK = [
  [
    'Opening hours',
    'We open at 8:00 and close at 19:00. On Sunday we open at 10:00.',
    'open close hour time sunday when late early morning',
  ],
  [
    'Pets',
    'Dogs are welcome on the terrace. Animals cannot come inside.',
    'pet dog cat animal terrace bring',
  ],
  [
    'Refunds',
    'You can return a wrong order within 30 minutes and get your money back.',
    'refund return money back wrong order',
  ],
  [
    'Allergies',
    'The brownies contain nuts. The lemon cake is nut free.',
    'allergy nut brownie cake eat safe lemon',
  ],
  [
    'Wi-Fi',
    'The Wi-Fi is free. The password is printed on your receipt.',
    'wifi wi-fi internet password connect',
  ],
  [
    'Bookings',
    'Groups of 6 or more must book a table one day before.',
    'book booking table reserve group people reservation',
  ],
  [
    'Delivery',
    'We deliver by bike within 3 km. Delivery costs 2 euros.',
    'deliver delivery bike home cost',
  ],
];

export const STOP = new Set(
  'the a an is are do does can i you my your we to of in on at for and or what when how it have with be there me our'.split(
    ' ',
  ),
);
const stem = (w: string) => w.replace(/(ing|es|s)$/, '');
/** The two best handbook pages for a question. */
export function search(q: string) {
  const t = words(q.toLowerCase().replace(/[^a-z0-9\- ]/g, ' '))
    .filter((w) => !STOP.has(w))
    .map(stem);
  return HANDBOOK.map((d) => ({
    t: d[0],
    x: d[1],
    s: t.filter((w) => w.length > 1 && d[2].split(' ').some((k) => stem(k) === w)).length,
  }))
    .filter((d) => d.s)
    .sort((a, b) => b.s - a.s)
    .slice(0, 2);
}

/** A number that is always the same for the same text. */
export const hash = (s: string) => [...s].reduce((sum, x) => sum + x.charCodeAt(0), 0);
