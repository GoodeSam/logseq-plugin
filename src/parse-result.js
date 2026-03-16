/**
 * Parse EN/CN/PRON formatted lookup results.
 */

export function parseResult(text) {
  if (!text) return null;

  const lines = text.split('\n');
  const enLine = lines.find(l => l.trim().startsWith('EN:'));
  const cnLine = lines.find(l => l.trim().startsWith('CN:'));
  const pronLine = lines.find(l => l.trim().startsWith('PRON:'));

  if (!enLine && !cnLine) return null;

  const english = enLine ? enLine.replace(/^.*?EN:\s*/, '').trim() : '';
  const chinese = cnLine ? cnLine.replace(/^.*?CN:\s*/, '').trim() : '';
  const pronunciation = pronLine ? pronLine.replace(/^.*?PRON:\s*/, '').trim() : '';

  // Extract POS from english: "(adj.) feeling happy" -> pos="adj.", englishDef="feeling happy"
  let pos = '';
  let englishDef = english;
  const posMatch = english.match(/^\(([^)]+)\)\s*/);
  if (posMatch) {
    pos = posMatch[1];
    englishDef = english.slice(posMatch[0].length);
  }

  return { english, chinese, pronunciation, pos, englishDef };
}
