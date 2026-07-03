const config = require('../../src/config');
const { generateInsights, AiUnavailableError } = require('../../src/ai/insightsService');

const incident = {
  id: 1, title: 'Server down', description: 'Prod returning 500s', severity: 'high', status: 'open',
};

describe('insightsService.generateInsights', () => {
  const originalProvider = config.ai.provider;
  const originalAnthropicKey = config.ai.anthropic.apiKey;
  const originalOpenaiKey = config.ai.openai.apiKey;

  afterEach(() => {
    config.ai.provider = originalProvider;
    config.ai.anthropic.apiKey = originalAnthropicKey;
    config.ai.openai.apiKey = originalOpenaiKey;
  });

  test('throws AiUnavailableError (503) when no API key is configured for the active provider', async () => {
    config.ai.provider = 'anthropic';
    config.ai.anthropic.apiKey = null;
    await expect(generateInsights(incident)).rejects.toThrow(AiUnavailableError);
  });

  test('returns parsed insights when the provider responds with valid JSON', async () => {
    config.ai.provider = 'anthropic';
    config.ai.anthropic.apiKey = 'test-key';
    const provider = jest.fn().mockResolvedValue(JSON.stringify({
      summary: 'Prod outage on server X',
      suggestedSeverity: 'critical',
      possibleRootCause: 'Memory leak',
    }));

    const result = await generateInsights(incident, provider);
    expect(result).toEqual({
      summary: 'Prod outage on server X',
      suggestedSeverity: 'critical',
      possibleRootCause: 'Memory leak',
    });
    expect(provider).toHaveBeenCalledTimes(1);
  });

  test('extracts JSON even when the model wraps it in prose or markdown fences', async () => {
    config.ai.provider = 'anthropic';
    config.ai.anthropic.apiKey = 'test-key';
    const provider = jest.fn().mockResolvedValue(
      '```json\n{"summary": "s", "suggestedSeverity": "low", "possibleRootCause": "r"}\n```',
    );

    const result = await generateInsights(incident, provider);
    expect(result.summary).toBe('s');
  });

  test('normalizes a provider network failure into AiUnavailableError, never throwing raw', async () => {
    config.ai.provider = 'anthropic';
    config.ai.anthropic.apiKey = 'test-key';
    const provider = jest.fn().mockRejectedValue(new Error('ECONNRESET'));

    await expect(generateInsights(incident, provider)).rejects.toThrow(AiUnavailableError);
  });

  test('normalizes an aborted (timed out) call into AiUnavailableError', async () => {
    config.ai.provider = 'anthropic';
    config.ai.anthropic.apiKey = 'test-key';
    const abortError = new Error('The operation was aborted');
    abortError.name = 'AbortError';
    const provider = jest.fn().mockRejectedValue(abortError);

    await expect(generateInsights(incident, provider)).rejects.toThrow(AiUnavailableError);
  });

  test('normalizes malformed (non-JSON) provider output into AiUnavailableError', async () => {
    config.ai.provider = 'anthropic';
    config.ai.anthropic.apiKey = 'test-key';
    const provider = jest.fn().mockResolvedValue('sorry, I cannot help with that');

    await expect(generateInsights(incident, provider)).rejects.toThrow(AiUnavailableError);
  });

  test('normalizes a response that fails schema validation into AiUnavailableError', async () => {
    config.ai.provider = 'anthropic';
    config.ai.anthropic.apiKey = 'test-key';
    const provider = jest.fn().mockResolvedValue(JSON.stringify({ summary: 'ok', suggestedSeverity: 'extreme', possibleRootCause: 'r' }));

    await expect(generateInsights(incident, provider)).rejects.toThrow(AiUnavailableError);
  });

  test('switches to the openai provider when AI_PROVIDER=openai, using its own key/model', async () => {
    config.ai.provider = 'openai';
    config.ai.openai.apiKey = 'openai-test-key';
    config.ai.anthropic.apiKey = null; // proves it's not falling back to anthropic
    const provider = jest.fn().mockResolvedValue(JSON.stringify({
      summary: 'from openai', suggestedSeverity: 'low', possibleRootCause: 'r',
    }));

    const result = await generateInsights(incident, provider);
    expect(result.summary).toBe('from openai');
  });

  test('throws AiUnavailableError when AI_PROVIDER=openai but OPENAI_API_KEY is missing', async () => {
    config.ai.provider = 'openai';
    config.ai.openai.apiKey = null;
    await expect(generateInsights(incident)).rejects.toThrow(AiUnavailableError);
  });
});
