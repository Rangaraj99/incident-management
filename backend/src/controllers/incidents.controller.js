const {
  createIncidentSchema,
  updateStatusSchema,
  updateSeveritySchema,
  listQuerySchema,
  idParamSchema,
} = require('../validators/incidents.validator');
const { ValidationError } = require('../errors/AppError');
const { generateInsights } = require('../ai/insightsService');

function parseOrThrow(schema, data) {
  const result = schema.safeParse(data);
  if (!result.success) {
    throw new ValidationError('Validation failed', result.error.flatten().fieldErrors);
  }
  return result.data;
}

function createIncidentsController(service) {
  function create(req, res) {
    const data = parseOrThrow(createIncidentSchema, req.body);
    const idempotencyKey = req.get('Idempotency-Key') || undefined;
    const { incident, replayed } = service.createIncident(data, idempotencyKey, req.user.id);
    res.status(replayed ? 200 : 201).json(incident);
  }

  function list(req, res) {
    const query = parseOrThrow(listQuerySchema, req.query);
    const result = service.listIncidents(query);
    res.json(result);
  }

  function getOne(req, res) {
    const { id } = parseOrThrow(idParamSchema, req.params);
    const incident = service.getIncidentOrThrow(id);
    res.json(incident);
  }

  function updateStatus(req, res) {
    const { id } = parseOrThrow(idParamSchema, req.params);
    const { status } = parseOrThrow(updateStatusSchema, req.body);
    const incident = service.updateStatus(id, status, req.user.id);
    res.json(incident);
  }

  function getStatusHistory(req, res) {
    const { id } = parseOrThrow(idParamSchema, req.params);
    const history = service.getStatusHistory(id);
    res.json(history);
  }

  function updateSeverity(req, res) {
    const { id } = parseOrThrow(idParamSchema, req.params);
    const { severity } = parseOrThrow(updateSeveritySchema, req.body);
    const incident = service.updateSeverity(id, severity, req.user.id);
    res.json(incident);
  }

  async function getAiInsights(req, res) {
    const { id } = parseOrThrow(idParamSchema, req.params);
    const incident = service.getIncidentOrThrow(id);
    const insights = await generateInsights(incident);
    res.json(insights);
  }

  return {
    create, list, getOne, updateStatus, getStatusHistory, updateSeverity, getAiInsights,
  };
}

module.exports = { createIncidentsController };
