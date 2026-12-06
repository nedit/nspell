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

const matchFirstCase = (orig: string, repl: string): string => {
  if (!orig || !repl) return repl;
  const f = orig[0];
  if (f !== f.toLowerCase() && f === f.toUpperCase() && repl[0] === repl[0].toLowerCase()) {
    return repl[0].toUpperCase() + repl.slice(1);
  }
  return repl;
};

const AUTOCORRECT_TYPOS: Record<string, string> = {
  teh: 'the', adn: 'and', taht: 'that', wiht: 'with', recieve: 'receive',
  seperate: 'separate', definately: 'definitely', occured: 'occurred',
  untill: 'until', becuase: 'because', thier: 'their', wich: 'which',
  alot: 'a lot', dont: "don't", cant: "can't", wont: "won't",
  didnt: "didn't", isnt: "isn't", wasnt: "wasn't", theyre: "they're",
};

export const autocorrectRules: CheckerRule[] = [
  {
    id: 'autocorrect-doc-start-cap',
    type: 'autocorrect',
    message: 'Auto-Correct: Capitalize first letter',
    check: (text) => {
      const results: Array<{ start: number; end: number; suggestions: string[] }> = [];
      const regex = getCachedRegex('(?:^|\\n)([ \\t«"“\'(\\[]*)(\\p{Ll})', 'gu');
      let m: RegExpExecArray | null;
      while ((m = regex.exec(text)) !== null) {
        const prefixNewline = m[0].startsWith('\n') ? 1 : 0;
        const letterIdx = m.index + prefixNewline + m[1].length;
        const chunk = text.slice(letterIdx).match(/^\S+/)?.[0] || '';
        if (/^(?:https?:\/\/|www\.|ftp:\/\/)|\S+@\S+\.\S+|\.\p{L}|\p{N}/iu.test(chunk)) continue;
        if (/^[a-zα-ω]\)/i.test(chunk)) continue;
        const ch = text[letterIdx];
        const up = ch.toUpperCase();
        if (up !== ch && up.length === 1) {
          results.push({ start: letterIdx, end: letterIdx + 1, suggestions: [up] });
        }
      }
      return results;
    },
  },
  {
    id: 'autocorrect-sentence-cap',
    type: 'autocorrect',
    message: 'Auto-Correct: Capitalize first letter after punctuation',
    check: (text) => {
      const abbrev = /(?:π\.χ|κ\.λπ|κ\.ά|δηλ|βλ|σελ|αρ|e\.g|i\.e|etc|vs|dr|mr|mrs|ms|fig|approx|vol)$/i;
      const results: Array<{ start: number; end: number; suggestions: string[] }> = [];
      const regex = getCachedRegex('[.!?][ \\t]+(\\p{Ll})', 'gu');
      let m: RegExpExecArray | null;
      while ((m = regex.exec(text)) !== null) {
        if (m[0].startsWith('.') && text[m.index - 1] === '.') continue;
        const before = text.slice(0, m.index).match(/(\S+)$/)?.[1] || '';
        if (abbrev.test(before)) continue;
        const letterIdx = m.index + m[0].length - m[1].length;
        const up = m[1].toUpperCase();
        if (up !== m[1]) {
          results.push({ start: letterIdx, end: letterIdx + m[1].length, suggestions: [up] });
        }
      }
      return results;
    },
  },
  {
    id: 'autocorrect-english-i',
    type: 'autocorrect',
    message: 'Auto-Correct: Capitalize English pronoun "I"',
    check: (text) => {
      const results: Array<{ start: number; end: number; suggestions: string[] }> = [];
      const regex = getCachedRegex("\\bi(?:'(?:m|ve|ll|d))?\\b", 'g');
      let m: RegExpExecArray | null;
      while ((m = regex.exec(text)) !== null) {
        if (text[m.index + m[0].length] === ')') continue; // list item i)
        const fixed = 'I' + m[0].slice(1);
        results.push({ start: m.index, end: m.index + m[0].length, suggestions: [fixed] });
      }
      return results;
    },
  },
  {
    id: 'autocorrect-space-before-punct',
    type: 'autocorrect',
    message: 'Auto-Correct: Remove extra space before punctuation',
    check: (text) =>
      reSearch(text, '[ \\t]+([,;:!?])', 'g', (m) => [m[1]]),
  },
  {
    id: 'autocorrect-missing-space-comma',
    type: 'autocorrect',
    message: 'Auto-Correct: Add space after comma',
    check: (text) =>
      reSearch(text, ',([^\\s0-9"\'»)\\]\\n])', 'g', (m) => [`, ${m[1]}`]),
  },
  {
    id: 'autocorrect-double-space',
    type: 'autocorrect',
    message: 'Auto-Correct: Replace multiple spaces with a single space',
    check: (text) =>
      reSearch(text, '[ \\t]{2,}', 'g', () => [' ']),
  },
  {
    id: 'autocorrect-double-punct',
    type: 'autocorrect',
    message: 'Auto-Correct: Clean repeated punctuation',
    check: (text) =>
      reSearch(text, '[!?]{2,}|[.]{4,}', 'g', (m) => [m[0].startsWith('.') ? '...' : m[0][0]]),
  },
  {
    id: 'autocorrect-no-space-period',
    type: 'autocorrect',
    message: 'Auto-Correct: Add space after full stop',
    check: (text) => {
      const results: Array<{ start: number; end: number; suggestions: string[] }> = [];
      const regex = getCachedRegex('\\.(?![\\s\\d"\'»)\\]]|$)', 'gm');
      let m: RegExpExecArray | null;
      while ((m = regex.exec(text)) !== null) {
        const idx = m.index;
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
  {
    id: 'autocorrect-common-slips',
    type: 'autocorrect',
    message: 'Auto-Correct: Common typing slip',
    check: (text) => {
      const keys = Object.keys(AUTOCORRECT_TYPOS).join('|');
      return reSearch(text, `\\b(${keys})\\b`, 'gi', (m) => {
        const repl = AUTOCORRECT_TYPOS[m[1].toLowerCase()];
        return repl ? [matchFirstCase(m[1], repl)] : [];
      }).filter(r => r.suggestions.length > 0);
    },
  },
];

export const grammarRules: CheckerRule[] = [
  // Universal grammar rules
  {
    id: 'repeated-word',
    type: 'grammar',
    message: 'Repeated word — remove duplicate',
    check: (text) =>
      reSearch(text, '(\\p{L}{3,})[ \\t]+\\1(?!\\p{L})', 'giu', (m) => [m[1]]),
  },
  {
    id: 'greek-double-comparative',
    type: 'grammar',
    message: 'Διπλός συγκριτικός — αρκεί το επίθετο χωρίς «πιο»',
    check: (text) =>
      reSearch(
        text,
        '\\bπιο\\s+(καλύτερ(?:ος|η|ο|οι|ες|α)|χειρότερ(?:ος|η|ο|οι|ες|α)|μεγαλύτερ(?:ος|η|ο|οι|ες|α)|μικρότερ(?:ος|η|ο|οι|ες|α))\\b',
        'giu',
        (m) => [m[1]],
      ),
  },
  // GB English grammar rules
  {
    id: 'a-an-vowel',
    type: 'grammar',
    message: 'Use "an" before a vowel sound',
    check: (text) => {
      const consonantSoundExceptions = /^(?:u(?:ser|seful|sual|nit|nique|niform|niversity|nion)|one|once|eu\w+)/i;
      return reSearch(text, '\\ba\\s+([aeiouAEIOU]\\w+)', 'g', (m) => {
        if (consonantSoundExceptions.test(m[1])) return [];
        return [`an ${m[1]}`];
      }).filter(r => r.suggestions.length > 0);
    },
  },
  {
    id: 'an-consonant',
    type: 'grammar',
    message: 'Use "a" before a consonant sound',
    check: (text) => {
      const exceptions = /^(hour|honest|honour|heir|herb)/i;
      return reSearch(text, '\\ban\\s+([bcdfgjklmnpqrstvwxyzBCDFGJKLMNPQRSTVWXYZ]\\w+)', 'g', (m) => {
        if (exceptions.test(m[1])) return [];
        return [`a ${m[1]}`];
      }).filter(r => r.suggestions.length > 0);
    },
  },
  {
    id: 'modal-of-have',
    type: 'grammar',
    message: 'Use "have" instead of "of" after modal verbs',
    check: (text) =>
      reSearch(text, '\\b(should|could|would|must|might)\\s+of\\b', 'gi', (m) => [`${m[1]} have`]),
  },
  {
    id: 'comparative-then',
    type: 'grammar',
    message: 'Use "than" (comparison) instead of "then"',
    check: (text) =>
      reSearch(
        text,
        '\\b(better|worse|more|less|bigger|smaller|faster|slower|higher|lower|easier|harder)\\s+then\\b',
        'gi',
        (m) => [`${m[1]} than`],
      ),
  },
  {
    id: 'its-vs-its',
    type: 'grammar',
    message: '"its" (possessive) vs "it\'s" (it is/has) — check usage',
    check: (text) =>
      reSearch(text, "\\bit's\\s+(own|ability|impact|effect|purpose|value|role|focus|goal|design|name|\\w+(?:tion|ment|ness|ity))\\b", 'gi', (m) => [`its ${m[1]}`]),
  },
  {
    id: 'their-there-theyre',
    type: 'grammar',
    message: 'Check: "there" (place), "their" (possessive), "they\'re" (they are)',
    check: (text) =>
      reSearch(text, '\\bthere\\s+(car|house|home|children|work|school|team|family|parents)', 'gi', (m) => [`their ${m[1]}`]),
  },
  {
    id: 'your-youre',
    type: 'grammar',
    message: 'Check: "your" (possessive) vs "you\'re" (you are)',
    check: (text) =>
      reSearch(text, "\\byour\\s+(welcome|right|wrong|correct|sure|the\\s+best|amazing|wonderful|great)", 'gi', (m) => [`you're ${m[1]}`]),
  },
];

const VERY_INTENSIFIERS: Record<string, string> = {
  good: 'excellent', bad: 'terrible', big: 'huge', small: 'tiny',
  fast: 'rapid', slow: 'sluggish', happy: 'delighted', sad: 'heartbroken',
  important: 'crucial', easy: 'effortless', hard: 'challenging', smart: 'brilliant',
  tired: 'exhausted', clear: 'crystal clear', useful: 'invaluable', strong: 'powerful',
  weak: 'fragile', hot: 'scorching', cold: 'freezing', old: 'ancient',
};

const WORDY_REPLACEMENTS: Array<[string, string[]]> = [
  ['in order to', ['to']],
  ['due to the fact that', ['because', 'since']],
  ['at this point in time', ['now', 'currently']],
  ['at the present time', ['now', 'currently']],
  ['a large number of', ['many', 'several']],
  ['a number of', ['several', 'some']],
  ['in the event that', ['if']],
  ['with regard to', ['about', 'regarding']],
  ['in relation to', ['about', 'regarding']],
  ['make use of', ['use']],
  ['for the purpose of', ['for', 'to']],
  ['prior to', ['before']],
  ['subsequent to', ['after']],
  ['take into account', ['consider']],
  ['in conjunction with', ['with']],
  ['on the basis of', ['based on']],
  ['it is worth noting that', ['notably']],
  ['as a matter of fact', ['in fact']],
];

const REPEAT_STOPWORDS = new Set([
  'about', 'after', 'again', 'being', 'between', 'could', 'every', 'first', 'other',
  'should', 'their', 'there', 'these', 'those', 'through', 'under', 'where', 'which',
  'while', 'would', 'είναι', 'αυτός', 'αυτή', 'αυτό', 'αυτοί', 'αυτές', 'αυτά',
  'μπορεί', 'μπορούν', 'πρέπει', 'επίσης', 'καθώς', 'όμως', 'γιατί', 'επειδή', 'πολύ',
  'πολλές', 'πολλοί', 'πολλά', 'μόνο', 'κάθε', 'μετά', 'πριν', 'κατά', 'μέσα', 'πάνω',
]);

export const styleRules: CheckerRule[] = [
  {
    id: 'long-sentence',
    type: 'style',
    message: 'Long sentence (>32 words) — consider splitting for clarity',
    check: (text) => {
      const results: Array<{ start: number; end: number; suggestions: string[] }> = [];
      const regex = /[^\n.!?]+[.!?]*/g;
      let m: RegExpExecArray | null;
      while ((m = regex.exec(text)) !== null) {
        const trimmed = m[0].trim();
        const words = trimmed.split(/\s+/).filter(Boolean);
        if (words.length > 32) {
          // Mark the opening 3 words so spelling/grammar issues later in the sentence remain visible
          const lead = m[0].match(/^\s*\S+(?:\s+\S+){0,2}/)?.[0] || m[0].slice(0, 20);
          results.push({ start: m.index, end: m.index + lead.length, suggestions: [] });
        }
      }
      return results;
    },
  },
  {
    id: 'overused-very',
    type: 'style',
    message: 'Style: Replace "very + adjective" with a stronger word',
    check: (text) => {
      const results: Array<{ start: number; end: number; suggestions: string[] }> = [];
      const regex = getCachedRegex('\\b(very)\\s+(\\p{L}+)\\b', 'giu');
      let m: RegExpExecArray | null;
      while ((m = regex.exec(text)) !== null) {
        const adj = m[2].toLowerCase();
        const strong = VERY_INTENSIFIERS[adj];
        if (strong) {
          results.push({
            start: m.index,
            end: m.index + m[0].length,
            suggestions: [matchFirstCase(m[1], strong)],
          });
        } else {
          results.push({
            start: m.index,
            end: m.index + m[1].length,
            suggestions: [
              matchFirstCase(m[1], 'extremely'),
              matchFirstCase(m[1], 'remarkably'),
              matchFirstCase(m[1], 'highly'),
            ],
          });
        }
      }
      return results;
    },
  },
  {
    id: 'wordy-phrases',
    type: 'style',
    message: 'Wordy phrase — use a cleaner, direct alternative',
    check: (text) => {
      const pattern = WORDY_REPLACEMENTS.map(([p]) => p.replace(/ /g, '\\s+')).join('|');
      return reSearch(text, `\\b(${pattern})\\b`, 'gi', (m) => {
        const key = m[1].toLowerCase().replace(/\s+/g, ' ');
        const repls = WORDY_REPLACEMENTS.find(([p]) => p === key)?.[1] || [];
        return repls.map(r => matchFirstCase(m[1], r));
      });
    },
  },
  {
    id: 'el-pleonasm',
    type: 'style',
    message: 'Πλεονασμός / περιφραστική έκφραση — προτιμήστε πιο λιτή διατύπωση',
    check: (text) => {
      const map: Array<[string, string[]]> = [
        ['όπως για παράδειγμα', ['όπως', 'για παράδειγμα']],
        ['όπως π.χ.', ['όπως', 'π.χ.']],
        ['σε καθημερινή βάση', ['καθημερινά']],
        ['σε ετήσια βάση', ['ετησίως', 'κάθε χρόνο']],
        ['σε μηνιαία βάση', ['μηνιαίως', 'κάθε μήνα']],
        ['σε εβδομαδιαία βάση', ['εβδομαδιαίως']],
        ['κάνω χρήση', ['χρησιμοποιώ']],
        ['κάνει χρήση', ['χρησιμοποιεί']],
        ['κάνουμε χρήση', ['χρησιμοποιούμε']],
        ['παίρνω μέρος', ['συμμετέχω']],
        ['λαμβάνω μέρος', ['συμμετέχω']],
        ['παίρνει μέρος', ['συμμετέχει']],
        ['λαμβάνει μέρος', ['συμμετέχει']],
        ['πάρα πολύ', ['ιδιαίτερα', 'εξαιρετικά']],
      ];
      const pattern = map.map(([p]) => p.replace(/\./g, '\\.').replace(/ /g, '\\s+')).join('|');
      return reSearch(text, `(?<!\\p{L})(${pattern})(?!\\p{L})`, 'giu', (m) => {
        const key = m[1].toLowerCase().replace(/\s+/g, ' ');
        const repls = map.find(([p]) => p === key)?.[1] || [];
        return repls.map(r => matchFirstCase(m[1], r));
      });
    },
  },
  {
    id: 'el-filler-words',
    type: 'style',
    message: 'Ύφος: Λέξη πλήρωσης — ελέγξτε αν προσθέτει νόημα',
    check: (text) => {
      const map: Record<string, string[]> = {
        'ουσιαστικά': ['στην πράξη', 'πραγματικά'],
        'βασικά': ['κυρίως', 'απλώς'],
        'κυριολεκτικά': ['πραγματικά'],
      };
      return wbSearch(text, 'ουσιαστικά|βασικά|κυριολεκτικά', 'giu', []).map((r) => {
        const word = text.slice(r.start, r.end);
        const repls = map[word.toLowerCase()] || [];
        return { ...r, suggestions: repls.map(rep => matchFirstCase(word, rep)) };
      });
    },
  },
  {
    id: 'filler-words',
    type: 'style',
    message: 'Filler word — consider removing or replacing for sharper style',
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
    id: 'cliche-phrases',
    type: 'style',
    message: 'Cliché — consider rephrasing for originality',
    check: (text) =>
      wbSearch(text, 'at the end of the day|think outside the box|going forward|moving forward|it is what it is|low-hanging fruit|paradigm shift|synergy|leverage|best practice', 'giu', []),
  },
  {
    id: 'style-nearby-repetition',
    type: 'style',
    message: 'Repeated word nearby — consider a synonym for better flow',
    check: (text) => {
      const results: Array<{ start: number; end: number; suggestions: string[] }> = [];
      const sentences = /[^\n.!?]+/g;
      let sm: RegExpExecArray | null;
      while ((sm = sentences.exec(text)) !== null) {
        const sText = sm[0];
        const sOff = sm.index;
        const wordRe = /\p{L}{5,}/gu;
        const seen: Array<{ norm: string; idx: number }> = [];
        let wm: RegExpExecArray | null;
        while ((wm = wordRe.exec(sText)) !== null) {
          const norm = wm[0].toLowerCase().replace(/ς/g, 'σ');
          if (REPEAT_STOPWORDS.has(norm)) continue;
          const prev = seen.find(x => x.norm === norm && wm!.index - x.idx <= 55 && wm!.index - x.idx > wm![0].length + 2);
          if (prev) {
            results.push({ start: sOff + wm.index, end: sOff + wm.index + wm[0].length, suggestions: [] });
          }
          seen.push({ norm, idx: wm.index });
        }
      }
      return results;
    },
  },
];

export const ALL_RULES: CheckerRule[] = [
  ...autocorrectRules,
  ...spellRules,
  ...grammarRules,
  ...styleRules,
];
