/**
 * Text-to-speech module — uses OpenAI TTS API for English pronunciation.
 */

export const TTS_MODEL = 'tts-1';
export const TTS_VOICE = 'alloy';

/**
 * Play text-to-speech audio via OpenAI API.
 * @param {string} text - Text to pronounce
 * @param {string} apiKey - OpenAI API key
 * @returns {Promise<null|string>} null if skipped, 'ok' on success, error string on failure
 */
export async function playTTS(text, apiKey) {
  if (!apiKey) return null;
  if (!text || !text.trim()) return null;

  try {
    const resp = await window.fetch('https://api.openai.com/v1/audio/speech', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: TTS_MODEL,
        input: text,
        voice: TTS_VOICE,
        response_format: 'mp3',
      }),
    });

    if (!resp.ok) {
      return `TTS error: ${resp.status}`;
    }

    const blob = await resp.blob();
    const url = URL.createObjectURL(blob);
    const audio = new Audio(url);
    const revokeUrl = () => URL.revokeObjectURL(url);
    audio.onended = revokeUrl;
    audio.onerror = revokeUrl;
    await audio.play().catch(revokeUrl);
    return 'ok';
  } catch (err) {
    return `TTS error: ${err.message}`;
  }
}
