export default function AsyncState({ isLoading, isError, error, isEmpty, emptyMessage, children }) {
  if (isLoading) {
    return <p role="status">Loading…</p>;
  }

  if (isError) {
    return <p role="alert">Something went wrong: {error?.message || 'Unknown error'}</p>;
  }

  if (isEmpty) {
    return <p className="empty-state">{emptyMessage || 'Nothing to show yet.'}</p>;
  }

  return children;
}
