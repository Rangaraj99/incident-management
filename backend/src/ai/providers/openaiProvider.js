const OPENAI_API_URL = 'https://api.openai.com/v1/chat/completions';

// Same signature as callAnthropic (prompt/apiKey/model/timeoutMs in, raw text
// out) so insightsService can select either provider without special-casing.
async function callOpenAI({ prompt, apiKey, model, timeoutMs }) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(OPENAI_API_URL, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        max_tokens: 512,
        messages: [{ role: 'user', content: prompt }],
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      const body = await response.text().catch(() => '');
      throw new Error(`OpenAI API responded with ${response.status}: ${body.slice(0, 500)}`);
    }

    const data = await response.json();
    const text = data?.choices?.[0]?.message?.content;
    if (!text) {
      throw new Error('OpenAI API returned no message content');
    }
    return text;
  } finally {
    clearTimeout(timeout);
  }
}

module.exports = { callOpenAI };
