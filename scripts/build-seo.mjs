import { readFile, writeFile } from 'node:fs/promises';
import { runInNewContext } from 'node:vm';

const root = new URL('../', import.meta.url);
const origin = 'https://ustaprokat.mukashov.com';
const { products } = runInNewContext(await readFile(new URL('catalog.js', root), 'utf8') + '\n;({products})');
const escape = text => text.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;');
const organization = {
  '@type': 'Organization', '@id': origin + '/#organization',
  name: 'USTAPROKAT', alternateName: ['Уста Прокат', 'УстаПрокат', 'USTA PROKAT'],
  url: origin + '/', telephone: '+996709139603',
  areaServed: { '@type': 'City', name: 'Бишкек' },
  sameAs: ['https://www.instagram.com/ustaprokat_kg/']
};
const pages = [{ path: 'index.html', product: null }, ...products.map(product => ({ path: 'tools/' + product.id + '.html', product }))];
for (const { path, product } of pages) {
  const url = origin + (product ? '/' + path : '/');
  const title = product ? product.name + ' в аренду в Бишкеке | Уста Прокат' : 'Аренда инструментов в Бишкеке — Уста Прокат | USTAPROKAT';
  const description = product
    ? product.name + ' в аренду в Бишкеке. ' + (product.price ? product.price + '. ' : '') + (product.minDays ? 'От ' + product.minDays + ' суток. ' : '') + product.description
    : 'Уста Прокат — аренда строительных инструментов и оборудования в Бишкеке. Перфораторы, пилы, тепловые пушки и гидравлические тележки. Выбор дат и заявка в WhatsApp.';
  const picture = origin + '/assets/' + (product ? product.image || product.id + '.webp' : 'crown-ct18026.jpg');
  const graph = [organization, { '@type': 'WebSite', '@id': origin + '/#website', url: origin + '/', name: 'Уста Прокат', alternateName: 'USTAPROKAT', inLanguage: 'ru', publisher: { '@id': organization['@id'] } }];
  if (product) {
    graph.push({
      '@type': 'Service', '@id': url + '#rental', name: 'Аренда — ' + product.name,
      serviceType: 'Аренда строительного инструмента и оборудования',
      url, image: picture, description: product.description,
      provider: { '@id': organization['@id'] }, areaServed: organization.areaServed,
      ...(product.price ? { offers: { '@type': 'Offer', url, businessFunction: 'http://purl.org/goodrelations/v1#LeaseOut',
        priceSpecification: { '@type': 'UnitPriceSpecification', price: parseInt(product.price, 10), priceCurrency: 'KGS',
          referenceQuantity: { '@type': 'QuantitativeValue', value: 1, unitCode: 'DAY' } } } } : {})
    }, {
      '@type': 'BreadcrumbList', itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Каталог', item: origin + '/' },
        { '@type': 'ListItem', position: 2, name: product.name, item: url }
      ]
    });
  }
  let html = await readFile(new URL(path, root), 'utf8');
  html = html.replace(/<!-- SEO START -->[\s\S]*?<!-- SEO END -->\n?/g, '')
    .replace(/<meta property="og:[^"]*" content="[^"]*">/g, '')
    .replace(/<title>.*?<\/title>/, '<title>' + escape(title) + '</title>')
    .replace(/name="description" content="[^"]*"/, 'name="description" content="' + escape(description) + '"');
  const metadata = [
    '<!-- SEO START -->',
    '<link rel="canonical" href="' + url + '">',
    '<meta name="robots" content="index,follow,max-image-preview:large">',
    '<meta property="og:type" content="website">',
    '<meta property="og:locale" content="ru_RU">',
    '<meta property="og:site_name" content="Уста Прокат">',
    '<meta property="og:title" content="' + escape(title) + '">',
    '<meta property="og:description" content="' + escape(description) + '">',
    '<meta property="og:url" content="' + url + '">',
    '<meta property="og:image" content="' + picture + '">',
    '<meta name="twitter:card" content="summary_large_image">',
    '<script type="application/ld+json">' + JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replaceAll('<', '\\u003c') + '</script>',
    '<!-- SEO END -->'
  ].join('\n');
  html = html.replace('</head>', metadata + '\n</head>');
  if (!product) {
    const cards = products.map(p => '<a class="card" href="tools/' + p.id + '.html"><span class="card-cover">' +
      (p.available ? '<span class="availability">Доступно для аренды</span>' : '') +
      '<span class="pic"><img loading="lazy" src="assets/' + (p.image || p.id + '.webp') + '" alt="' + escape(p.name) + '"></span></span>' +
      '<span class="card-info"><strong class="tool-name">' + escape(p.name) + '</strong><span class="model">' + escape(p.model) + '</span>' +
      (p.price ? '<span class="rental-price">' + escape(p.price) + '</span>' : '') +
      (p.minDays ? '<span class="rental-term">От ' + p.minDays + ' суток</span>' : '') +
      '<span class="card-bottom">Взять в аренду</span></span></a>').join('\n');
    html = html.replace(/<div id="grid" class="grid">[\s\S]*?<\/div>/, '<div id="grid" class="grid">' + cards + '</div>');
    html = html.replace('Строительный инструмент в аренду.<br>', 'Аренда инструментов в Бишкеке — Уста Прокат.<br>');
  }
  await writeFile(new URL(path, root), html);
}
await writeFile(new URL('robots.txt', root), 'User-agent: *\nAllow: /\n\nSitemap: ' + origin + '/sitemap.xml\n');
await writeFile(new URL('sitemap.xml', root), '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + pages.map(p => '<url><loc>' + origin + (p.product ? '/' + p.path : '/') + '</loc></url>').join('\n') + '\n</urlset>\n');
console.log('SEO generated for ' + pages.length + ' pages.');
