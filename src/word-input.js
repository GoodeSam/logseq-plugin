/**
 * Extract a word from block content or selection.
 * Replaces prompt() which is blocked in Logseq's plugin iframe sandbox.
 */

const BLOCK_MARKERS = /^(TODO|DONE|LATER|NOW|WAITING|CANCELLED)\s+/;
const MARKDOWN_BOLD = /\*\*([^*]+)\*\*/g;
const MARKDOWN_ITALIC = /\*([^*]+)\*/g;
const MARKDOWN_CODE = /`([^`]+)`/g;

function stripMarkdown(text) {
  return text
    .replace(MARKDOWN_BOLD, '$1')
    .replace(MARKDOWN_ITALIC, '$1')
    .replace(MARKDOWN_CODE, '$1');
}

function stripBlockMarkers(text) {
  // If text is exactly a marker (no content after), return empty
  if (/^(TODO|DONE|LATER|NOW|WAITING|CANCELLED)$/.test(text.trim())) return '';
  return text.replace(BLOCK_MARKERS, '');
}

/**
 * Extract a word to look up.
 * @param {string} blockContent - The block's text content
 * @param {string} [selectedText] - Optional selected text from the editor
 * @returns {string|null} The word to look up, or null
 */
export function extractWordFromBlock(blockContent, selectedText) {
  // Use selection if provided
  if (selectedText && selectedText.trim()) {
    return selectedText.trim();
  }

  // Clean block content
  let cleaned = stripBlockMarkers(blockContent.trim());
  cleaned = stripMarkdown(cleaned).trim();

  if (!cleaned) return null;

  // Single word → return it
  const words = cleaned.split(/\s+/);
  if (words.length === 1) return words[0];

  // Multi-word → return first word
  return words[0];
}

/**
 * Extract the word at a given cursor position in block content.
 * @param {string} content - The block's text content
 * @param {number|null} pos - Cursor character offset
 * @returns {string|null} The word at cursor, or null
 */
export function extractWordAtCursor(content, pos) {
  if (!content || !content.length) return null;

  // Fall back to first word if pos is invalid
  if (pos === null || pos === undefined) {
    return extractWordFromBlock(content);
  }

  // Clamp pos to content bounds
  const p = Math.min(Math.max(0, pos), content.length);

  // Word characters: letters, digits, apostrophe, hyphen
  const isWordChar = (ch) => /[\w'-]/u.test(ch);

  // If cursor is on whitespace/punctuation, check if we're right after a word
  if (p >= content.length || !isWordChar(content[p])) {
    // Try the character just before cursor
    if (p > 0 && isWordChar(content[p - 1])) {
      // Fall through — expand from p-1
      return expandWord(content, p - 1, isWordChar);
    }
    return null;
  }

  return expandWord(content, p, isWordChar);
}

function expandWord(content, pos, isWordChar) {
  let start = pos;
  let end = pos;

  while (start > 0 && isWordChar(content[start - 1])) start--;
  while (end < content.length - 1 && isWordChar(content[end + 1])) end++;

  const word = content.slice(start, end + 1);
  // Strip trailing punctuation that's not part of the word (e.g., trailing hyphen)
  return word.replace(/[-']+$/, '') || null;
}
