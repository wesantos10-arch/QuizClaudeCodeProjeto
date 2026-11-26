import { foldText } from "./text";

// Short words only match as whole tokens (avoids false positives such as "Cuiabá" or "Scunthorpe").
const WHOLE_WORDS = [
  // pt
  "cu",
  "pau",
  "rola",
  "pica",
  "puta",
  "puto",
  "foda",
  "fodase",
  "bosta",
  "merda",
  "porra",
  "caralho",
  "buceta",
  "xoxota",
  "cacete",
  "otario",
  "otaria",
  "arrombado",
  "arrombada",
  "viado",
  "bicha",
  "corno",
  "vagabunda",
  "vagabundo",
  "piranha",
  "babaca",
  "escroto",
  "retardado",
  // en
  "ass",
  "fuck",
  "fucker",
  "fucking",
  "shit",
  "bitch",
  "cunt",
  "dick",
  "cock",
  "pussy",
  "whore",
  "slut",
  "bastard",
  "fag",
  "faggot",
  "nigger",
  "nigga",
  "retard",
  "nazi",
  "hitler",
];

// Long, unambiguous stems also match inside other words ("xXcaralhoXx", "fuckyou").
const SUBSTRINGS = [
  "caralh",
  "buceta",
  "porra",
  "merda",
  "arromb",
  "fuck",
  "shit",
  "bitch",
  "nigg",
  "faggot",
  "hitler",
  "nazi",
];

const LEET: Record<string, string> = {
  "0": "o",
  "1": "i",
  "3": "e",
  "4": "a",
  "5": "s",
  "7": "t",
  "@": "a",
  $: "s",
};

const wholeWords = new Set(WHOLE_WORDS);

/** True when the nickname/team contains an offensive term (prd.md RF-14). */
export function containsProfanity(input: string): boolean {
  const folded = foldText(input).replace(/[013457@$]/g, (c) => LEET[c] ?? c);
  const tokens = folded.split(/[^a-z]+/).filter(Boolean);
  if (tokens.some((t) => wholeWords.has(t))) return true;

  // Letters only, with repeated letters collapsed: "f.u.c.k", "merdaaa".
  const squashed = folded.replace(/[^a-z]/g, "").replace(/(.)\1+/g, "$1");
  return SUBSTRINGS.some((s) => squashed.includes(s.replace(/(.)\1+/g, "$1")));
}
