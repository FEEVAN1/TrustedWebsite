const fs=require('node:fs');
const assert=require('node:assert/strict');
const origin=(process.env.SITE_ORIGIN||require('./seo-config.json').siteOrigin).replace(/\/$/,'');
const pages=fs.readdirSync('dist').filter(x=>x.endsWith('.html'));
const titles=new Set(),descriptions=new Set();
for(const file of pages){
 const html=fs.readFileSync('dist/'+file,'utf8');
 const title=html.match(/<title>(.*?)<\/title>/)[1];
 const description=html.match(/name="description" content="([^"]+)"/)[1];
 assert(!titles.has(title),'Duplicate title');assert(!descriptions.has(description),'Duplicate description');titles.add(title);descriptions.add(description);
 assert.equal((html.match(/<h1[ >]/g)||[]).length,1,'One page heading');
 const canonical=html.match(/rel="canonical" href="([^"]+)"/)[1];
 assert.equal(canonical,origin+'/'+(file==='index.html'?'':file));
 assert(!html.includes('noindex'));assert(html.includes('name="robots"'));
 const graph=JSON.parse(html.match(/application\/ld\+json">(.*?)<\/script>/)[1])['@graph'];
 assert(graph.some(x=>x['@type']==='WebSite'));assert(graph.some(x=>x['@type']==='Organization'));
 if(file!=='index.html'){assert(graph.some(x=>x['@type']==='BreadcrumbList'));assert(html.includes('aria-label="Breadcrumb"'));}
 for(const match of html.matchAll(/(?:href|src)="\.\/([^"?#]+)/g))assert(fs.existsSync('dist/'+match[1]),'Broken link '+match[1]);
 const ids=[...html.matchAll(/\sid="([^"]+)"/g)].map(x=>x[1]);assert.equal(ids.length,new Set(ids).size,'Duplicate element IDs');
 console.log('PASS '+file);
}
const sitemap=fs.readFileSync('dist/sitemap.xml','utf8');assert.equal((sitemap.match(/<loc>/g)||[]).length,pages.length);assert(fs.readFileSync('dist/robots.txt','utf8').includes(origin+'/sitemap.xml'));
console.log('SEO checks passed: unique metadata, rendered headings, canonicals, structured data, breadcrumbs, links, sitemap and crawl directives.');
