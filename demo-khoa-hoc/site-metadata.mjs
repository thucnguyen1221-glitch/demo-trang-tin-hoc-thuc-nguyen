import { adviceAiEnabled } from './advice-ai.mjs';

function escapeHtml(value) {
  return value.replaceAll('&', '&amp;').replaceAll('"', '&quot;')
    .replaceAll('<', '&lt;').replaceAll('>', '&gt;');
}

function facebookProfile(value) {
  try {
    const url = new URL(value);
    if (url.protocol === 'https:' && ['facebook.com', 'www.facebook.com', 'm.facebook.com'].includes(url.hostname) &&
        !url.username && !url.password && !url.port && url.pathname !== '/') return url.href;
  } catch {
    return null;
  }
  return null;
}

const facebook = facebookProfile(process.env.DEMO_FACEBOOK_URL ??
  'https://www.facebook.com/profile.php?id=61566507800226&sk=directory_links');
const personalFacebook = facebookProfile(process.env.DEMO_FACEBOOK_PERSONAL_URL ??
  'https://www.facebook.com/nguyen.thuc.977247/');
const facebookLinks = [
  { url: facebook, label: 'Facebook của kênh', detail: 'Tin học Thức Nguyễn EDU' },
  { url: personalFacebook, label: 'Facebook cá nhân', detail: 'Thầy Thức Nguyễn' },
].filter(link => link.url);
const contactHours = process.env.DEMO_CONTACT_HOURS?.trim();
const contactEmail = process.env.DEMO_CONTACT_EMAIL?.trim();
const email = contactEmail && /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i.test(contactEmail) ? contactEmail : '';
const openingHours = process.env.DEMO_OPENING_HOURS?.trim();
const searchVerification = process.env.DEMO_SEARCH_CONSOLE_VERIFICATION;
const measurement = process.env.DEMO_GA4_ID;

export function renderSitePage(html, origin) {
  const canonical = /(<link rel="canonical" href=")(\/[^"]*)(")/.exec(html);
  const title = /<title>([^<]*)<\/title>/.exec(html)?.[1];
  const description = /<meta name="description" content="([^"]*)"/.exec(html)?.[1];
  html = html.replace('<!-- site-facebook -->', facebookLinks.map(({ url, label }) =>
    '<a href="' + escapeHtml(url) + '" target="_blank" rel="noopener">' + label + '</a>').join('\n'));
  html = html.replace('<!-- site-facebook-cards -->', facebookLinks.map(({ url, label, detail }) =>
    '<a href="' + escapeHtml(url) + '" target="_blank" rel="noopener"><strong>' + label +
    '</strong><span>' + detail + ' <span aria-hidden="true">↗</span></span></a>').join('\n'));
  html = html.replace('<!-- site-contact-details -->',
    (contactHours ? '<p>Giờ tiếp khách: ' + escapeHtml(contactHours) + '</p>' : '<p>Hẹn trước qua điện thoại hoặc Zalo để xem lớp và hỏi chỗ gửi xe.</p>') +
    (email ? '<p><a href="mailto:' + escapeHtml(email) + '">' + escapeHtml(email) + '</a></p>' : ''));
  if (!canonical || !title || !description) return html;

  const url = new URL(canonical[2], origin).href;
  html = html.replace(canonical[0], canonical[1] + escapeHtml(url) + canonical[3]);
  // KeyLab already declares share tags in its standalone HTML. The server supplies one set.
  html = html.replace(/^[ \t]*<meta property="og:[^"]+" content="[^"]*"\s*\/?>\r?\n/gm, '');
  const properties = [
    ['og:type', 'website'], ['og:site_name', 'Tin học Thức Nguyễn EDU'],
    ['og:locale', 'vi_VN'], ['og:title', title], ['og:description', description],
    ['og:url', escapeHtml(url)], ['og:image', escapeHtml(new URL('/img/chia-se-trang-web.jpg', origin).href)],
    ['og:image:width', '1200'], ['og:image:height', '630'],
    ['og:image:alt', 'Tin học Thức Nguyễn EDU tại Thủ Dầu Một'],
  ];
  let tags = properties.map(([name, value]) => '<meta property="' + name + '" content="' + value + '">');
  if (html.includes('class="demo-zalo"')) {
    tags.push('<link rel="stylesheet" href="/advice-chat.css">');
    tags.push('<script type="module" id="site-advice-script" src="/advice-chat.js" data-ai="' + adviceAiEnabled + '"></script>');
  }
  if (origin.startsWith('https:') && /^[A-Za-z0-9_-]+$/.test(searchVerification || '')) {
    tags.push('<meta name="google-site-verification" content="' + searchVerification + '">');
  }
  if (origin.startsWith('https:') && /^G-[A-Z0-9]{4,20}$/.test(measurement || '')) {
    tags.push('<script src="/site-analytics.js" data-measurement-id="' + measurement + '" defer></script>');
  }

  html = html.replace(/(<script type="application\/ld\+json">)([\s\S]*?)(<\/script>)/, (match, opening, source, closing) => {
    if (!source.includes('"LocalBusiness"')) return match;
    const business = JSON.parse(source);
    business.url = origin + '/';
    business.image = origin + '/img/chia-se-trang-web.jpg';
    business.geo = { '@type': 'GeoCoordinates', latitude: 10.9815319, longitude: 106.6772601 };
    if (facebook) business.sameAs = [facebook];
    if (email) business.email = email;
    if (openingHours) business.openingHours = openingHours;
    return opening + '\n' + JSON.stringify(business, null, 2).replaceAll('<', '\\u003c') + '\n' + closing;
  });
  return html.replace('</head>', tags.join('\n') + '\n</head>');
}
