/**
 * TDD Tests for text-to-speech module.
 * Uses OpenAI TTS API to pronounce English words and sentences.
 *
 * @vitest-environment happy-dom
 */
import { describe, test, expect, beforeEach, vi } from 'vitest';

let playTTS, TTS_MODEL, TTS_VOICE;

// Shared mock audio instance for assertions
let mockAudio;

function setupAudioMock() {
  const playFn = vi.fn().mockResolvedValue(undefined);
  window.Audio = class MockAudio {
    constructor() {
      this.play = playFn;
      this.onended = null;
      this.onerror = null;
      // Capture the created instance for assertions
      mockAudio = this;
    }
  };
  URL.createObjectURL = vi.fn(() => 'blob:fake-url');
  URL.revokeObjectURL = vi.fn();
}

beforeEach(async () => {
  vi.resetModules();
  const mod = await import('../src/tts.js');
  playTTS = mod.playTTS;
  TTS_MODEL = mod.TTS_MODEL;
  TTS_VOICE = mod.TTS_VOICE;
});

describe('TTS constants', () => {
  test('uses tts-1 model', () => {
    expect(TTS_MODEL).toBe('tts-1');
  });

  test('uses alloy voice', () => {
    expect(TTS_VOICE).toBe('alloy');
  });
});

describe('playTTS', () => {
  test('returns null when no API key provided', async () => {
    const result = await playTTS('hello', '');
    expect(result).toBeNull();
  });

  test('returns null for empty text', async () => {
    const result = await playTTS('', 'sk-test');
    expect(result).toBeNull();
  });

  test('calls OpenAI TTS endpoint with correct params', async () => {
    const mockBlob = new Blob(['fake-audio'], { type: 'audio/mpeg' });
    window.fetch = vi.fn().mockResolvedValue({
      ok: true,
      blob: () => Promise.resolve(mockBlob),
    });
    setupAudioMock();

    await playTTS('hello', 'sk-test');

    expect(window.fetch).toHaveBeenCalledWith(
      'https://api.openai.com/v1/audio/speech',
      expect.objectContaining({
        method: 'POST',
        headers: expect.objectContaining({
          'Authorization': 'Bearer sk-test',
        }),
      }),
    );

    const callBody = JSON.parse(window.fetch.mock.calls[0][1].body);
    expect(callBody.model).toBe('tts-1');
    expect(callBody.input).toBe('hello');
    expect(callBody.voice).toBe('alloy');
    expect(callBody.response_format).toBe('mp3');
  });

  test('plays audio after successful API call', async () => {
    const mockBlob = new Blob(['fake-audio'], { type: 'audio/mpeg' });
    window.fetch = vi.fn().mockResolvedValue({
      ok: true,
      blob: () => Promise.resolve(mockBlob),
    });
    setupAudioMock();

    await playTTS('hello', 'sk-test');
    expect(mockAudio.play).toHaveBeenCalled();
  });

  test('cleans up blob URL on audio end', async () => {
    const mockBlob = new Blob(['fake-audio'], { type: 'audio/mpeg' });
    window.fetch = vi.fn().mockResolvedValue({
      ok: true,
      blob: () => Promise.resolve(mockBlob),
    });
    setupAudioMock();

    await playTTS('hello', 'sk-test');

    expect(mockAudio.onended).toBeTypeOf('function');
    mockAudio.onended();
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:fake-url');
  });

  test('returns error message on API failure', async () => {
    window.fetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 401,
    });

    const result = await playTTS('hello', 'sk-bad');
    expect(result).toContain('error');
  });

  test('returns error message on network failure', async () => {
    window.fetch = vi.fn().mockRejectedValue(new Error('Network error'));

    const result = await playTTS('hello', 'sk-test');
    expect(result).toContain('error');
  });
});
