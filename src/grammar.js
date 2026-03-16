/**
 * Grammar analysis module — uses OpenAI to analyze English sentence structure.
 */

export function buildGrammarPrompt(text) {
  return [
    {
      role: 'system',
      content: `You are an English grammar analyst. Given a sentence, provide a clear and concise grammar analysis in Chinese. Include:

1. **句子结构** (Sentence Structure): Identify the subject, predicate, object, and any modifiers (S + V + O pattern).
2. **时态与语态** (Tense & Voice): What tense is used and whether it's active or passive.
3. **从句分析** (Clause Analysis): Identify any subordinate clauses (adverbial, relative, noun clauses) and their function.
4. **关键词性** (Key Parts of Speech): Label the part of speech for key words.
5. **难点解析** (Difficulty Notes): Explain any tricky grammar points, idiomatic usage, or common learner mistakes.

Format with clear labels. Be concise but thorough. Use Chinese for explanations.`,
    },
    { role: 'user', content: text },
  ];
}

export async function analyzeGrammar(text, apiKey, model) {
  if (!apiKey) return null;

  try {
    const resp = await window.fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: model || 'gpt-4o-mini',
        messages: buildGrammarPrompt(text),
        temperature: 0.3,
      }),
    });

    if (!resp.ok) {
      const errData = await resp.json().catch(() => ({}));
      console.error('Grammar API error:', errData.error?.message || resp.status);
      return null;
    }

    const data = await resp.json();
    const content = data?.choices?.[0]?.message?.content;
    if (!content) return null;
    return content.trim();
  } catch (err) {
    console.error('Grammar analysis error:', err);
    return null;
  }
}
