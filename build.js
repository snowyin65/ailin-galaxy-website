#!/usr/bin/env node
/**
 * Ailin Galaxy 网站构建脚本
 * 读取 content/products/*.json，自动生成：
 *   1. 每个产品的独立详情页 products/<slug>.html
 *   2. 首页 Featured 产品卡片
 *   3. sitemap.xml（含所有详情页）
 * 在 Netlify 上每次后台发布后自动运行，无需手动干预。
 */
const fs = require('fs');
const path = require('path');

const ROOT = __dirname;
const PRODUCTS_DIR = path.join(ROOT, 'content', 'products');
const OUT_DIR = path.join(ROOT, 'products');

// ---------- 工具函数 ----------
const esc = (s) => String(s == null ? '' : s)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

function loadProducts() {
  if (!fs.existsSync(PRODUCTS_DIR)) return [];
  return fs.readdirSync(PRODUCTS_DIR)
    .filter((f) => f.endsWith('.json'))
    .map((f) => {
      try {
        return JSON.parse(fs.readFileSync(path.join(PRODUCTS_DIR, f), 'utf8'));
      } catch (e) {
        console.error(`跳过无效文件 ${f}: ${e.message}`);
        return null;
      }
    })
    .filter(Boolean);
}

// ---------- 详情页模板 ----------
function detailPage(p, all) {
  const tagHtml = p.tag ? `<span class="p-tag">${esc(p.tag)}</span>` : '';
  const specsHtml = (p.specs || []).map((s) => `<li>${esc(s)}</li>`).join('');

  // 相关产品（同分类，最多 3 个，排除自己）
  const related = all
    .filter((x) => x.slug !== p.slug && x.category === p.category)
    .slice(0, 3);
  const relatedFinal = related.length
    ? related
    : all.filter((x) => x.slug !== p.slug).slice(0, 3);
  const relatedHtml = relatedFinal.map((r) => `
    <a class="rel-card" href="${esc(r.slug)}.html">
      <img src="${esc(r.image)}" alt="${esc(r.name)}">
      <div class="rel-body"><h4>${esc(r.name)}</h4><span>View details →</span></div>
    </a>`).join('');

  const jsonLd = JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: p.name,
    description: p.description || p.name,
    image: 'https://www.ailin-gobal.com' + (p.image || ''),
    category: p.category,
    material: p.material,
    brand: { '@type': 'Brand', name: 'Ailin Galaxy' },
    manufacturer: {
      '@type': 'Organization',
      name: 'Chengdu Ailin Galaxy Commerce Co., Ltd.',
      url: 'https://www.ailin-gobal.com/'
    }
  }).replace(/</g, '\\u003c');

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${esc(p.name)} | Ailin Galaxy Custom Drinkware Manufacturer</title>
<meta name="description" content="${esc(p.description || p.name)} — OEM/ODM available. Inquire for price and MOQ.">
<link rel="canonical" href="https://www.ailin-gobal.com/products/${esc(p.slug)}.html">
<script type="application/ld+json">${jsonLd}</script>
<style>
  :root{--navy:#3c4a5e;--navy-dark:#2e3a4a;--red:#e63946;--red-dark:#c92936;--ink:#1d2733;--muted:#5c6875;--line:#e6e9ed;--light:#f5f7f9;--white:#fff;--green:#25d366;}
  *{margin:0;padding:0;box-sizing:border-box;}
  body{font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Arial,sans-serif;color:var(--ink);line-height:1.65;}
  a{text-decoration:none;color:inherit;} img{display:block;}
  .topbar{background:var(--navy-dark);color:#dfe5ec;font-size:12px;padding:8px 5%;}
  .nav{display:flex;align-items:center;justify-content:space-between;padding:16px 5%;background:#fff;border-bottom:1px solid var(--line);position:sticky;top:0;z-index:30;}
  .logo{font-size:23px;font-weight:800;letter-spacing:1px;color:var(--navy);}
  .logo b{color:var(--red);} .logo small{display:block;font-size:9px;letter-spacing:3px;color:var(--muted);font-weight:600;}
  .nav-links{display:flex;gap:22px;font-size:13px;font-weight:600;align-items:center;}
  .nav-links a:hover{color:var(--red);}
  .inquire-btn{background:var(--red);color:#fff;padding:11px 22px;border-radius:26px;font-size:13px;font-weight:700;}
  .crumb{font-size:12px;color:var(--muted);padding:16px 5%;background:var(--light);}
  .crumb a:hover{color:var(--red);}
  .prod-wrap{display:grid;grid-template-columns:1fr 1fr;gap:48px;padding:52px 5%;max-width:1200px;margin:0 auto;}
  .prod-img{background:var(--light);border-radius:16px;padding:26px;display:flex;align-items:center;justify-content:center;position:relative;}
  .prod-img img{width:100%;max-height:520px;object-fit:contain;}
  .p-tag{position:absolute;top:18px;left:18px;background:var(--red);color:#fff;font-size:12px;font-weight:800;padding:5px 14px;border-radius:20px;}
  .p-info h1{font-size:clamp(26px,3vw,38px);color:var(--navy);line-height:1.2;margin-bottom:14px;}
  .p-meta{display:flex;flex-wrap:wrap;gap:10px;margin-bottom:20px;}
  .p-meta span{background:var(--light);border:1px solid var(--line);border-radius:20px;padding:6px 14px;font-size:13px;font-weight:600;color:var(--navy);}
  .p-info .desc{font-size:15px;color:#3c4653;margin-bottom:22px;}
  .spec-box{background:var(--light);border-radius:12px;padding:20px 24px;margin-bottom:24px;}
  .spec-box h3{font-size:15px;color:var(--navy);margin-bottom:12px;}
  .spec-box ul{list-style:none;}
  .spec-box li{font-size:14px;color:#3c4653;padding:6px 0 6px 22px;position:relative;border-bottom:1px solid var(--line);}
  .spec-box li:last-child{border:none;}
  .spec-box li:before{content:"✓";position:absolute;left:0;color:var(--red);font-weight:800;}
  .spec-row{display:flex;gap:12px;font-size:13px;color:var(--muted);margin-bottom:6px;}
  .spec-row b{color:var(--ink);min-width:90px;}
  .p-cta{display:flex;gap:12px;flex-wrap:wrap;margin-top:8px;}
  .btn{display:inline-block;padding:14px 30px;border-radius:28px;font-weight:700;font-size:14px;}
  .btn-red{background:var(--red);color:#fff;} .btn-red:hover{background:var(--red-dark);}
  .btn-green{background:var(--green);color:#fff;}
  .section{padding:56px 5%;max-width:1200px;margin:0 auto;}
  .section h2{font-size:26px;color:var(--navy);margin-bottom:24px;text-align:center;}
  .rel-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:20px;}
  .rel-card{border:1px solid var(--line);border-radius:12px;overflow:hidden;background:#fff;transition:.25s;}
  .rel-card:hover{box-shadow:0 12px 28px rgba(0,0,0,.1);transform:translateY(-3px);}
  .rel-card img{width:100%;height:200px;object-fit:contain;background:var(--light);padding:14px;}
  .rel-body{padding:14px;} .rel-body h4{font-size:14px;color:var(--navy);} .rel-body span{font-size:12px;color:var(--red);font-weight:700;}
  .inq-band{background:var(--navy);color:#fff;padding:52px 5%;text-align:center;}
  .inq-band h2{font-size:28px;margin-bottom:10px;} .inq-band p{color:#cfd7e0;margin-bottom:24px;}
  .inq-band .btn{background:var(--red);}
  footer{background:var(--navy-dark);color:#cfd7e0;padding:34px 5%;font-size:13px;text-align:center;}
  footer strong{color:#fff;}
  .float-wa{position:fixed;right:20px;bottom:20px;width:56px;height:56px;background:var(--green);border-radius:50%;display:flex;align-items:center;justify-content:center;box-shadow:0 6px 18px rgba(0,0,0,.25);z-index:40;}
  .float-wa svg{width:30px;height:30px;fill:#fff;}
  @media(max-width:820px){.prod-wrap{grid-template-columns:1fr;gap:28px;}.rel-grid{grid-template-columns:1fr;}.nav-links{display:none;}}
</style>
</head>
<body>
<div class="topbar">🌍 Worldwide Shipping Available &nbsp;|&nbsp; ✉️ snow@ailin-gobal.com &nbsp;|&nbsp; 📞 +86 15881013881</div>
<div class="nav">
  <a href="../index.html" class="logo">AILIN <b>GALAXY</b><small>DRINKWARE MANUFACTURER</small></a>
  <div class="nav-links">
    <a href="../index.html#collections">Products</a>
    <a href="../index.html#videos">Videos</a>
    <a href="../index.html#about">About</a>
    <a href="../index.html#certification">Quality</a>
    <a href="../index.html#inquiry" class="inquire-btn">INQUIRY NOW</a>
  </div>
</div>
<div class="crumb"><a href="../index.html">Home</a> / <a href="../index.html#collections">${esc(p.category)}</a> / ${esc(p.name)}</div>

<main class="prod-wrap">
  <div class="prod-img">${tagHtml}<img src="${esc(p.image)}" alt="${esc(p.name)}"></div>
  <div class="p-info">
    <h1>${esc(p.name)}</h1>
    <div class="p-meta"><span>${esc(p.material)}</span><span>${esc(p.capacity)}</span></div>
    <p class="desc">${esc(p.description)}</p>
    <div class="spec-box">
      <h3>Key Features</h3>
      <ul>${specsHtml}</ul>
    </div>
    <div class="spec-row"><b>Applications</b><span>${esc(p.applications)}</span></div>
    <div class="spec-row"><b>MOQ</b><span>${esc(p.moq)}</span></div>
    <div class="spec-row"><b>Service</b><span>OEM / ODM — custom logo, colors and packaging</span></div>
    <div class="p-cta">
      <a href="#inquire" class="btn btn-red">✉ INQUIRE ABOUT THIS PRODUCT</a>
      <a href="https://wa.me/8615881013881?text=${encodeURIComponent('Hello, I am interested in ' + p.name)}" target="_blank" class="btn btn-green">💬 WhatsApp</a>
    </div>
  </div>
</main>

<section class="section">
  <h2>Related Products</h2>
  <div class="rel-grid">${relatedHtml}</div>
</section>

<section class="inq-band" id="inquire">
  <h2>Interested in ${esc(p.name)}?</h2>
  <p>Tell us your requirements — we reply within 24 hours with pricing, MOQ and shipping options.</p>
  <form action="https://formsubmit.co/snow@ailin-gobal.com" method="POST" style="max-width:620px;margin:0 auto;text-align:left;background:#fff;padding:26px;border-radius:14px;color:var(--ink);">
    <input type="hidden" name="_subject" value="Product Inquiry: ${esc(p.name)}">
    <input type="hidden" name="_captcha" value="false">
    <input type="hidden" name="_template" value="table">
    <input type="hidden" name="_next" value="https://www.ailin-gobal.com/thanks.html">
    <input type="hidden" name="Product" value="${esc(p.name)}">
    <div style="display:flex;gap:12px;flex-wrap:wrap;margin-bottom:12px;">
      <input type="text" name="Name" placeholder="Your Name *" required style="flex:1;min-width:180px;padding:11px;border:1px solid var(--line);border-radius:8px;">
      <input type="email" name="Email" placeholder="Email *" required style="flex:1;min-width:180px;border:1px solid var(--line);border-radius:8px;padding:11px;">
    </div>
    <div style="display:flex;gap:12px;flex-wrap:wrap;margin-bottom:12px;">
      <input type="text" name="Country" placeholder="Country" style="flex:1;min-width:180px;padding:11px;border:1px solid var(--line);border-radius:8px;">
      <input type="text" name="Quantity" placeholder="Quantity (e.g. 500 pcs)" style="flex:1;min-width:180px;padding:11px;border:1px solid var(--line);border-radius:8px;">
    </div>
    <textarea name="Message" placeholder="Message (logo, colors, packaging...)" rows="3" style="width:100%;padding:11px;border:1px solid var(--line);border-radius:8px;margin-bottom:14px;"></textarea>
    <button type="submit" class="btn btn-red" style="border:none;cursor:pointer;">Send Inquiry →</button>
  </form>
</section>

<footer>
  <p><strong>Chengdu Ailin Galaxy Commerce Co., Ltd.</strong></p>
  <p>Add: Floor 6, 109 Hongdoushu Street, Chengdu, Sichuan, China &nbsp;|&nbsp; Tel / WhatsApp: +86 15881013881 &nbsp;|&nbsp; snow@ailin-gobal.com</p>
  <p style="margin-top:8px;"><a href="../index.html" style="color:#fff;text-decoration:underline;">← Back to Home</a></p>
</footer>
<a href="https://wa.me/8615881013881" target="_blank" class="float-wa" aria-label="WhatsApp">
  <svg viewBox="0 0 24 24"><path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2 22l5.25-1.38a9.9 9.9 0 004.79 1.22h.01c5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.9 9.9 0 0012.04 2z"/></svg>
</a>
</body>
</html>`;
}

// ---------- 生成详情页 ----------
function buildDetails(all) {
  if (!fs.existsSync(OUT_DIR)) fs.mkdirSync(OUT_DIR, { recursive: true });
  all.forEach((p) => {
    fs.writeFileSync(path.join(OUT_DIR, p.slug + '.html'), detailPage(p, all), 'utf8');
  });
  console.log(`生成详情页 ${all.length} 个`);
}

// ---------- 生成首页 Featured 卡片 ----------
function buildHome(all) {
  const tplPath = path.join(ROOT, 'index.template.html');
  let tpl = fs.readFileSync(tplPath, 'utf8');
  const cards = all.map((p) => {
    const tagHtml = p.tag ? `<span class="fp-tag">${esc(p.tag)}</span>` : '';
    return `    <a class="fp" href="products/${esc(p.slug)}.html"><div class="fp-img">${tagHtml}<img src="${esc(p.image)}" alt="${esc(p.name)}"></div><div class="fp-body"><h4>${esc(p.name)}</h4><div class="fp-spec">${esc([p.capacity, p.material].filter(Boolean).join(' · '))}</div><span class="fp-btn">View details →</span></div></a>`;
  }).join('\n');
  const out = tpl.replace('<!--FEATURED_PRODUCTS-->', cards);
  fs.writeFileSync(path.join(ROOT, 'index.html'), out, 'utf8');
  console.log('生成首页 index.html');
}

// ---------- 生成 sitemap ----------
function buildSitemap(all) {
  const base = 'https://www.ailin-gobal.com/';
  const today = new Date().toISOString().slice(0, 10);
  let urls = `  <url>\n    <loc>${base}</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>1.0</priority>\n  </url>\n`;
  const guides = [
    ['oem-odm-drinkware.html', '0.9'],
    ['18-8-vs-304-stainless-steel.html', '0.9'],
    ['corporate-gift-drinkware.html', '0.8'],
    ['faq.html', '0.8']
  ];
  guides.forEach(([file, priority]) => {
    urls += `  <url>\n    <loc>${base}${file}</loc>\n    <changefreq>monthly</changefreq>\n    <priority>${priority}</priority>\n  </url>\n`;
  });
  all.forEach((p) => {
    urls += `  <url>\n    <loc>${base}products/${esc(p.slug)}.html</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>monthly</changefreq>\n    <priority>0.8</priority>\n  </url>\n`;
  });
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}</urlset>\n`;
  fs.writeFileSync(path.join(ROOT, 'sitemap.xml'), xml, 'utf8');
  console.log(`生成 sitemap.xml（${all.length + 1 + guides.length} 个 URL）`);
}

// ---------- 主流程 ----------
const products = loadProducts();
console.log(`读取产品数据 ${products.length} 个`);
buildDetails(products);
buildHome(products);
buildSitemap(products);
console.log('✅ 构建完成');
