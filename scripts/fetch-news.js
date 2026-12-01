const fs = require('fs');
const path = require('path');

const RSS_FEEDS = [
  { url: 'https://www.antaranews.com/rss/terkini.xml', category: 'Nasional', source: 'Antara News' },
  { url: 'https://www.antaranews.com/rss/ekonomi.xml', category: 'Ekonomi', source: 'Antara News' },
  { url: 'https://www.antaranews.com/rss/tekno.xml', category: 'Teknologi', source: 'Antara News' },
  { url: 'https://www.antaranews.com/rss/olahraga.xml', category: 'Olahraga', source: 'Antara News' },
  { url: 'https://www.antaranews.com/rss/hiburan.xml', category: 'Hiburan', source: 'Antara News' }
];

function decodeHtmlEntities(str) {
  if (!str) return '';
  return str
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .trim();
}

function stripTags(html) {
  return decodeHtmlEntities(html).replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();
}

function extractTag(xml, tag) {
  const regex = new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`, 'i');
  const match = xml.match(regex);
  return match ? match[1] : '';
}

function extractImage(itemXml, descriptionRaw) {
  // Cek enclosure
  const enclosureMatch = itemXml.match(/<enclosure[^>]+url=["']([^"']+)["']/i);
  if (enclosureMatch) return enclosureMatch[1];

  // Cek media:content
  const mediaMatch = itemXml.match(/<media:content[^>]+url=["']([^"']+)["']/i);
  if (mediaMatch) return mediaMatch[1];

  // Cek tag img di dalam description
  const imgMatch = decodeHtmlEntities(descriptionRaw).match(/<img[^>]+src=["']([^"']+)["']/i);
  if (imgMatch) return imgMatch[1];

  return 'https://images.unsplash.com/photo-1504711434969-e33886168f5c?auto=format&fit=crop&w=800&q=80';
}

function parseRss(xml, category, source) {
  const items = [];
  const itemMatches = xml.match(/<item>([\s\S]*?)<\/item>/gi) || [];

  for (const itemXml of itemMatches.slice(0, 8)) {
    const title = stripTags(extractTag(itemXml, 'title'));
    const link = stripTags(extractTag(itemXml, 'link'));
    const pubDate = stripTags(extractTag(itemXml, 'pubDate'));
    const descRaw = extractTag(itemXml, 'description');
    const excerpt = stripTags(descRaw).slice(0, 160) + '...';
    const image = extractImage(itemXml, descRaw);

    if (title && link) {
      items.push({
        id: Buffer.from(link).toString('base64').slice(0, 16),
        title,
        link,
        pubDate: pubDate ? new Date(pubDate).toISOString() : new Date().toISOString(),
        excerpt,
        image,
        category,
        source
      });
    }
  }
  return items;
}

async function main() {
  console.log('Mengambil berita terbaru dari RSS...');
  let allNews = [];

  for (const feed of RSS_FEEDS) {
    try {
      const res = await fetch(feed.url, {
        headers: { 'User-Agent': 'KabarNusantara-Bot/1.0' }
      });
      if (!res.ok) {
        console.warn(`Gagal mengambil ${feed.url}: ${res.status}`);
        continue;
      }
      const xml = await res.text();
      const parsed = parseRss(xml, feed.category, feed.source);
      console.log(`Berhasil mengambil ${parsed.length} berita [${feed.category}]`);
      allNews = allNews.concat(parsed);
    } catch (err) {
      console.error(`Error pada ${feed.url}:`, err.message);
    }
  }

  // Urutkan dari yang terbaru
  allNews.sort((a, b) => new Date(b.pubDate) - new Date(a.pubDate));

  const output = {
    lastUpdated: new Date().toISOString(),
    total: allNews.length,
    articles: allNews
  };

  const dataDir = path.join(__dirname, '..', 'data');
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }

  const outPath = path.join(dataDir, 'news.json');
  fs.writeFileSync(outPath, JSON.stringify(output, null, 2), 'utf-8');
  console.log(`Selesai! ${allNews.length} berita disimpan ke data/news.json`);
}

main();
