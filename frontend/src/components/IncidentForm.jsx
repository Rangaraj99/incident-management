import { useState } from 'react';

const SEVERITIES = ['low', 'medium', 'high', 'critical'];

function validate(form) {
  if (form.title.trim().length < 3) return 'Title must be at least 3 characters.';
  if (form.title.trim().length > 200) return 'Title must be at most 200 characters.';
  if (form.description.trim().length < 5) return 'Description must be at least 5 characters.';
  return null;
}

export default function IncidentForm({ onSubmit, isSubmitting, submitError }) {
  const [form, setForm] = useState({ title: '', description: '', severity: 'low' });
  const [clientError, setClientError] = useState(null);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validationError = validate(form);
    if (validationError) {
      setClientError(validationError);
      return;
    }
    setClientError(null);
    const ok = await onSubmit(form);
    if (ok) {
      setForm({ title: '', description: '', severity: 'low' });
    }
  };

  const error = clientError || submitError;

  return (
    <form className="form-grid" onSubmit={handleSubmit} noValidate>
      <div className="field">
        <label htmlFor="incident-title">Title</label>
        <input
          id="incident-title"
          name="title"
          type="text"
          value={form.title}
          onChange={handleChange}
          required
        />
      </div>

      <div className="field">
        <label htmlFor="incident-description">Description</label>
        <textarea
          id="incident-description"
          name="description"
          rows={4}
          value={form.description}
          onChange={handleChange}
          required
        />
      </div>

      <div className="field">
        <label htmlFor="incident-severity">Severity</label>
        <select id="incident-severity" name="severity" value={form.severity} onChange={handleChange}>
          {SEVERITIES.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </div>

      {error && <p role="alert">{error}</p>}

      <button type="submit" className="btn btn-accent" disabled={isSubmitting} aria-busy={isSubmitting}>
        {isSubmitting ? 'Creating…' : 'Create Incident'}
      </button>
    </form>
  );
}
