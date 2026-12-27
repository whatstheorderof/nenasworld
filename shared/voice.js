// Her lines are written in a relaxed lower case; this puts the capitals back for anyone reading them:
// the start of each sentence, and "I" (with I'm, I'll, I've, I'd). Everything else is left as written.
export function voice(text) {
  if (!text) return text;
  return String(text)
    .replace(/(^|[^\p{L}\p{N}'’])i(?!\.\p{L})(?=$|[^\p{L}\p{N}'’]|['’](?:m|ll|ve|d)\b)/gu, '$1I')
    .replace(/(^|[^\p{L}\p{N}@/._-])nena(?=$|[^\p{L}\p{N}@/_-])/gu, '$1Nena')   // her own name
    .replace(/(^|[.!?…]["”’)]?\s+|\n\s*)(["“‘(]?)(\p{Ll})/gu, (m, a, q, c) => a + q + c.toUpperCase())
    .replace(/^(["“‘(]?)(\p{Ll})/u, (m, q, c) => q + c.toUpperCase());
}
