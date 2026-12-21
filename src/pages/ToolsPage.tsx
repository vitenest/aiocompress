import { Link } from 'react-router-dom';
import { SEO } from '../components/SEO';
import { Breadcrumbs } from '../components/ui';
import { toolPages } from '../data/toolPages';
import type { ToolPage } from '../data/toolPages';
import { getRoute, SITE_URL } from '../routes';

const GROUPS: [ToolPage['group'], string][] = [
  ['Image', 'Images'], ['Video', 'Videos'], ['PDF', 'PDF'], ['Document', 'Documents'], ['Audio', 'Audio'], ['Archive', 'Archives and folders'], ['Guide', 'Guides'],
];

/** Every page in one place, so that people and search engines can find them all. */
export default function ToolsPage() {
  const route = getRoute('/tools')!;
  return (
    <div className="container seo-page">
      <SEO
        path="/tools"
        schema={[{
          '@type': 'ItemList',
          itemListElement: toolPages.map((p, i) => ({ '@type': 'ListItem', position: i + 1, name: p.h1, url: `${SITE_URL}${p.path}` })),
        }]}
      />
      <div className="seo-breadcrumbs">
        <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: route.h1 }]} />
      </div>
      <div className="seo-content seo-content--wide">
        <h1 className="tool-shell__title">{route.h1}</h1>
        {GROUPS.map(([group, title]) => (
          <section key={group}>
            <h2>{title}</h2>
            <ul className="seo-links">
              {toolPages.filter((p) => p.group === group).map((p) => <li key={p.path}><Link to={p.path}>{p.h1}</Link></li>)}
              {group === 'Guide' && <li><Link to="/compression-guide">Complete Guide to File Compression</Link></li>}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
