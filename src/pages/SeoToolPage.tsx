import { Link } from 'react-router-dom';
import { SEO, appSchema, articleSchema, faqSchema } from '../components/SEO';
import { Breadcrumbs } from '../components/ui';
import { AdSlot } from '../components/AdSlot';
import { ToolShell } from '../components/ToolShell';
import { getRoute } from '../routes';
import type { ToolPage } from '../data/toolPages';

/** The main page of each group, shown between Home and the page itself. */
const HUBS: Record<ToolPage['group'], string> = {
  Image: '/image-compressor',
  Video: '/video-compressor',
  PDF: '/pdf-compressor',
  Document: '/document-compressor',
  Audio: '/audio-compressor',
  Archive: '/archive-compressor',
  Guide: '/compression-guide',
};

// While a place has no ad of its own, it shows the ad of a ready ViteNest place
const FALLBACK = { content: 'after-content', 'content-2': 'top', 'content-3': 'footer' } as const;
const Ad = ({ place }: { place: keyof typeof FALLBACK }) => (
  <div className="seo-ad">
    <AdSlot placement={place} fallback={FALLBACK[place]} />
  </div>
);

export function SeoToolPage({ page }: { page: ToolPage }) {
  const hub = HUBS[page.group];
  const crumbs = [
    { label: 'Home', to: '/' },
    ...(hub === page.path ? [] : [{ label: getRoute(hub)!.h1, to: hub }]),
    { label: page.h1 },
  ];
  const faqs = page.faqs.map(([question, answer]) => ({ question, answer }));

  return (
    <>
      <SEO
        path={page.path}
        schema={[
          page.group === 'Guide'
            ? articleSchema(page.h1, page.path, page.description)
            : appSchema(page.h1, page.path, page.description, page.formats.map((f) => `Compress ${f}`)),
          faqSchema(faqs),
        ]}
      />

      <div className="container seo-page">
        <div className="seo-breadcrumbs">
          <Breadcrumbs items={crumbs} />
        </div>

        <section className="seo-tool" aria-labelledby="tool-title">
          <ToolShell title={page.h1} subtitle={page.answer} accept={page.accept} filterType={page.filterType} preset={page.preset} />
        </section>

        <Ad place="content" />

        <div className="seo-content">
          {page.sections.map((section, i) => (
            <section key={section.title}>
              <h2>{section.title}</h2>
              {section.text?.map((text) => <p key={text}>{text}</p>)}
              {section.list && <ul>{section.list.map((item) => <li key={item}>{item}</li>)}</ul>}
              {section.table && (
                <div className="seo-table">
                  <table>
                    <thead>
                      <tr>{section.table.head.map((cell) => <th key={cell} scope="col">{cell}</th>)}</tr>
                    </thead>
                    <tbody>
                      {section.table.rows.map((row) => (
                        <tr key={row[0]}>
                          {row.map((cell, n) => (n ? <td key={n}>{cell}</td> : <th key={n} scope="row">{cell}</th>))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              {i === 0 && page.sections.length > 1 && <Ad place="content-2" />}
              {i === 0 && <div className="seo-steps">
                <h2>How to use it</h2>
                <ol>{page.steps.map((step) => <li key={step}>{step}</li>)}</ol>
              </div>}
            </section>
          ))}

          <section>
            <h2>Supported formats</h2>
            <ul className="seo-formats">{page.formats.map((f) => <li key={f}>{f}</li>)}</ul>
          </section>

          <Ad place="content-3" />

          <section>
            <h2>Frequently asked questions</h2>
            <div className="seo-faqs">
              {faqs.map((faq) => (
                <details key={faq.question}>
                  <summary>{faq.question}</summary>
                  <p>{faq.answer}</p>
                </details>
              ))}
            </div>
          </section>

          <section>
            <h2>Related tools and guides</h2>
            <ul className="seo-links">
              {page.related.map((to) => <li key={to}><Link to={to}>{getRoute(to)!.h1}</Link></li>)}
              <li><Link to="/tools">All tools</Link></li>
            </ul>
          </section>
        </div>

      </div>
    </>
  );
}
