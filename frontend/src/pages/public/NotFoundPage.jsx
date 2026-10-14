import { useSeo } from '../../hooks/useSeo';
import { Button } from '../../components/ui/Button';

export default function NotFoundPage() {
  useSeo({ title: 'Page not found', noindex: true });
  return (
    <section className="section">
      <div className="container text-center" style={{ maxWidth: 560 }}>
        <p className="eyebrow" style={{ justifyContent: 'center' }}>404</p>
        <h1>Page not found</h1>
        <p className="lead" style={{ marginInline: 'auto' }}>Sorry, the page you are looking for does not exist or has moved.</p>
        <div className="row" style={{ justifyContent: 'center' }}>
          <Button to="/">Back to home</Button>
          <Button to="/contact" variant="outline">Contact us</Button>
        </div>
      </div>
    </section>
  );
}
