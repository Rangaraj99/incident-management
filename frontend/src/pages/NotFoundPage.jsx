import { Link } from 'react-router-dom';
import { useFocusHeading } from '../hooks/useFocusHeading';

export default function NotFoundPage() {
  const headingRef = useFocusHeading();

  return (
    <div>
      <h1 tabIndex={-1} ref={headingRef}>Page not found</h1>
      <p><Link to="/">Back to incidents</Link></p>
    </div>
  );
}
