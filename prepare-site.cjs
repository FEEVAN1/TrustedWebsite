// Run `node prepare-site.cjs` after changing page content in dist/app.js.
// Set SITE_ORIGIN to the verified deployment domain when moving hosting.
const fs=require('node:fs');
const vm=require('node:vm');
const config=require('./seo-config.json');
const origin=(process.env.SITE_ORIGIN||config.siteOrigin).replace(/\/$/,'');
const parsedOrigin=new URL(origin);
if(parsedOrigin.protocol!=='https:'||parsedOrigin.pathname!=='/'||parsedOrigin.search||parsedOrigin.hash)throw Error('SITE_ORIGIN must be an HTTPS origin without a path or query.');
const pages=[
 ['index','home','Software Development & Technology | Trusted Solutions Ltd','Trusted Solutions Ltd develops purposeful software and digital experiences. Explore our services, product concepts, and technology consulting.'],
 ['about','about','Our Company | Trusted Solutions Ltd','Meet Trusted Solutions Ltd and discover the principles behind our approach to software development, thoughtful design, and technology partnership.'],
 ['services','services','Software Development & Technology Services | Trusted Solutions Ltd','Explore custom software development, web and mobile experiences, technology consulting, cloud integration, product design, and ongoing support.'],
 ['products','products','Business Software & Product Concepts | Trusted Solutions Ltd','Explore the Anti-Counterfeit Platform, Trusted Workspace, and Trusted Inventory concepts, designed around practical business needs.'],
 ['anti-counterfeit','anti-counterfeit','Anti-Counterfeit Platform & Sample Demo | Trusted Solutions Ltd','Explore our anti-counterfeit platform concept and try a fictional product verification demo. Discuss identification and customer verification needs.'],
 ['contact','contact','Contact & Project Enquiries | Trusted Solutions Ltd','Contact Trusted Solutions Ltd at hello@trusted.com.ng to discuss software development, product ideas, and technology projects.'],
 ['privacy','privacy','Privacy Notice | Trusted Solutions Ltd','Understand how this website handles enquiry details, email drafts, downloadable briefs, fonts, and technical hosting information.']
];
const ctx={window:{},document:{addEventListener(){}}};vm.createContext(ctx);
vm.runInContext(fs.readFileSync('dist/anti-counterfeit.js','utf8'),ctx);
vm.runInContext(fs.readFileSync('dist/app.js','utf8').split('let page=')[0]+';globalThis.renderPages=pages;',ctx);
const escape=s=>s.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;');
for(const [file,key,title,description] of pages){
 const url=origin+'/'+(file==='index'?'':file+'.html');
 let html=fs.readFileSync('dist/'+file+'.html','utf8');
 const head=`<meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escape(title)}</title><meta name="description" content="${escape(description)}"><meta name="theme-color" content="#152421"><link rel="canonical" href="${url}"><link rel="icon" type="image/svg+xml" href="./favicon.svg"><meta property="og:type" content="website"><meta property="og:site_name" content="Trusted Solutions Ltd"><meta property="og:title" content="${escape(title)}"><meta property="og:description" content="${escape(description)}"><meta property="og:url" content="${url}"><meta property="og:image" content="${origin}/social-preview.png"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="Trusted Solutions Ltd. Thoughtful technology. Meaningful possibilities."><meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${escape(title)}"><meta name="twitter:description" content="${escape(description)}"><meta name="twitter:image" content="${origin}/social-preview.png"><link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Manrope:wght@500;600;700;800&display=swap" rel="stylesheet"><link rel="stylesheet" href="./style.css?v=8"><link rel="stylesheet" href="./enhancements.css?v=8"><script defer src="./anti-counterfeit.js?v=8"></script><script defer src="./app.js?v=8"></script>`;
 html=html.replace(/<head>[\s\S]*?<\/head>/,'<head>'+head+'</head>');
 const labels={home:'Home',about:'Company',services:'Services',products:'Products','anti-counterfeit':'Anti-Counterfeit Platform',contact:'Contact',privacy:'Privacy notice'};
 const trail=key==='home'?[]:[['Home','./index.html'],...(key==='anti-counterfeit'?[['Products','./products.html']]:[]),[labels[key],null]];
 const breadcrumbs=trail.length?`<nav class="wrap breadcrumbs" aria-label="Breadcrumb"><ol>${trail.map(([label,href])=>`<li>${href?`<a href="${href}">${label}</a>`:`<span aria-current="page">${label}</span>`}</li>`).join('')}</ol></nav>`:'';
 let content=ctx.renderPages[key]();
 if(key==='home') content=content.replace('Smart technology.<br><em>Real possibilities.</em>','Software development.<br><em>Real possibilities.</em>');
 if(key==='services') content=content.replace('The right technology.<br><em>Built around you.</em>','Software & technology services.<br><em>Built around you.</em>');
 html=html.replace(/<main id="main"[^>]*>[\s\S]*?<\/main>/,`<main id="main" tabindex="-1">${breadcrumbs}${content}</main>`);
 html=html.replace(/<nav[^>]*>/,'<nav id="primary-navigation" aria-label="Main navigation">');
 html=html.replace(/<button class="menu"[^>]*>/,'<button class="menu" aria-controls="primary-navigation" aria-label="Open navigation" aria-expanded="false">');
 html=html.replaceAll(/ aria-current="page"/g,'');
 const navKey=key==='anti-counterfeit'?'products':key;
 html=html.replace(`data-page="${navKey}"`,`data-page="${navKey}" aria-current="page"`);
 html=html.replace(/<span id="year">[^<]*<\/span>/,'<span id="year">2026</span>');
 html=html.replace('</main>','<noscript><p class="wrap notice">Email <a href="mailto:hello@trusted.com.ng">hello@trusted.com.ng</a> for enquiries. Enable JavaScript to use the sample verification demo and send an enquiry from the form.</p></noscript></main>');
 const orgId=origin+'/#organization',siteId=origin+'/#website';
 const graph=[{'@type':'Organization','@id':orgId,name:config.companyName,url:origin+'/',email:config.email,logo:{'@type':'ImageObject',url:origin+'/favicon.svg'},contactPoint:{'@type':'ContactPoint',contactType:'customer enquiries',email:config.email}},
 {'@type':'WebSite','@id':siteId,url:origin+'/',name:config.companyName,publisher:{'@id':orgId},inLanguage:'en'},
 {'@type':key==='about'?'AboutPage':key==='contact'?'ContactPage':key==='products'?'CollectionPage':'WebPage','@id':url+'#webpage',url,name:title,description,isPartOf:{'@id':siteId},about:{'@id':orgId},inLanguage:'en',...(trail.length?{breadcrumb:{'@id':url+'#breadcrumb'}}:{})}];
 if(trail.length)graph.push({'@type':'BreadcrumbList','@id':url+'#breadcrumb',itemListElement:trail.map(([label,href],i)=>({'@type':'ListItem',position:i+1,name:label,item:href?origin+'/'+(href==='./index.html'?'':href.slice(2)):url}))});
 if(key==='services')graph.push({'@type':'OfferCatalog',name:'Software and technology services',itemListElement:['Custom software development','Web & mobile experiences','Technology consulting','Cloud & integration','Product design','Support & evolution'].map(name=>({'@type':'Service',name,provider:{'@id':orgId},url}))});
 const schema={'@context':'https://schema.org','@graph':graph};
 const verification=(config.googleSiteVerification?`<meta name="google-site-verification" content="${escape(config.googleSiteVerification)}">`:'')+(config.bingSiteVerification?`<meta name="msvalidate.01" content="${escape(config.bingSiteVerification)}">`:'');
 html=html.replace('</head>',verification+'<meta name="robots" content="index,follow,max-image-preview:large"></head>');
 html=html.replace('</head>',`<script type="application/ld+json">${JSON.stringify(schema)}</script></head>`);
 fs.writeFileSync('dist/'+file+'.html',ctx.navigationIcons(html));
}
fs.writeFileSync('dist/sitemap.xml','<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+pages.map(([file])=>`<url><loc>${origin}/${file==='index'?'':file+'.html'}</loc></url>`).join('')+'</urlset>\n');
fs.writeFileSync('dist/robots.txt','User-agent: *\nAllow: /\n\nSitemap: '+origin+'/sitemap.xml\n');
console.log('Prepared 7 static pages, metadata, structured data, sitemap, and robots.txt.');
