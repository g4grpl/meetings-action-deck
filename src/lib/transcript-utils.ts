export const SINGLE_PASS_CHAR_LIMIT = 350_000;
export const CHUNK_SIZE_CHARS = 180_000;

/**
 * Losslessly compacts raw meeting transcripts (Zoom, Wispr Flow, VTT, Teams)
 * by removing WebVTT boilerplate, standalone cue sequence numbers, and excess
 * whitespace without discarding substantive text, speakers, or timestamps.
 */
export function compactTranscript(rawText: string): string {
  return rawText
    .replace(/\r\n/g, "\n")
    .replace(/^WEBVTT[^\n]*\n?/i, "")
    .split("\n")
    .map((line) => line.replace(/[ \t]+/g, " ").trim())
    .filter((line) => {
      if (!line) return false;
      // Drop pure VTT cue index numbers (e.g. "42")
      if (/^\d{1,6}$/.test(line)) return false;
      return true;
    })
    .join("\n")
    .trim();
}

/**
 * Splits extremely long transcripts (> SINGLE_PASS_CHAR_LIMIT) on newline
 * boundaries so map-reduce summarization preserves beginning, middle, and end.
 */
export function splitTranscriptChunks(
  text: string,
  chunkSize = CHUNK_SIZE_CHARS
): string[] {
  if (text.length <= chunkSize) return [text];

  const chunks: string[] = [];
  let cursor = 0;

  while (cursor < text.length) {
    if (cursor + chunkSize >= text.length) {
      chunks.push(text.slice(cursor));
      break;
    }
    const windowEnd = cursor + chunkSize;
    const newlineBreak = text.lastIndexOf("\n", windowEnd);
    const splitAt = newlineBreak > cursor + chunkSize * 0.5 ? newlineBreak : windowEnd;
    chunks.push(text.slice(cursor, splitAt).trim());
    cursor = splitAt + 1;
  }

  return chunks.filter((c) => c.length > 0);
}
