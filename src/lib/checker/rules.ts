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

const AUTOCORRECT_TYPO_ENTRIES: Array<[string, string]> = [
  // English mechanical / transposition slips (strictly non-words)
  ['teh', 'the'], ['adn', 'and'], ['taht', 'that'], ['wiht', 'with'],
  ['recieve', 'receive'], ['seperate', 'separate'], ['definately', 'definitely'],
  ['occured', 'occurred'], ['untill', 'until'], ['becuase', 'because'],
  ['thier', 'their'], ['wich', 'which'], ['alot', 'a lot'],
  ['dont', "don't"], ['cant', "can't"], ['wont', "won't"],
  ['didnt', "didn't"], ['isnt', "isn't"], ['wasnt', "wasn't"],
  ['werent', "weren't"], ['havent', "haven't"], ['hasnt', "hasn't"],
  ['wouldnt', "wouldn't"], ['couldnt', "couldn't"], ['shouldnt', "shouldn't"],
  ['theyre', "they're"], ['youre', "you're"],
  ['accomodate', 'accommodate'], ['acheive', 'achieve'], ['arguement', 'argument'],
  ['beleive', 'believe'], ['calender', 'calendar'], ['commited', 'committed'],
  ['concious', 'conscious'], ['embarass', 'embarrass'], ['enviroment', 'environment'],
  ['existance', 'existence'], ['freind', 'friend'], ['goverment', 'government'],
  ['grammer', 'grammar'], ['happend', 'happened'], ['immediatly', 'immediately'],
  ['independant', 'independent'], ['knowlege', 'knowledge'], ['maintainance', 'maintenance'],
  ['neccessary', 'necessary'], ['occassion', 'occasion'], ['persistant', 'persistent'],
  ['publically', 'publicly'], ['realy', 'really'], ['refered', 'referred'],
  ['similiar', 'similar'], ['succesful', 'successful'], ['suprise', 'surprise'],
  ['tommorow', 'tomorrow'], ['truely', 'truly'], ['usefull', 'useful'],
  ['writting', 'writing'],
  // Greek unambiguous slips
  ['συγνώμη', 'συγγνώμη'], ['εντάξη', 'εντάξει'], ['απευθίας', 'απευθείας'],
  ['χρειάζετε', 'χρειάζεται'], ['σκέφτετε', 'σκέφτεται'], ['εργάζετε', 'εργάζεται'],
  ['θυμάτε', 'θυμάται'], ['αισθάνετε', 'αισθάνεται'], ['κοιμάτε', 'κοιμάται'],
  ['φοβάτε', 'φοβάται'],
];

const AUTOCORRECT_TYPO_MAP = new Map<string, string>(AUTOCORRECT_TYPO_ENTRIES);
const AUTOCORRECT_TYPO_PATTERN = `(?<!\\p{L})(${AUTOCORRECT_TYPO_ENTRIES.map(([w]) => w).join('|')})(?!\\p{L})`;

export const autocorrectRules: CheckerRule[] = [
  {
    id: 'autocorrect-doc-start-cap',
    type: 'autocorrect',
    message: 'Correct: Capitalize first letter',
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
    message: 'Correct: Capitalize first letter after punctuation',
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
    message: 'Correct: Capitalize English pronoun "I"',
    check: (text) => {
      const results: Array<{ start: number; end: number; suggestions: string[] }> = [];
      const regex = getCachedRegex("\\bi(?:'(?:m|ve|ll|d))?\\b", 'g');
      let m: RegExpExecArray | null;
      while ((m = regex.exec(text)) !== null) {
        if (text[m.index + m[0].length] === ')') continue;
        const fixed = 'I' + m[0].slice(1);
        results.push({ start: m.index, end: m.index + m[0].length, suggestions: [fixed] });
      }
      return results;
    },
  },
  {
    id: 'autocorrect-greek-sigma',
    type: 'autocorrect',
    message: 'Διόρθωση: Τελικό ς / μεσαίο σ',
    check: (text) => {
      const results: Array<{ start: number; end: number; suggestions: string[] }> = [];
      const regex = getCachedRegex('[\\u0370-\\u03FF\\u1F00-\\u1FFF]{2,}', 'gu');
      let m: RegExpExecArray | null;
      while ((m = regex.exec(text)) !== null) {
        const w = m[0];
        const body = w.slice(0, -1);
        const last = w[w.length - 1];
        if (!body.includes('ς') && last !== 'σ') continue;
        const fixed = body.replace(/ς/g, 'σ') + (last === 'σ' ? 'ς' : last);
        if (fixed !== w) {
          results.push({ start: m.index, end: m.index + w.length, suggestions: [fixed] });
        }
      }
      return results;
    },
  },
  {
    id: 'autocorrect-inverted-case',
    type: 'autocorrect',
    message: 'Correct: Fix inverted Caps Lock casing',
    check: (text) => {
      const results: Array<{ start: number; end: number; suggestions: string[] }> = [];
      const regex = getCachedRegex('(?<!\\p{L})(\\p{Ll})(\\p{Lu}{3,})(?!\\p{L})', 'gu');
      let m: RegExpExecArray | null;
      while ((m = regex.exec(text)) !== null) {
        const fixed = m[1].toUpperCase() + m[2].toLowerCase();
        results.push({ start: m.index, end: m.index + m[0].length, suggestions: [fixed] });
      }
      return results;
    },
  },
  {
    id: 'autocorrect-space-before-punct',
    type: 'autocorrect',
    message: 'Correct: Remove extra space before punctuation',
    check: (text) =>
      reSearch(text, '[ \\t]+([,;:!?])', 'g', (m) => [m[1]]),
  },
  {
    id: 'autocorrect-missing-space-comma',
    type: 'autocorrect',
    message: 'Correct: Add space after comma',
    check: (text) =>
      reSearch(text, ',([^\\s0-9"\'»)\\]\\n])', 'g', (m) => [`, ${m[1]}`]),
  },
  {
    id: 'autocorrect-double-space',
    type: 'autocorrect',
    message: 'Correct: Replace multiple spaces with a single space',
    check: (text) =>
      reSearch(text, '[ \\t]{2,}', 'g', () => [' ']),
  },
  {
    id: 'autocorrect-double-punct',
    type: 'autocorrect',
    message: 'Correct: Clean repeated punctuation',
    check: (text) =>
      reSearch(text, '[!?]{2,}|(?<!\\.)\\.\\.(?!\\.)|[.]{4,}', 'g', (m) =>
        m[0].startsWith('.') ? (m[0].length >= 4 ? ['...'] : ['.', '...']) : [m[0][0]],
      ),
  },
  {
    id: 'autocorrect-no-space-period',
    type: 'autocorrect',
    message: 'Correct: Add space after full stop',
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
    message: 'Correct: Fix common typing slip',
    check: (text) =>
      reSearch(text, AUTOCORRECT_TYPO_PATTERN, 'giu', (m) => {
        const repl = AUTOCORRECT_TYPO_MAP.get(m[1].toLowerCase());
        return repl ? [matchFirstCase(m[1], repl)] : [];
      }).filter(r => r.suggestions.length > 0),
  },
];

export const grammarRules: CheckerRule[] = [
  // Universal repeated word (Greek & English)
  {
    id: 'repeated-word',
    type: 'grammar',
    message: 'Repeated word — remove duplicate',
    check: (text) =>
      reSearch(text, '(?<!\\p{L})(\\p{L}{3,})[ \\t]+\\1(?!\\p{L})', 'giu', (m) => [m[1]]),
  },
  // Greek grammar rules
  {
    id: 'greek-final-n',
    type: 'grammar',
    message: 'Γραμματική: Το τελικό «-ν» χάνεται πριν από β, γ, δ, ζ, θ, λ, μ, ν, ρ, σ, φ, χ',
    check: (text) =>
      reSearch(
        text,
        '(?<!\\p{L})(την|στην)[ \\t]+(?!(?:γκ|μπ|ντ|τζ|τσ))([βγδζθλμνρσφχ][\\u0370-\\u03FF\\u1F00-\\u1FFF]+)',
        'giu',
        (m) => [`${m[1].slice(0, -1)} ${m[2]}`],
      ),
  },
  {
    id: 'greek-oti-comma',
    type: 'grammar',
    message: 'Γραμματική: Χρήση «ό,τι» (οτιδήποτε) αντί «ότι»',
    check: (text) => {
      const results: Array<{ start: number; end: number; suggestions: string[] }> = [];
      const r1 = getCachedRegex('(?<!\\p{L})(ότι)[ \\t]+(κι[ \\t]+αν|και[ \\t]+αν|καλύτερ\\p{L}*|χειρότερ\\p{L}*|πιο\\b)', 'giu');
      let m: RegExpExecArray | null;
      while ((m = r1.exec(text)) !== null) {
        results.push({
          start: m.index,
          end: m.index + m[1].length,
          suggestions: [matchFirstCase(m[1], 'ό,τι')],
        });
      }
      const r2 = getCachedRegex('(?<!\\p{L})(από)[ \\t]+(ότι)(?!\\p{L})', 'giu');
      while ((m = r2.exec(text)) !== null) {
        results.push({
          start: m.index,
          end: m.index + m[0].length,
          suggestions: [`${m[1]} ό,τι`],
        });
      }
      return results;
    },
  },
  {
    id: 'greek-double-comparative',
    type: 'grammar',
    message: 'Διπλός συγκριτικός — αρκεί το επίθετο χωρίς «πιο»',
    check: (text) =>
      reSearch(
        text,
        '(?<!\\p{L})πιο\\s+(καλύτερ(?:ος|η|ο|οι|ες|α)|χειρότερ(?:ος|η|ο|οι|ες|α)|μεγαλύτερ(?:ος|η|ο|οι|ες|α)|μικρότερ(?:ος|η|ο|οι|ες|α)|ανώτερ(?:ος|η|ο)|κατώτερ(?:ος|η|ο))(?!\\p{L})',
        'giu',
        (m) => [m[1]],
      ),
  },
  // English grammar rules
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
        '\\b(better|worse|more|less|bigger|smaller|faster|slower|higher|lower|easier|harder|stronger|weaker|earlier|later)\\s+then\\b',
        'gi',
        (m) => [`${m[1]} than`],
      ),
  },
  {
    id: 'subject-verb-agreement',
    type: 'grammar',
    message: 'Subject–verb agreement mismatch',
    check: (text) => {
      const results: Array<{ start: number; end: number; suggestions: string[] }> = [];
      const r1 = getCachedRegex("\\b(he|she|it)\\s+don't\\b", 'gi');
      let m: RegExpExecArray | null;
      while ((m = r1.exec(text)) !== null) {
        results.push({ start: m.index, end: m.index + m[0].length, suggestions: [`${m[1]} doesn't`] });
      }
      const r2 = getCachedRegex('\\b(they|we|you)\\s+was\\b', 'gi');
      while ((m = r2.exec(text)) !== null) {
        results.push({ start: m.index, end: m.index + m[0].length, suggestions: [`${m[1]} were`] });
      }
      const r3 = getCachedRegex('\\b(this)\\s+(people|things|items|words|days|years|books|problems|issues)\\b', 'gi');
      while ((m = r3.exec(text)) !== null) {
        results.push({ start: m.index, end: m.index + m[0].length, suggestions: [`${matchFirstCase(m[1], 'these')} ${m[2]}`] });
      }
      const r4 = getCachedRegex('\\b(these)\\s+(person|thing|item|word|day|year|book|problem|issue)\\b', 'gi');
      while ((m = r4.exec(text)) !== null) {
        results.push({ start: m.index, end: m.index + m[0].length, suggestions: [`${matchFirstCase(m[1], 'this')} ${m[2]}`] });
      }
      return results;
    },
  },
  {
    id: 'double-negative',
    type: 'grammar',
    message: 'Double negative — use "anything" instead of "nothing"',
    check: (text) =>
      reSearch(
        text,
        "\\b((?:don't|doesn't|didn't|can't|won't|never|hardly)(?:\\s+\\w+)?)\\s+nothing\\b",
        'gi',
        (m) => [`${m[1]} anything`],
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
  {
    id: 'whose-whos',
    type: 'grammar',
    message: 'Use "whose" (possessive) instead of "who\'s" (who is)',
    check: (text) =>
      reSearch(text, "\\bwho's\\s+(car|house|book|idea|fault|turn|name|job)\\b", 'gi', (m) => [`whose ${m[1]}`]),
  },
];

const VERY_INTENSIFIERS: Record<string, string> = {
  good: 'excellent', bad: 'terrible', big: 'huge', small: 'tiny',
  fast: 'rapid', slow: 'sluggish', happy: 'delighted', sad: 'heartbroken',
  important: 'crucial', easy: 'effortless', hard: 'challenging', smart: 'brilliant',
  tired: 'exhausted', clear: 'crystal clear', useful: 'invaluable', strong: 'powerful',
  weak: 'fragile', hot: 'scorching', cold: 'freezing', old: 'ancient',
  nice: 'pleasant', funny: 'hilarious', angry: 'furious', scared: 'terrified',
};

const WORDY_ENTRIES: Array<[string, string[]]> = [
  ['in order to', ['to']],
  ['due to the fact that', ['because', 'since']],
  ['in spite of the fact that', ['although']],
  ['regardless of the fact that', ['although']],
  ['at this point in time', ['now', 'currently']],
  ['at the present time', ['now', 'currently']],
  ['at all times', ['always']],
  ['in the near future', ['soon']],
  ['on a daily basis', ['daily']],
  ['each and every', ['every']],
  ['first and foremost', ['first']],
  ['last but not least', ['finally']],
  ['have the ability to', ['can']],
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
const WORDY_MAP = new Map<string, string[]>(WORDY_ENTRIES);
const WORDY_PATTERN = `\\b(${WORDY_ENTRIES.map(([p]) => p.replace(/ /g, '\\s+')).join('|')})\\b`;

const EL_PLEONASM_ENTRIES: Array<[string, string[]]> = [
  ['όπως για παράδειγμα', ['όπως', 'για παράδειγμα']],
  ['όπως π.χ.', ['όπως', 'π.χ.']],
  ['εντελώς δωρεάν', ['δωρεάν']],
  ['τελικό αποτέλεσμα', ['αποτέλεσμα']],
  ['νέα καινοτομία', ['καινοτομία']],
  ['μελλοντικό σχέδιο', ['σχέδιο']],
  ['σε τελική ανάλυση', ['τελικά']],
  ['έχει σαν αποτέλεσμα', ['οδηγεί σε', 'προκαλεί']],
  ['έχει ως αποτέλεσμα', ['οδηγεί σε', 'προκαλεί']],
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
  ['λαμβάνει χώρα', ['γίνεται', 'διεξάγεται']],
  ['κάνει αναφορά', ['αναφέρεται']],
  ['δίνει έμφαση', ['τονίζει']],
  ['πάρα πολύ', ['ιδιαίτερα', 'εξαιρετικά']],
];
const EL_PLEONASM_MAP = new Map<string, string[]>(EL_PLEONASM_ENTRIES);
const EL_PLEONASM_PATTERN = `(?<!\\p{L})(${EL_PLEONASM_ENTRIES.map(([p]) => p.replace(/\./g, '\\.').replace(/ /g, '\\s+')).join('|')})(?!\\p{L})`;

const EL_FILLER_MAP: Record<string, string[]> = {
  'ουσιαστικά': ['στην πράξη', 'πραγματικά'],
  'βασικά': ['κυρίως', 'απλώς'],
  'κυριολεκτικά': ['πραγματικά'],
  'πρακτικά': ['στην πράξη'],
};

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
    check: (text) =>
      reSearch(text, WORDY_PATTERN, 'gi', (m) => {
        const key = m[1].toLowerCase().replace(/\s+/g, ' ');
        const repls = WORDY_MAP.get(key) || [];
        return repls.map(r => matchFirstCase(m[1], r));
      }),
  },
  {
    id: 'el-pleonasm',
    type: 'style',
    message: 'Ύφος: Περιφραστική έκφραση — προτιμήστε πιο λιτή διατύπωση',
    check: (text) =>
      reSearch(text, EL_PLEONASM_PATTERN, 'giu', (m) => {
        const key = m[1].toLowerCase().replace(/\s+/g, ' ');
        const repls = EL_PLEONASM_MAP.get(key) || [];
        return repls.map(r => matchFirstCase(m[1], r));
      }),
  },
  {
    id: 'el-filler-words',
    type: 'style',
    message: 'Ύφος: Λέξη πλήρωσης — ελέγξτε αν προσθέτει νόημα',
    check: (text) =>
      wbSearch(text, 'ουσιαστικά|βασικά|κυριολεκτικά|πρακτικά', 'giu', []).map((r) => {
        const word = text.slice(r.start, r.end);
        const repls = EL_FILLER_MAP[word.toLowerCase()] || [];
        return { ...r, suggestions: repls.map(rep => matchFirstCase(word, rep)) };
      }),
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
        const lastIdx = new Map<string, number>();
        let wm: RegExpExecArray | null;
        while ((wm = wordRe.exec(sText)) !== null) {
          const norm = wm[0].toLowerCase().replace(/ς/g, 'σ');
          if (REPEAT_STOPWORDS.has(norm)) continue;
          const prev = lastIdx.get(norm);
          if (prev !== undefined && wm.index - prev <= 55 && wm.index - prev > wm[0].length + 2) {
            results.push({ start: sOff + wm.index, end: sOff + wm.index + wm[0].length, suggestions: [] });
          }
          lastIdx.set(norm, wm.index);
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
