const { z } = require('zod');
const { STATUSES } = require('../domain/statusStateMachine');

const SEVERITIES = ['low', 'medium', 'high', 'critical'];

const createIncidentSchema = z.object({
  title: z.string().trim().min(3, 'Title must be at least 3 characters').max(200, 'Title must be at most 200 characters'),
  description: z.string().trim().min(5, 'Description must be at least 5 characters').max(5000, 'Description must be at most 5000 characters'),
  severity: z.enum(SEVERITIES, { errorMap: () => ({ message: `Severity must be one of: ${SEVERITIES.join(', ')}` }) }),
});

const updateStatusSchema = z.object({
  status: z.enum(STATUSES, { errorMap: () => ({ message: `Status must be one of: ${STATUSES.join(', ')}` }) }),
});

const updateSeveritySchema = z.object({
  severity: z.enum(SEVERITIES, { errorMap: () => ({ message: `Severity must be one of: ${SEVERITIES.join(', ')}` }) }),
});

const listQuerySchema = z.object({
  severity: z.enum(SEVERITIES).optional(),
  status: z.enum(STATUSES).optional(),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().positive().max(100).default(20),
});

const idParamSchema = z.object({
  id: z.coerce.number().int().positive(),
});

module.exports = {
  SEVERITIES,
  STATUSES,
  createIncidentSchema,
  updateStatusSchema,
  updateSeveritySchema,
  listQuerySchema,
  idParamSchema,
};
