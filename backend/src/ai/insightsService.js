const { z } = require('zod');
const { AppError } = require('../errors/AppError');
const { callAnthropic } = require('./providers/anthropicProvider');
const { callOpenAI } = require('./providers/openaiProvider');
const config = require('../config');
const { logger } = require('../logger');

class AiUnavailableError extends AppError {
  constructor(message = 'AI insights are not available right now') {
    super(message, 503);
  }
}

// Adding a provider = one new module with the callAnthropic/callOpenAI
// signature, registered here, selectable via AI_PROVIDER without touching
// anything else in this file.
const PROVIDER_CALLERS = { anthropic: callAnthropic, openai: callOpenAI };

function getActiveProvider() {
  const name = config.ai.provider;
  const providerConfig = config.ai[name];
  return {
    name,
    apiKey: providerConfig?.apiKey,
    model: providerConfig?.model,
    call: PROVIDER_CALLERS[name],
  };
}

const insightsSchema = z.object({
  summary: z.string().min(1),
  suggestedSeverity: z.enum(['low', 'medium', 'high', 'critical']),
  possibleRootCause: z.string().min(1),
});

function buildPrompt(incident) {
  return `You are assisting with incident triage for an internal incident management tool.
Respond with ONLY a single JSON object (no markdown fences, no prose before or after) matching exactly this shape:
{"summary": string, "suggestedSeverity": "low"|"medium"|"high"|"critical", "possibleRootCause": string}

Title: ${incident.title}
Description: ${incident.description}
Current severity: ${incident.severity}
Current status: ${incident.status}`;
}

function extractJson(text) {
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start === -1 || end === -1 || end < start) {
    throw new Error('AI response did not contain a JSON object');
  }
  return JSON.parse(text.slice(start, end + 1));
}

// Fully isolated: every failure mode (missing key, network error, timeout,
// malformed JSON, schema mismatch) is caught here and normalized into
// AiUnavailableError so a bad AI call can never crash the process or affect
// core CRUD. `providerOverride` is injectable for testing without real API calls.
async function generateInsights(incident, providerOverride) {
  const active = getActiveProvider();
  const call = providerOverride || active.call;

  if (!active.apiKey) {
    throw new AiUnavailableError(`AI insights are not configured (missing API key for provider "${active.name}")`);
  }

  let rawText;
  try {
    rawText = await call({
      prompt: buildPrompt(incident),
      apiKey: active.apiKey,
      model: active.model,
      timeoutMs: config.ai.timeoutMs,
    });
  } catch (err) {
    logger.warn({ err, incidentId: incident.id }, 'AI provider call failed');
    if (err.name === 'AbortError') {
      throw new AiUnavailableError('AI insights request timed out');
    }
    throw new AiUnavailableError('AI insights are temporarily unavailable');
  }

  try {
    return insightsSchema.parse(extractJson(rawText));
  } catch (err) {
    logger.warn({ err, incidentId: incident.id }, 'AI response failed schema validation');
    throw new AiUnavailableError('AI returned an unexpected response format');
  }
}

module.exports = { generateInsights, AiUnavailableError };
