import { NextResponse } from 'next/server'

/**
 * GET /sitemap.xml
 * Динамично генериран sitemap за SEO.
 */
export async function GET() {
  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'https://nexus.kristo-intelligence.com'

  const urls = [
    { loc: `${baseUrl}/`, priority: '1.0', changefreq: 'daily' },
    { loc: `${baseUrl}/products`, priority: '0.9', changefreq: 'daily' },
    { loc: `${baseUrl}/login`, priority: '0.5', changefreq: 'monthly' },
    { loc: `${baseUrl}/register`, priority: '0.5', changefreq: 'monthly' },
    { loc: `${baseUrl}/products?unlock=nexus-discoveries`, priority: '0.8', changefreq: 'weekly' },
    { loc: `${baseUrl}/products?unlock=knowledge-graph`, priority: '0.7', changefreq: 'weekly' },
    { loc: `${baseUrl}/products?unlock=strategic-engine`, priority: '0.7', changefreq: 'weekly' },
    { loc: `${baseUrl}/products?unlock=business-engine`, priority: '0.7', changefreq: 'weekly' },
    { loc: `${baseUrl}/products?unlock=innovation-engine`, priority: '0.7', changefreq: 'weekly' },
    { loc: `${baseUrl}/products?unlock=evolution-tracker`, priority: '0.7', changefreq: 'weekly' },
    { loc: `${baseUrl}/products?unlock=multi-agent`, priority: '0.8', changefreq: 'weekly' },
    { loc: `${baseUrl}/products?unlock=api-access`, priority: '0.7', changefreq: 'weekly' },
    { loc: `${baseUrl}/products?unlock=custom-report`, priority: '0.7', changefreq: 'weekly' },
    { loc: `${baseUrl}/llms.txt`, priority: '0.6', changefreq: 'monthly' },
    { loc: `${baseUrl}/openapi.json`, priority: '0.6', changefreq: 'monthly' },
  ]

  const today = new Date().toISOString().split('T')[0]

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls
  .map(
    (u) => `  <url>
    <loc>${u.loc}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>${u.changefreq}</changefreq>
    <priority>${u.priority}</priority>
  </url>`
  )
  .join('\n')}
</urlset>`

  return new NextResponse(xml, {
    headers: {
      'Content-Type': 'application/xml',
      'Cache-Control': 'public, max-age=3600, s-maxage=3600',
    },
  })
}