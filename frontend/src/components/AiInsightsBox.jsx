import SeverityBadge from './SeverityBadge';

export default function AiInsightsBox({
  insights, isLoading, isError, error, onGenerate, onAcceptSeverity, currentSeverity, canManageSeverity,
}) {
  return (
    <section className="ai-insights-box" aria-labelledby="ai-insights-heading">
      <h3 id="ai-insights-heading" style={{ borderColor: 'var(--color-amber)', color: 'var(--color-navy)' }}>
        AI Suggestions
      </h3>

      <button type="button" className="btn" onClick={onGenerate} disabled={isLoading} aria-busy={isLoading}>
        {isLoading ? 'Analyzing…' : 'Get AI Insights'}
      </button>

      {isError && (
        <p role="alert" style={{ marginTop: '0.75rem' }}>
          {error?.response?.status === 503
            ? 'AI insights are unavailable right now. Core incident data is unaffected.'
            : `Couldn't generate insights: ${error?.message || 'Unknown error'}`}
        </p>
      )}

      {insights && !isLoading && (
        <dl style={{ marginTop: '0.75rem' }}>
          <dt>Summary</dt>
          <dd>{insights.summary}</dd>

          <dt>Suggested severity</dt>
          <dd style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <SeverityBadge severity={insights.suggestedSeverity} />
            {insights.suggestedSeverity !== currentSeverity && canManageSeverity && (
              <button type="button" className="btn btn-accent" onClick={() => onAcceptSeverity(insights.suggestedSeverity)}>
                Accept suggestion
              </button>
            )}
            {insights.suggestedSeverity !== currentSeverity && !canManageSeverity && (
              <span style={{ fontSize: '0.8rem', color: 'var(--color-periwinkle)' }}>Only admins can change severity.</span>
            )}
          </dd>

          <dt>Possible root cause</dt>
          <dd>{insights.possibleRootCause}</dd>
        </dl>
      )}

      <p style={{ fontSize: '0.8rem', color: 'var(--color-periwinkle)', marginTop: '0.75rem', marginBottom: 0 }}>
        AI-generated suggestions are not applied automatically — review before accepting.
      </p>
    </section>
  );
}
