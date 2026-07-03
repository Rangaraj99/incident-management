import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useFocusHeading } from '../hooks/useFocusHeading';

function validate(form) {
  if (form.name.trim().length < 2) return 'Name must be at least 2 characters.';
  if (form.password.length < 8) return 'Password must be at least 8 characters.';
  return null;
}

export default function SignupPage() {
  const headingRef = useFocusHeading();
  const { signup } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [clientError, setClientError] = useState(null);
  const [serverError, setServerError] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validationError = validate(form);
    if (validationError) {
      setClientError(validationError);
      return;
    }
    setClientError(null);
    setServerError(null);
    setIsSubmitting(true);
    try {
      await signup(form.name, form.email, form.password);
      navigate('/');
    } catch (err) {
      setServerError(err?.response?.data?.error?.message || 'Failed to sign up.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const error = clientError || serverError;

  return (
    <div>
      <h1 tabIndex={-1} ref={headingRef}>Sign up</h1>

      <form className="form-grid" onSubmit={handleSubmit} noValidate aria-label="Sign up">
        <div className="field">
          <label htmlFor="signup-name">Name</label>
          <input
            id="signup-name"
            name="name"
            type="text"
            value={form.name}
            onChange={handleChange}
            autoComplete="name"
            required
          />
        </div>

        <div className="field">
          <label htmlFor="signup-email">Email</label>
          <input
            id="signup-email"
            name="email"
            type="email"
            value={form.email}
            onChange={handleChange}
            autoComplete="email"
            required
          />
        </div>

        <div className="field">
          <label htmlFor="signup-password">Password</label>
          <input
            id="signup-password"
            name="password"
            type="password"
            value={form.password}
            onChange={handleChange}
            autoComplete="new-password"
            required
          />
        </div>

        {error && <p role="alert">{error}</p>}

        <button type="submit" className="btn btn-accent" disabled={isSubmitting} aria-busy={isSubmitting}>
          {isSubmitting ? 'Signing up…' : 'Sign up'}
        </button>
      </form>

      <p>Already have an account? <Link to="/login">Log in</Link></p>
    </div>
  );
}
