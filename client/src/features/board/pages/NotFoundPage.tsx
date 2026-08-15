import { Link } from "react-router-dom";

export function NotFoundPage() {
  return (
    <section className="not-found">
      <h2>Page not found</h2>
      <p>The page does not exist.</p>
      <Link to="/boards/new">Go to board shell</Link>
    </section>
  );
}
