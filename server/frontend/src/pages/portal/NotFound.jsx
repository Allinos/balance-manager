/**
 * "Page not found": addresses the website does not have, and unknown articles. The server sends it with status 404
 * and <meta name="robots" content="noindex"> (entry-server.jsx), so search engines drop such addresses.
 */

import { Link } from 'react-router-dom';
import { SiteFooter, SiteHeader } from '../../App.jsx';

export function NotFoundPage() {
  return (
    <div className="site">
      <SiteHeader nav />
      <main className="lp-section narrow not-found" data-testid="not-found">
        <span className="lp-eyebrow">Error 404</span>
        <h1 className="lp-title">This page could not be found</h1>
        <p className="lp-lead">The address may be mistyped, or the page has moved. These may help:</p>
        <div className="hero-cta">
          <Link className="btn btn-primary" to="/">
            DocGen home
          </Link>
          <Link className="btn" to="/articles">
            Articles &amp; guides
          </Link>
          <Link className="btn" to="/free-download">
            Free Download
          </Link>
          <Link className="btn" to="/support">
            Help &amp; Support
          </Link>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}

export default NotFoundPage;
