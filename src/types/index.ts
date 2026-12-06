export type IssueType = 'spelling' | 'grammar' | 'style' | 'clarity' | 'punctuation' | 'autocorrect' | 'unverified';
export type IssueStatus = 'active' | 'ignored' | 'fixed' | 'stale';

export interface Issue {
  id: string;
  type: IssueType;
  message: string;
  shortMessage: string;
  suggestions: string[];
  start: number;
  end: number;
  context: string;
  ruleId: string;
  status: IssueStatus;
  word: string;
}

export interface AutoFixEntry {
  id: string;
  original: string;
  replacement: string;
  reason: string;
  start: number;
  end: number;
  ts: number;
}

export const LANGUAGES: Record<string, string> = {
  auto: '🌐 Auto Detect',
  el: '🇬🇷 Ελληνικά',
  en: '🇬🇧 English',
  de: '🇩🇪 Deutsch',
  fr: '🇫🇷 Français',
  es: '🇪🇸 Español',
  it: '🇮🇹 Italiano',
  pt: '🇵🇹 Português',
  nl: '🇳🇱 Nederlands',
  pl: '🇵🇱 Polski',
  ro: '🇷🇴 Română',
  uk: '🇺🇦 Українська',
  ru: '🇷🇺 Русский',
  sk: '🇸🇰 Slovenčina',
  sl: '🇸🇮 Slovenščina',
  sv: '🇸🇪 Svenska',
  da: '🇩🇰 Dansk',
  nb: '🇳🇴 Norsk Bokmål',
  fi: '🇫🇮 Suomi',
  cs: '🇨🇿 Čeština',
  ca: '🇪🇸 Català',
  gl: '🇪🇸 Galego',
  ast: '🇪🇸 Asturianu',
  be: '🇧🇾 Беларуская',
  br: '🇫🇷 Brezhoneg',
  ga: '🇮🇪 Gaeilge',
  tl: '🇵🇭 Tagalog',
  ta: '🇮🇳 தமிழ்',
  ar: '🇸🇦 العربية',
  ja: '🇯🇵 日本語',
  zh: '🇨🇳 中文',
  km: '🇰🇭 ខ្មែរ',
  eo: '🟢 Esperanto',
};

export const LT_LANG_MAP: Record<string, string> = {
  el: 'el-GR', en: 'en-US', de: 'de-DE', fr: 'fr-FR',
  es: 'es-ES', it: 'it-IT', pt: 'pt-PT', nl: 'nl-NL',
  pl: 'pl-PL', ro: 'ro-RO', uk: 'uk-UA', ru: 'ru-RU',
  sk: 'sk-SK', sl: 'sl-SI', sv: 'sv-SE', da: 'da-DK',
  nb: 'nb-NO', fi: 'fi-FI', cs: 'cs-CZ', ca: 'ca-ES',
  gl: 'gl-ES', ast: 'ast-ES', be: 'be-BY', br: 'br-FR',
  ga: 'ga-IE', tl: 'tl-PH', ta: 'ta-IN', ar: 'ar',
  ja: 'ja-JP', zh: 'zh-CN', km: 'km-KH', eo: 'eo',
  auto: 'auto',
};
