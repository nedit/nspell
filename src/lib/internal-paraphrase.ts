// Internal paraphrase engine — synonym replacement + sentence transforms
// 100% offline, no API calls, GB English + Greek aware
// Uses existing dictionaries: personal, auto-learn, technical, Greek, GB English

import { SYNONYMS, TRANSFORMS } from './synonyms-en-gb';
import { dictionary } from './dictionary';
import { isTechWord, userTechDict } from './techdict';
import { EL_WORDS } from './wordlist-el';

export type InternalPreset = 'improve' | 'rephrase' | 'shorten' | 'expand' | 'professional' | 'grammar' | 'simplify';

// ─── Language detection ───

function isGreekChar(c: string): boolean {
  const code = c.charCodeAt(0);
  return (code >= 0x0370 && code <= 0x03FF) || (code >= 0x1F00 && code <= 0x1FFF);
}

function isGreekSegment(text: string): boolean {
  let greek = 0, latin = 0;
  for (const c of text) {
    if (isGreekChar(c)) greek++;
    else if (/[a-zA-Z]/.test(c)) latin++;
  }
  return greek > latin;
}

// ─── Protected token detection ───
// Never paraphrase these

const URL_RE = /https?:\/\/\S+/;
const EMAIL_RE = /\S+@\S+\.\S+/;
const PATH_RE = /(?:\/[\w.-]+){2,}|[A-Z]:\\[\w\\.-]+/;
const CODE_RE = /`[^`]+`/;
const NUM_RE = /^\d[\d.,:%€$£¥]*$/;

function isProtectedToken(token: string): boolean {
  const t = token.trim();
  if (!t) return true;
  if (NUM_RE.test(t)) return true;
  if (URL_RE.test(t)) return true;
  if (EMAIL_RE.test(t)) return true;
  if (PATH_RE.test(t)) return true;
  if (CODE_RE.test(t)) return true;
  // All-caps abbreviation (2+ chars)
  if (/^[A-Z]{2,}$/.test(t)) return true;
  // Technical term
  if (isTechWord(t) || userTechDict.has(t.toLowerCase())) return true;
  return false;
}

// ─── Common "stop" words that should rarely be replaced ───
const STOP_WORDS = new Set([
  'the', 'a', 'an', 'is', 'are', 'was', 'were', 'be', 'been', 'being',
  'have', 'has', 'had', 'do', 'does', 'did', 'will', 'would', 'could',
  'should', 'may', 'might', 'shall', 'can', 'must', 'to', 'of', 'in',
  'for', 'on', 'with', 'at', 'by', 'from', 'up', 'about', 'into', 'through',
  'during', 'before', 'after', 'above', 'below', 'between', 'under', 'over',
  'this', 'that', 'these', 'those', 'my', 'your', 'his', 'her', 'its',
  'our', 'their', 'i', 'you', 'he', 'she', 'it', 'we', 'they', 'me',
  'him', 'us', 'them', 'who', 'what', 'which', 'when', 'where', 'how',
  'not', 'no', 'nor', 'and', 'or', 'as', 'than',
]);

// ─── Greek synonym map (lightweight, common replacements) ───
const GREEK_SYNONYMS: Record<string, string[]> = {
  'μεγάλος': ['σημαντικός', 'τεράστιος', 'ευρύς'],
  'μικρός': ['ελάχιστος', 'περιορισμένος', 'μηδαμινός'],
  'καλός': ['εξαιρετικός', 'θαυμάσιος', 'ικανοποιητικός'],
  'κακός': ['αρνητικός', 'δυσμενής', 'ανεπαρκής'],
  'σημαντικός': ['κρίσιμος', 'ουσιαστικός', 'ζωτικός'],
  'νέος': ['πρόσφατος', 'σύγχρονος', 'καινούριος'],
  'παλιός': ['αρχαίος', 'προηγούμενος', 'πρώην'],
  'γρήγορα': ['ταχέως', 'άμεσα', 'σύντομα'],
  'αργά': ['σταδιακά', 'βραδέως'],
  'πολύ': ['εξαιρετικά', 'ιδιαίτερα', 'αρκετά'],
  'λίγο': ['ελαφρώς', 'κάπως'],
  'επίσης': ['ακόμη', 'παράλληλα', 'ωστόσο'],
  'όμως': ['ωστόσο', 'παρόλα αυτά', 'εντούτοις'],
  'γιατί': ['διότι', 'επειδή', 'καθώς'],
  'αλλά': ['ωστόσο', 'παρά ταύτα', 'εντούτοις'],
  'πρέπει': ['οφείλει', 'χρειάζεται', 'απαιτείται'],
  'μπορεί': ['δύναται', 'είναι δυνατόν'],
  'θέλω': ['επιθυμώ', 'προτιμώ'],
  'βλέπω': ['παρατηρώ', 'αντιλαμβάνομαι', 'διακρίνω'],
  'λέω': ['αναφέρω', 'δηλώνω', 'εκφράζω'],
  'κάνω': ['πραγματοποιώ', 'εκτελώ', 'υλοποιώ'],
  'δίνω': ['παρέχω', 'προσφέρω', 'χορηγώ'],
  'παίρνω': ['λαμβάνω', 'αποκτώ', 'εξασφαλίζω'],
  'βρίσκω': ['ανακαλύπτω', 'εντοπίζω', 'ανευρίσκω'],
  'χρησιμοποιώ': ['αξιοποιώ', 'εφαρμόζω'],
  'βοηθάω': ['υποστηρίζω', 'συνδράμω', 'ενισχύω'],
  'δουλειά': ['εργασία', 'απασχόληση', 'έργο'],
  'πρόβλημα': ['ζήτημα', 'δυσκολία', 'εμπόδιο'],
  'τρόπος': ['μέθοδος', 'προσέγγιση', 'διαδικασία'],
  'αποτέλεσμα': ['έκβαση', 'συνέπεια', 'απόρροια'],
};

// ─── Greek phrase transforms ───
const GREEK_PHRASE_TRANSFORMS: Array<{ pattern: RegExp; replace: string; modes: InternalPreset[] }> = [
  { pattern: /\bγια να μπορέσω να\b/gi, replace: 'ώστε να', modes: ['shorten', 'improve', 'simplify'] },
  { pattern: /\bγια τον λόγο ότι\b/gi, replace: 'επειδή', modes: ['shorten', 'improve', 'simplify'] },
  { pattern: /\bτη στιγμή που\b/gi, replace: 'όταν', modes: ['shorten', 'simplify'] },
  { pattern: /\bμε σκοπό να\b/gi, replace: 'για να', modes: ['shorten', 'simplify'] },
  { pattern: /\bσε σχέση με\b/gi, replace: 'σχετικά με', modes: ['improve', 'professional'] },
  { pattern: /\bλόγω του γεγονότος ότι\b/gi, replace: 'επειδή', modes: ['shorten', 'improve', 'simplify'] },
];

// ─── Mode-specific phrase transforms (English) ───
const MODE_PHRASES: Array<{ pattern: RegExp; replace: string; modes: InternalPreset[] }> = [
  // Wordiness — shorten, improve, grammar (cleanup), simplify
  { pattern: /\bin order to\b/gi, replace: 'to', modes: ['shorten', 'improve', 'grammar', 'simplify'] },
  { pattern: /\bdue to the fact that\b/gi, replace: 'because', modes: ['shorten', 'improve', 'grammar', 'simplify'] },
  { pattern: /\bat this point in time\b/gi, replace: 'now', modes: ['shorten', 'improve', 'grammar', 'simplify'] },
  { pattern: /\bin the event that\b/gi, replace: 'if', modes: ['shorten', 'improve', 'grammar', 'simplify'] },
  { pattern: /\ba large number of\b/gi, replace: 'many', modes: ['shorten', 'improve', 'simplify'] },
  { pattern: /\ba lot of\b/gi, replace: 'many', modes: ['shorten', 'improve', 'simplify'] },
  { pattern: /\bmake use of\b/gi, replace: 'use', modes: ['shorten', 'improve', 'simplify'] },
  { pattern: /\bgive rise to\b/gi, replace: 'cause', modes: ['shorten', 'improve', 'simplify'] },
  { pattern: /\btake into account\b/gi, replace: 'consider', modes: ['shorten', 'improve', 'simplify'] },
  { pattern: /\bon the basis of\b/gi, replace: 'based on', modes: ['shorten', 'improve', 'simplify'] },
  { pattern: /\bwith regard to\b/gi, replace: 'about', modes: ['shorten', 'improve', 'simplify'] },
  { pattern: /\bin relation to\b/gi, replace: 'about', modes: ['shorten', 'improve', 'simplify'] },
  { pattern: /\bis able to\b/gi, replace: 'can', modes: ['shorten', 'improve', 'simplify'] },
  { pattern: /\bhas the ability to\b/gi, replace: 'can', modes: ['shorten', 'improve', 'simplify'] },
  { pattern: /\beach and every\b/gi, replace: 'every', modes: ['shorten', 'improve', 'simplify'] },
  { pattern: /\bfirst and foremost\b/gi, replace: 'first', modes: ['shorten', 'improve', 'simplify'] },
  { pattern: /\bas a matter of fact\b/gi, replace: 'in fact', modes: ['shorten', 'improve', 'simplify'] },
  { pattern: /\bat the present time\b/gi, replace: 'now', modes: ['shorten', 'improve', 'simplify'] },
  { pattern: /\bfor the purpose of\b/gi, replace: 'to', modes: ['shorten', 'improve', 'simplify'] },
  { pattern: /\bin spite of the fact that\b/gi, replace: 'although', modes: ['shorten', 'improve', 'simplify'] },
  { pattern: /\bin the near future\b/gi, replace: 'soon', modes: ['shorten', 'improve', 'simplify'] },
  { pattern: /\bit is important to note that\b/gi, replace: 'notably,', modes: ['shorten', 'improve'] },
  { pattern: /\bit should be noted that\b/gi, replace: 'notably,', modes: ['shorten', 'improve'] },
  { pattern: /\bthe fact that\b/gi, replace: 'that', modes: ['shorten', 'simplify'] },
  { pattern: /\bby means of\b/gi, replace: 'by', modes: ['shorten', 'simplify'] },
  { pattern: /\bin conjunction with\b/gi, replace: 'with', modes: ['shorten', 'simplify'] },
  { pattern: /\bwith the exception of\b/gi, replace: 'except', modes: ['shorten', 'simplify'] },
  { pattern: /\bprior to\b/gi, replace: 'before', modes: ['shorten', 'simplify'] },
  { pattern: /\bsubsequent to\b/gi, replace: 'after', modes: ['shorten', 'simplify'] },

  // Professional — more formal phrasing (only in professional mode)
  { pattern: /\bI think\b/g, replace: 'I believe', modes: ['professional'] },
  { pattern: /\bget back to you\b/gi, replace: 'follow up with you', modes: ['professional'] },
  { pattern: /\bsort out\b/gi, replace: 'resolve', modes: ['professional'] },
  { pattern: /\bfigure out\b/gi, replace: 'determine', modes: ['professional'] },
  { pattern: /\bcome up with\b/gi, replace: 'develop', modes: ['professional'] },
  { pattern: /\blook into\b/gi, replace: 'investigate', modes: ['professional'] },
  { pattern: /\bset up\b/gi, replace: 'establish', modes: ['professional'] },
  { pattern: /\bcarry out\b/gi, replace: 'execute', modes: ['professional'] },
  { pattern: /\bpoint out\b/gi, replace: 'highlight', modes: ['professional'] },
  { pattern: /\bbring up\b/gi, replace: 'raise', modes: ['professional'] },
  { pattern: /\bfind out\b/gi, replace: 'ascertain', modes: ['professional'] },
  { pattern: /\bput together\b/gi, replace: 'compile', modes: ['professional'] },
  { pattern: /\bgot rid of\b/gi, replace: 'eliminated', modes: ['professional'] },

  // Simplify — make complex → simple
  { pattern: /\bnotwithstanding\b/gi, replace: 'despite', modes: ['simplify'] },
  { pattern: /\bnevertheless\b/gi, replace: 'still', modes: ['simplify'] },
  { pattern: /\bfurthermore\b/gi, replace: 'also', modes: ['simplify'] },
  { pattern: /\bconsequently\b/gi, replace: 'so', modes: ['simplify'] },
  { pattern: /\bapproximately\b/gi, replace: 'about', modes: ['simplify'] },
  { pattern: /\bin order to\b/gi, replace: 'to', modes: ['simplify'] },
];

// ─── Filler patterns for shorten mode ───
const FILLER_PATTERNS: Array<{ pattern: RegExp; replace: string }> = [
  { pattern: /\b(very|really|quite|rather|somewhat|fairly|pretty)\s+/gi, replace: '' },
  { pattern: /\bactually[,]?\s+/gi, replace: '' },
  { pattern: /\bbasically[,]?\s+/gi, replace: '' },
  { pattern: /\bhonestly[,]?\s+/gi, replace: '' },
  { pattern: /\bliterally\s+/gi, replace: '' },
  { pattern: /\bobviously[,]?\s+/gi, replace: '' },
  { pattern: /\bclearly[,]?\s+/gi, replace: '' },
  { pattern: /\bjust\s+/gi, replace: '' },
];

// ─── Contraction expansions for professional mode ───
const CONTRACTIONS: Array<[RegExp, string]> = [
  [/\bdon't\b/gi, 'do not'], [/\bcan't\b/gi, 'cannot'], [/\bwon't\b/gi, 'will not'],
  [/\bshouldn't\b/gi, 'should not'], [/\bcouldn't\b/gi, 'could not'], [/\bwouldn't\b/gi, 'would not'],
  [/\bisn't\b/gi, 'is not'], [/\baren't\b/gi, 'are not'], [/\bwasn't\b/gi, 'was not'],
  [/\bweren't\b/gi, 'were not'], [/\bhaven't\b/gi, 'have not'], [/\bhasn't\b/gi, 'has not'],
  [/\bdidn't\b/gi, 'did not'], [/\bit's\b/gi, 'it is'], [/\bthat's\b/gi, 'that is'],
  [/\bthere's\b/gi, 'there is'], [/\bI'm\b/g, 'I am'], [/\bI've\b/g, 'I have'],
  [/\bI'll\b/g, 'I shall'], [/\bI'd\b/g, 'I would'], [/\bwe're\b/gi, 'we are'],
  [/\bwe've\b/gi, 'we have'], [/\bwe'll\b/gi, 'we shall'], [/\bthey're\b/gi, 'they are'],
  [/\bthey've\b/gi, 'they have'], [/\bthey'll\b/gi, 'they will'], [/\byou're\b/gi, 'you are'],
  [/\byou've\b/gi, 'you have'], [/\byou'll\b/gi, 'you will'], [/\blet's\b/gi, 'let us'],
];

// ─── Professional informal → formal word swaps ───
const FORMAL_SWAPS: Array<[RegExp, string]> = [
  [/\bget\b/gi, 'obtain'], [/\bgot\b/gi, 'obtained'], [/\bgets\b/gi, 'obtains'],
  [/\bgetting\b/gi, 'obtaining'], [/\bkids\b/gi, 'children'], [/\bguys\b/gi, 'individuals'],
  [/\bstuff\b/gi, 'materials'], [/\bthings\b/gi, 'matters'], [/\bokay\b/gi, 'acceptable'],
  [/\bok\b/gi, 'acceptable'], [/\bbad\b/gi, 'unsatisfactory'], [/\bfix\b/gi, 'rectify'],
  [/\bhelp\b/gi, 'assist'], [/\bshow\b/gi, 'demonstrate'], [/\bstart\b/gi, 'commence'],
  [/\bend\b/gi, 'conclude'], [/\bbuy\b/gi, 'purchase'], [/\bneed\b/gi, 'require'],
  [/\btry\b/gi, 'endeavour'], [/\buse\b/gi, 'utilise'], [/\bask\b/gi, 'inquire'],
  [/\btell\b/gi, 'inform'], [/\bbig\b/gi, 'substantial'], [/\bgood\b/gi, 'satisfactory'],
  [/\bnice\b/gi, 'commendable'], [/\ba lot of\b/gi, 'numerous'], [/\blots of\b/gi, 'numerous'],
];

// ─── Simplify: complex → simple word swaps ───
const SIMPLE_SWAPS: Array<[RegExp, string]> = [
  [/\butilise\b/gi, 'use'], [/\bcommence\b/gi, 'start'], [/\bterminate\b/gi, 'end'],
  [/\bfacilitate\b/gi, 'help'], [/\bdemonstrate\b/gi, 'show'], [/\bacquire\b/gi, 'get'],
  [/\bendeavour\b/gi, 'try'], [/\bascertain\b/gi, 'find out'], [/\bsubsequently\b/gi, 'then'],
  [/\bpurchase\b/gi, 'buy'], [/\brectify\b/gi, 'fix'], [/\bcompensate\b/gi, 'pay'],
  [/\bnumerous\b/gi, 'many'], [/\bsufficient\b/gi, 'enough'], [/\badditional\b/gi, 'extra'],
  [/\bapproximate\b/gi, 'rough'], [/\binitiate\b/gi, 'start'], [/\bimplement\b/gi, 'do'],
  [/\bmodify\b/gi, 'change'], [/\brequire\b/gi, 'need'], [/\bobtain\b/gi, 'get'],
  [/\binquire\b/gi, 'ask'], [/\binform\b/gi, 'tell'], [/\bsubstantial\b/gi, 'large'],
  [/\bcommendable\b/gi, 'good'], [/\bsatisfactory\b/gi, 'good'],
];

// ─── Case matching utility ───
function matchCase(original: string, replacement: string): string {
  if (!original || !replacement) return replacement;
  if (original === original.toUpperCase() && original.length > 1) return replacement.toUpperCase();
  if (original[0] === original[0].toUpperCase()) {
    return replacement[0].toUpperCase() + replacement.slice(1);
  }
  return replacement;
}

// ─── Smart synonym replacement ───
// Mode-aware, avoids stop words, respects learned preferences, no repetition
function replaceWithSynonyms(
  text: string,
  intensity: number,
  mode: InternalPreset,
  isGreek: boolean,
): string {
  // Split preserving whitespace and punctuation
  const tokens = text.split(/(\s+|[.,;:!?'"()\[\]{}—–\-])/);
  const result: string[] = [];
  const usedReplacements = new Set<string>(); // avoid same synonym twice

  for (const token of tokens) {
    const lower = token.toLowerCase();

    // Skip whitespace/punctuation/protected/stop words
    if (!token.trim() || /^[.,;:!?'"()\[\]{}—–\-]+$/.test(token)) {
      result.push(token);
      continue;
    }
    if (isProtectedToken(token)) {
      result.push(token);
      continue;
    }

    // Greek text — use Greek synonyms
    if (isGreek) {
      const greekSyns = GREEK_SYNONYMS[lower];
      if (greekSyns && greekSyns.length > 0 && Math.random() < intensity) {
        const available = greekSyns.filter(s => !usedReplacements.has(s));
        if (available.length > 0) {
          // Prefer user-learned words
          const scored = available.map(s => ({ s, freq: dictionary.getFreq(s) }));
          scored.sort((a, b) => b.freq - a.freq);
          const preferred = scored.filter(x => x.freq > 0);
          const pick = preferred.length > 0
            ? preferred[0].s
            : scored[Math.floor(Math.random() * Math.min(scored.length, 3))].s;
          usedReplacements.add(pick);
          result.push(matchCase(token, pick));
          continue;
        }
      }
      result.push(token);
      continue;
    }

    // English — skip stop words (too risky to replace)
    if (STOP_WORDS.has(lower)) {
      result.push(token);
      continue;
    }

    // Check if user has a learned correction for this word (preferred wording)
    const learned = dictionary.getCorrection(lower);
    if (learned && learned !== lower && mode !== 'grammar') {
      result.push(matchCase(token, learned));
      continue;
    }

    const syns = SYNONYMS[lower];
    if (!syns || syns.length === 0 || Math.random() >= intensity) {
      result.push(token);
      continue;
    }

    // Filter synonyms based on mode
    let candidates = syns.filter(s => !usedReplacements.has(s) && s !== lower);

    if (mode === 'simplify') {
      // Prefer shorter, simpler words
      candidates.sort((a, b) => a.length - b.length);
      candidates = candidates.slice(0, 3);
    } else if (mode === 'professional') {
      // Prefer longer, more formal words
      candidates.sort((a, b) => b.length - a.length);
      candidates = candidates.slice(0, 3);
    } else if (mode === 'shorten') {
      // Prefer shorter alternatives
      candidates = candidates.filter(s => s.length <= token.length);
      if (candidates.length === 0) { result.push(token); continue; }
    }

    if (candidates.length === 0) {
      result.push(token);
      continue;
    }

    // Prefer user-learned/frequent words
    const scored = candidates.map(s => ({ s, freq: dictionary.getFreq(s) }));
    scored.sort((a, b) => b.freq - a.freq);
    const preferred = scored.filter(x => x.freq > 0);
    const pick = preferred.length > 0
      ? preferred[0].s
      : scored[Math.floor(Math.random() * Math.min(scored.length, 3))].s;

    usedReplacements.add(pick);
    result.push(matchCase(token, pick));
  }

  return result.join('');
}

// ─── Apply mode-specific phrase transforms ───
function applyPhraseTransforms(text: string, mode: InternalPreset, isGreek: boolean): string {
  let result = text;

  if (isGreek) {
    for (const t of GREEK_PHRASE_TRANSFORMS) {
      if (t.modes.includes(mode)) {
        result = result.replace(t.pattern, t.replace);
      }
    }
  } else {
    for (const t of MODE_PHRASES) {
      if (t.modes.includes(mode)) {
        result = result.replace(t.pattern, t.replace);
      }
    }
  }

  // Clean up double spaces
  result = result.replace(/\s{2,}/g, ' ');
  return result;
}

// ─── Process text line-by-line, preserving structure ───
// Headings, bullets, blank lines are preserved
function processPreservingStructure(text: string, processor: (line: string, isGreek: boolean) => string): string {
  return text.split('\n').map(line => {
    const trimmed = line.trim();
    // Preserve blank lines
    if (!trimmed) return line;
    // Preserve heading-like lines (# Markdown or very short uppercase)
    if (/^#{1,6}\s/.test(trimmed)) return line;
    // Preserve bullet/numbered list markers — process only the content part
    const bulletMatch = trimmed.match(/^(\s*(?:[-*•]\s+|\d+[.)]\s+))(.*)/);
    if (bulletMatch) {
      const [, prefix, content] = bulletMatch;
      const indent = line.match(/^(\s*)/)?.[1] || '';
      return indent + prefix + processor(content, isGreekSegment(content));
    }
    return processor(line, isGreekSegment(line));
  }).join('\n');
}

// ─── Mode implementations ───

function improve(text: string): string {
  return processPreservingStructure(text, (line, greek) => {
    let result = applyPhraseTransforms(line, 'improve', greek);
    result = replaceWithSynonyms(result, 0.25, 'improve', greek);
    return result;
  });
}

function rephrase(text: string): string {
  return processPreservingStructure(text, (line, greek) => {
    let result = applyPhraseTransforms(line, 'rephrase', greek);
    result = replaceWithSynonyms(result, 0.45, 'rephrase', greek);
    return result;
  });
}

function shorten(text: string): string {
  return processPreservingStructure(text, (line, greek) => {
    let result = applyPhraseTransforms(line, 'shorten', greek);
    // Remove fillers (English only)
    if (!greek) {
      for (const f of FILLER_PATTERNS) {
        result = result.replace(f.pattern, f.replace);
      }
    }
    result = replaceWithSynonyms(result, 0.15, 'shorten', greek);
    result = result.replace(/\s{2,}/g, ' ').trim();
    return result;
  });
}

function expand(text: string): string {
  const lines = text.split('\n');
  const result: string[] = [];

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) { result.push(line); continue; }
    // Don't expand headings or bullets beyond synonym work
    const greek = isGreekSegment(trimmed);

    // Split into sentences
    const sentences = trimmed.split(/(?<=[.!?])\s+/);
    const expanded: string[] = [];

    for (let i = 0; i < sentences.length; i++) {
      let s = sentences[i];
      s = replaceWithSynonyms(s, 0.2, 'expand', greek);

      // Add connectors between sentences (not the first)
      if (i > 0 && Math.random() < 0.25) {
        const connectors = greek
          ? ['Επιπλέον, ', 'Επίσης, ', 'Παράλληλα, ', 'Ωστόσο, ']
          : ['Furthermore, ', 'Additionally, ', 'Moreover, ', 'In addition, ', 'It is worth noting that '];
        const connector = connectors[Math.floor(Math.random() * connectors.length)];
        s = connector + s[0].toLowerCase() + s.slice(1);
      }
      expanded.push(s);
    }
    result.push(expanded.join(' '));
  }
  return result.join('\n');
}

function toProfessional(text: string): string {
  return processPreservingStructure(text, (line, greek) => {
    if (greek) {
      // Light formality for Greek — just synonym replacement with formal preference
      return replaceWithSynonyms(line, 0.3, 'professional', true);
    }
    let result = line;
    // Phase-first: multi-word replacements
    result = applyPhraseTransforms(result, 'professional', false);
    // Expand contractions
    for (const [pattern, replacement] of CONTRACTIONS) {
      result = result.replace(pattern, replacement);
    }
    // Formal word swaps
    for (const [pattern, replacement] of FORMAL_SWAPS) {
      result = result.replace(pattern, replacement);
    }
    return result;
  });
}

function cleanup(text: string): string {
  return processPreservingStructure(text, (line, greek) => {
    let result = applyPhraseTransforms(line, 'grammar', greek);
    // Fix spacing issues
    result = result.replace(/\s{2,}/g, ' ');
    result = result.replace(/\s+([.,;:!?])/g, '$1');
    result = result.replace(/([.,;:!?])([^\s\d"'\u2019)}\]])/g, '$1 $2');
    return result.trim();
  });
}

function simplify(text: string): string {
  return processPreservingStructure(text, (line, greek) => {
    if (greek) {
      return replaceWithSynonyms(line, 0.3, 'simplify', true);
    }
    let result = line;
    // Phrase simplifications first
    result = applyPhraseTransforms(result, 'simplify', false);
    // Word-level simplifications
    for (const [pattern, replacement] of SIMPLE_SWAPS) {
      result = result.replace(pattern, replacement);
    }
    // Light synonym replacement preferring shorter words
    result = replaceWithSynonyms(result, 0.15, 'simplify', false);
    return result;
  });
}

// ─── Main internal paraphrase function ───
export function internalParaphrase(text: string, preset: InternalPreset): string {
  if (!text.trim()) return text;

  switch (preset) {
    case 'improve':      return improve(text);
    case 'rephrase':     return rephrase(text);
    case 'shorten':      return shorten(text);
    case 'expand':       return expand(text);
    case 'professional': return toProfessional(text);
    case 'grammar':      return cleanup(text);
    case 'simplify':     return simplify(text);
    default:             return improve(text);
  }
}

// ─── Get available internal presets ───
export const INTERNAL_PRESETS = [
  { id: 'improve' as const, label: '✨ Improve Writing', desc: 'Better clarity & flow' },
  { id: 'rephrase' as const, label: '🔄 Rephrase', desc: 'Different words, same meaning' },
  { id: 'shorten' as const, label: '✂️ Shorten', desc: 'Remove filler & wordiness' },
  { id: 'expand' as const, label: '📝 Expand', desc: 'Add detail & connectors' },
  { id: 'professional' as const, label: '👔 Professional', desc: 'Formal business tone' },
  { id: 'grammar' as const, label: '📖 Clean Up', desc: 'Fix spacing & wordiness' },
  { id: 'simplify' as const, label: '💡 Simplify', desc: 'Use simpler words' },
];
