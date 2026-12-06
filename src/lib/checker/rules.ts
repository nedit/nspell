import type { CheckerRule } from './types';

const isWordChar = (c: string | undefined) =>
  c !== undefined && /[\p{L}\p{N}]/u.test(c);

const regexCache = new Map<string, RegExp>();
function getCachedRegex(pattern: string, flags: string): RegExp {
  const f = flags.includes('g') ? flags : flags + 'g';
  const key = `${f}\0${pattern}`;
  let re = regexCache.get(key);
  if (!re) {
    re = new RegExp(pattern, f);
    regexCache.set(key, re);
  }
  re.lastIndex = 0;
  return re;
}

function wbSearch(
  text: string,
  pattern: string,
  flags: string,
  suggestions: string[],
): Array<{ start: number; end: number; suggestions: string[] }> {
  const regex = getCachedRegex(pattern, flags);
  const results: Array<{ start: number; end: number; suggestions: string[] }> = [];
  let m: RegExpExecArray | null;
  while ((m = regex.exec(text)) !== null) {
    if (m[0].length === 0) { regex.lastIndex++; continue; }
    if (!isWordChar(text[m.index - 1]) && !isWordChar(text[m.index + m[0].length])) {
      results.push({ start: m.index, end: m.index + m[0].length, suggestions });
    }
  }
  return results;
}

function reSearch(
  text: string,
  pattern: string,
  flags: string,
  getSuggestions: (m: RegExpExecArray) => string[],
): Array<{ start: number; end: number; suggestions: string[] }> {
  const regex = getCachedRegex(pattern, flags);
  const results: Array<{ start: number; end: number; suggestions: string[] }> = [];
  let m: RegExpExecArray | null;
  while ((m = regex.exec(text)) !== null) {
    if (m[0].length === 0) { regex.lastIndex++; continue; }
    results.push({ start: m.index, end: m.index + m[0].length, suggestions: getSuggestions(m) });
  }
  return results;
}

// Greek accent pairs (kept for backward compatibility)
const ACCENT_PAIRS: [string, string][] = [
  ['ειναι', 'είναι'], ['εχω', 'έχω'], ['εχει', 'έχει'], ['εχουμε', 'έχουμε'],
  ['εχετε', 'έχετε'], ['εχουν', 'έχουν'], ['ειμαι', 'είμαι'], ['εισαι', 'είσαι'],
  ['ειμαστε', 'είμαστε'], ['ειστε', 'είστε'],
  ['κανω', 'κάνω'], ['κανει', 'κάνει'], ['κανουμε', 'κάνουμε'], ['κανουν', 'κάνουν'],
  ['πρεπει', 'πρέπει'], ['θελω', 'θέλω'], ['θελει', 'θέλει'], ['θελουμε', 'θέλουμε'],
  ['λεω', 'λέω'], ['λεει', 'λέει'], ['παω', 'πάω'], ['παει', 'πάει'],
  ['μπορω', 'μπορώ'], ['μπορει', 'μπορεί'], ['μπορουμε', 'μπορούμε'],
  ['οτι', 'ότι'], ['οταν', 'όταν'], ['οπως', 'όπως'], ['οπου', 'όπου'],
  ['γιατι', 'γιατί'], ['αλλα', 'αλλά'], ['ομως', 'όμως'],
  ['επισης', 'επίσης'], ['ακομα', 'ακόμα'], ['ακομη', 'ακόμη'],
  ['τωρα', 'τώρα'], ['εδω', 'εδώ'], ['εκει', 'εκεί'],
  ['παντα', 'πάντα'], ['πολυ', 'πολύ'], ['λιγο', 'λίγο'],
  ['μαλλον', 'μάλλον'], ['ισως', 'ίσως'], ['τελικα', 'τελικά'],
  ['γενικα', 'γενικά'], ['βασικα', 'βασικά'], ['απλα', 'απλά'],
];

export const spellRules: CheckerRule[] = ACCENT_PAIRS
  .filter(([wrong, correct]) => wrong !== correct)
  .map(([wrong, correct]) => ({
    id: `spell-accent-${wrong}`,
    type: 'spelling' as const,
    message: `Λάθος τόνος: «${wrong}» → «${correct}»`,
    check: (text) => wbSearch(text, wrong, 'giu', [correct]),
  }));

export const grammarRules: CheckerRule[] = [
  // Universal grammar rules
  {
    id: 'repeated-word',
    type: 'grammar',
    message: 'Repeated word',
    check: (text) =>
      reSearch(text, '(\\p{L}{3,})[ \\t]+\\1(?!\\p{L})', 'giu', (m) => [m[1]]),
  },
  {
    id: 'space-before-punct',
    type: 'grammar',
    message: 'Remove space before punctuation',
    check: (text) =>
      reSearch(text, '[ \\t]+([,;:!?])', 'g', (m) => [m[1]]),
  },
  {
    id: 'missing-space-after-comma',
    type: 'grammar',
    message: 'Missing space after comma',
    check: (text) =>
      reSearch(text, ',(?![ \\n\\t0-9"\'»\\)])', 'g', () => []),
  },
  {
    id: 'double-space',
    type: 'grammar',
    message: 'Double space — remove the extra one',
    check: (text) =>
      reSearch(text, '[ \\t]{2,}', 'g', () => [' ']),
  },
  {
    id: 'double-punct',
    type: 'grammar',
    message: 'Redundant punctuation',
    check: (text) =>
      reSearch(text, '[!?]{2,}|[.]{4,}', 'g', (m) => [m[0][0]]),
  },
  {
    id: 'lowercase-after-period',
    type: 'grammar',
    message: 'Lowercase letter after full stop',
    check: (text) => {
      const abbrev = /(?:π\.χ|κ\.λπ|κ\.ά|δηλ|βλ|σελ|αρ|e\.g|i\.e|etc|vs|dr|mr|mrs|ms|fig|approx|vol)$/i;
      const results: Array<{ start: number; end: number; suggestions: string[] }> = [];
      const regex = getCachedRegex('[.!?][ \\t]+([a-zα-ω])', 'gu');
      let m: RegExpExecArray | null;
      while ((m = regex.exec(text)) !== null) {
        if (m[0].startsWith('.') && text[m.index - 1] === '.') continue; // ellipsis
        const before = text.slice(0, m.index).match(/(\S+)$/)?.[1] || '';
        if (abbrev.test(before)) continue;
        results.push({
          start: m.index,
          end: m.index + m[0].length,
          suggestions: [m[0].slice(0, -1) + m[1].toUpperCase()],
        });
      }
      return results;
    },
  },
  {
    id: 'no-space-after-period',
    type: 'grammar',
    message: 'Missing space after full stop',
    check: (text) => {
      const results: Array<{ start: number; end: number; suggestions: string[] }> = [];
      const regex = getCachedRegex('\\.(?![\\s\\d"\'»)\\]]|$)', 'gm');
      let m: RegExpExecArray | null;
      while ((m = regex.exec(text)) !== null) {
        const idx = m.index;
        // Skip ellipses (...), URLs, emails, domains, filenames, and abbreviations like e.g. / π.χ.
        if (text[idx + 1] === '.' || text[idx - 1] === '.') continue;
        const surrounding = text.slice(Math.max(0, idx - 32), idx + 24);
        const token = (text.slice(0, idx + 1).match(/\S+$/)?.[0] || '') + (text.slice(idx + 1).match(/^\S+/)?.[0] || '');
        if (/https?:\/\/|www\.|@/i.test(token)) continue;
        if (/\.(?:com|org|net|gr|io|edu|gov|txt|docx?|pdf|rtf|json|ts|tsx|js|html|css)\b/i.test(surrounding)) continue;
        if (/(?:^|\s)[A-Za-zΑ-Ωα-ω]{1,3}\.[A-Za-zΑ-Ωα-ω]{1,3}\.?/.test(token)) continue;
        results.push({ start: idx, end: idx + 1, suggestions: ['. '] });
      }
      return results;
    },
  },
  // GB English specific grammar rules
  {
    id: 'a-an-vowel',
    type: 'grammar',
    message: 'Use "an" before a vowel sound',
    check: (text) =>
      reSearch(text, '\\ba\\s+([aeiouAEIOU]\\w+)', 'g', (m) => [`an ${m[1]}`]),
  },
  {
    id: 'an-consonant',
    type: 'grammar',
    message: 'Use "a" before a consonant sound',
    check: (text) => {
      // Exclude words starting with silent h, etc.
      const exceptions = /^(hour|honest|honour|heir|herb)/i;
      return reSearch(text, '\\ban\\s+([bcdfgjklmnpqrstvwxyzBCDFGJKLMNPQRSTVWXYZ]\\w+)', 'g', (m) => {
        if (exceptions.test(m[1])) return [];
        return [`a ${m[1]}`];
      }).filter(r => r.suggestions.length > 0);
    },
  },
  {
    id: 'its-vs-its',
    type: 'grammar',
    message: '"its" (possessive) vs "it\'s" (it is/has) — check usage',
    check: (text) => {
      // Flag "it's" followed by clear possessive nouns (exclude verbs like "it's going")
      return reSearch(text, "\\bit's\\s+(own|ability|impact|effect|purpose|value|role|focus|goal|design|name|\\w+(?:tion|ment|ness|ity))\\b", 'gi', (m) => [`its ${m[1]}`]);
    },
  },
  {
    id: 'their-there-theyre',
    type: 'grammar',
    message: 'Check: "there" (place), "their" (possessive), "they\'re" (they are)',
    check: (text) => {
      // Flag "there" followed by possessive-like words
      return reSearch(text, '\\bthere\\s+(car|house|home|children|work|school|team|family|parents)', 'gi', (m) => [`their ${m[1]}`]);
    },
  },
  {
    id: 'your-youre',
    type: 'grammar',
    message: 'Check: "your" (possessive) vs "you\'re" (you are)',
    check: (text) => {
      return reSearch(text, "\\byour\\s+(welcome|right|wrong|correct|sure|the\\s+best|amazing|wonderful|great)", 'gi', (m) => [`you're ${m[1]}`]);
    },
  },
];

export const styleRules: CheckerRule[] = [
  {
    id: 'long-sentence',
    type: 'style',
    message: 'Very long sentence (>40 words) — consider splitting it',
    check: (text) => {
      const results: Array<{ start: number; end: number; suggestions: string[] }> = [];
      const regex = /[^\n.!?]+[.!?]*/g;
      let m: RegExpExecArray | null;
      while ((m = regex.exec(text)) !== null) {
        const wordCount = m[0].trim().split(/\s+/).filter(Boolean).length;
        if (wordCount > 40) {
          results.push({ start: m.index, end: m.index + m[0].length, suggestions: [] });
        }
      }
      return results;
    },
  },
  {
    id: 'overused-very',
    type: 'style',
    message: '"Very" — try a more specific word',
    check: (text) => wbSearch(text, 'very', 'giu', ['extremely', 'remarkably', 'highly']),
  },
  {
    id: 'weak-opening',
    type: 'style',
    message: 'Weak phrase — try a more direct phrasing',
    check: (text) =>
      reSearch(
        text,
        'I would like to|it is worth noting that|in order to|due to the fact that|at this point in time|as a matter of fact|it goes without saying',
        'giu',
        () => [],
      ),
  },
  {
    id: 'filler-words',
    type: 'style',
    message: 'Filler word — can likely be removed without changing meaning',
    check: (text) =>
      wbSearch(text, 'basically|actually|literally|essentially|obviously|clearly|definitely|absolutely|completely|totally', 'giu', []),
  },
  {
    id: 'passive-voice',
    type: 'style',
    message: 'Passive voice — active voice is usually clearer',
    check: (text) =>
      wbSearch(text, 'was done|were done|was made|were made|was given|were given|was taken|were taken|is being|are being|has been|have been|had been', 'giu', []),
  },
  {
    id: 'wordy-phrases',
    type: 'style',
    message: 'Wordy phrase — consider a simpler alternative',
    check: (text) =>
      reSearch(
        text,
        'a large number of|a number of|in the event that|with regard to|in relation to|make use of|give rise to|take into account|on the basis of|in conjunction with|prior to|subsequent to|at the present time|for the purpose of',
        'giu',
        () => [],
      ),
  },
  {
    id: 'cliche-phrases',
    type: 'style',
    message: 'Cliché — consider rephrasing for originality',
    check: (text) =>
      wbSearch(text, 'at the end of the day|think outside the box|going forward|moving forward|it is what it is|low-hanging fruit|paradigm shift|synergy|leverage|best practice', 'giu', []),
  },
];

export const ALL_RULES: CheckerRule[] = [
  ...spellRules,
  ...grammarRules,
  ...styleRules,
];
