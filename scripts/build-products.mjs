import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { runInNewContext } from 'node:vm';

const root = new URL('../', import.meta.url);
const catalog = await readFile(new URL('catalog.js', root), 'utf8');
const { products, categories } = runInNewContext(catalog + '\n;({products, categories})');
const home = await readFile(new URL('index.html', root), 'utf8');
const escape = value => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;');
const directory = new URL('tools/', root);
await mkdir(directory, { recursive: true });

for (const product of products) {
  const { id, name, cat, model, description, type, feature } = product;
  const specs = product.specs || [['Тип', type], ['Особенность', feature]];
  const specificationRows = specs.map(([label, value]) =>
    `<div><dt>${escape(label)}</dt><dd>${escape(value)}</dd></div>`
  ).join('');
  const availability = product.available ? '<span class="availability">Доступно для аренды</span>' : '';
  const bookingNote = product.available
    ? 'Стоимость и доступность на выбранные даты уточнит менеджер.'
    : 'Стоимость, наличие и модель на выбранные даты уточнит менеджер.';
  const main = `<main class="wrap product-page">
  <div class="product-nav">
    <nav class="breadcrumbs" aria-label="Хлебные крошки"><a href="../index.html#catalog" data-catalog-link>Каталог</a><i data-icon="right"></i><span aria-current="page">${escape(name)}</span></nav>
    <div class="share-wrap">
      <button type="button" class="share" id="share" aria-expanded="false" aria-controls="share-options"><i data-icon="share"></i>Поделиться<i data-icon="down"></i></button>
      <div id="share-options" hidden>
        <button type="button" id="share-copy"><i data-icon="copy"></i><span aria-live="polite">Скопировать ссылку</span></button>
        <label id="manual-link" hidden>Скопируйте выделенную ссылку<input readonly type="url"></label>
        <a id="share-wa" target="_blank" rel="noopener"><i data-icon="wa"></i>WhatsApp</a>
        <a id="share-tg" target="_blank" rel="noopener"><i data-icon="telegram"></i>Телеграм</a>
      </div>
    </div>
  </div>
  <article class="product-layout">
    <div class="detail-art">${availability}<img src="../assets/${product.image || id + '.webp'}" alt="${escape(name)}" fetchpriority="high"></div>
    <div class="product-content">
      <header class="detail-heading"><span class="category">${escape(categories[cat])}</span><h1>${escape(name)}</h1><p class="model">${escape(model)}</p>${product.price ? `<p class="rental-price">${escape(product.price)}</p>` : ''}</header>
      ${product.minDays ? `<p class="rental-term">Аренда от ${product.minDays} суток</p>` : ''}<div class="order-actions"><button class="primary" id="order" aria-haspopup="dialog"><i data-icon="calendar"></i>Арендовать</button></div>
      <p class="note">${bookingNote}</p>
    </div>
      <div class="product-details">
        <details open><summary>Короткое описание</summary><p>${escape(description)}</p></details>
        <details><summary>Характеристики</summary><dl>${specificationRows}</dl></details>
        <details><summary>Отзывы</summary><p>Об этом инструменте пока нет отзывов.</p></details>
      </div>
  </article>
</main>`;
  const title = escape(name + ' в аренду — USTAPROKAT');
  const html = home
    .replace(/<title>.*?<\/title>/, `<title>${title}</title>\n<meta property="og:title" content="${title}"><meta property="og:description" content="${escape(description)}">`)
    .replace(/name="description" content="[^"]*"/, `name="description" content="${escape(description)}"`)
    .replace('<body>', `<body data-item="${id}">`)
    .replaceAll('href="assets/', 'href="../assets/')
    .replace('href="style.css"', 'href="../style.css"')
    .replaceAll(/src="(catalog|app)\.js"/g, 'src="../$1.js"')
    .replaceAll('href="index.html"', 'href="../index.html" data-catalog-link')
    .replace('href="#catalog" class="current"', 'href="../index.html#catalog" data-catalog-link')
    .replace(/<main\b[\s\S]*?<\/main>/, main);
  await writeFile(new URL(id + '.html', directory), html);
}

await import('./build-seo.mjs');
