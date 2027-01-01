const TAIL_CHARS = 420;
const SENTENCE_END = /[.?!]["'”’)]?\s+|[。！？]\s*|\n+/;

const flatten = (markdown: string) =>
  markdown
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/\*\*|`+/g, "")
    .replace(/\s+/g, " ")
    .trim();

/** The newest stretch of a thought as plain text, from the start of a sentence where it has one. */
export function thoughtTail(markdown: string, maxChars = TAIL_CHARS): string {
  if (markdown.length <= maxChars) return flatten(markdown);
  const stretch = markdown.trimEnd().slice(-maxChars);
  const sentence = SENTENCE_END.exec(stretch);
  const boundary =
    sentence && sentence.index + sentence[0].length < stretch.length
      ? sentence
      : /\s+/.exec(stretch);
  return flatten(boundary ? stretch.slice(boundary.index + boundary[0].length) : stretch);
}
