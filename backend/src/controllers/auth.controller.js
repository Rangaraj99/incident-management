const { signupSchema, loginSchema } = require('../validators/auth.validator');
const { ValidationError } = require('../errors/AppError');

function parseOrThrow(schema, data) {
  const result = schema.safeParse(data);
  if (!result.success) {
    throw new ValidationError('Validation failed', result.error.flatten().fieldErrors);
  }
  return result.data;
}

function createAuthController(service) {
  function signup(req, res) {
    const data = parseOrThrow(signupSchema, req.body);
    const { user, token } = service.signup(data);
    res.status(201).json({ user, token });
  }

  function login(req, res) {
    const data = parseOrThrow(loginSchema, req.body);
    const { user, token } = service.login(data);
    res.json({ user, token });
  }

  function logout(req, res) {
    res.status(204).end();
  }

  function me(req, res) {
    res.json(service.getUserById(req.user.id));
  }

  return { signup, login, logout, me };
}

module.exports = { createAuthController };
