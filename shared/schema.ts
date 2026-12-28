/**
 * One description of every editable thing on the site.
 * The server validates with it and the admin panel builds its forms from it,
 * so a field added here appears in both places.
 */
export type Option = { value: string; ne: string; en: string };
export type Field = {
  name: string;
  label: string;
  type: 'text' | 'bi' | 'biText' | 'biList' | 'select' | 'url' | 'date' | 'number' | 'bool' | 'image' | 'images' | 'rows' | 'tags';
  required?: boolean;
  options?: Option[];
  fields?: Field[];
  max?: number;
  help?: string;
};
export type CollectionDef = {
  key: string;
  label: string;
  singular: string;
  titleField: string;
  filterField?: string;
  page?: string;
  fields: Field[];
};

const o = (value: string, ne: string, en: string): Option => ({ value, ne, en });

export const AGENDA_CATEGORIES = [
  o('economy', 'अर्थतन्त्र', 'Economy'),
  o('governance', 'सुशासन', 'Governance'),
  o('health-education', 'स्वास्थ्य तथा शिक्षा', 'Health & Education'),
  o('land', 'भूमि सुधार', 'Land Reform'),
];
export const AGENDA_STAGES = [
  o('concern', 'उठाइएको सरोकार', 'Reported concern'),
  o('proposed', 'प्रस्तावित प्राथमिकता', 'Proposed priority'),
  o('active', 'संसदीय जिम्मेवारी जारी', 'Active responsibility'),
  o('raised', 'संसदमा उठाइएको', 'Raised in Parliament'),
  o('completed', 'सम्पन्न', 'Completed'),
];
export const RECORD_TYPES = [
  o('responsibility', 'समिति जिम्मेवारी', 'Committee responsibility'),
  o('speech', 'सदन वक्तव्य', 'House speech'),
  o('bill', 'विधेयक', 'Bill'),
];
export const RECORD_STATUSES = [
  o('current', 'बहालवाला', 'Current'),
  o('delivered', 'दिइएको', 'Delivered'),
  o('registered', 'दर्ता भएको', 'Registered'),
  o('in-progress', 'प्रगतिमा', 'In progress'),
  o('passed', 'पारित', 'Passed'),
];
export const MEDIA_TYPES = [
  o('parliament', 'संसद्', 'Parliament'),
  o('opinion', 'विचार', 'Opinion'),
  o('news', 'समाचार', 'News'),
];
export const HOME_TABS = [
  o('none', 'गृहपृष्ठमा नदेखाउने', 'Not on the home page'),
  o('writing', 'लेखन र तस्बिर', 'Writing & photos'),
  o('parliament', 'संसद', 'Parliament'),
  o('news', 'समाचार', 'News'),
];
export const TIMELINE_CATEGORIES = [
  o('personal', 'व्यक्तिगत', 'Personal'),
  o('political', 'राजनीतिक', 'Political'),
  o('parliamentary', 'संसदीय', 'Parliamentary'),
];
export const IMAGE_KINDS = [o('photo', 'तस्बिर', 'Photograph'), o('illustration', 'चित्रण', 'Illustration')];
export const PAGE_OPTIONS = [
  o('home', 'गृहपृष्ठ', 'Home'),
  o('agendas', 'एजेन्डा', 'Agendas'),
  o('bills', 'संसदीय अभिलेख', 'Parliamentary records'),
  o('stories', 'कथाहरू', 'Stories'),
  o('media', 'मिडिया', 'Media'),
  o('timeline', 'समयरेखा', 'Timeline'),
  o('constituency', 'निर्वाचन क्षेत्र', 'Constituency'),
];
const MAP_IDS = [o('thimi', 'मध्यपुर थिमि', 'Madhyapur Thimi'), o('suryabinayak', 'सूर्यविनायक', 'Suryabinayak')];

const source: Field[] = [
  { name: 'sourceUrl', label: 'Source URL', type: 'url', required: true, help: 'The public page that supports this content.' },
  { name: 'verifiedOn', label: 'Verified on', type: 'date', required: true, help: 'The day you last compared this with the source.' },
];

export const COLLECTIONS: CollectionDef[] = [
  {
    key: 'agendas', label: 'Agendas', singular: 'agenda', titleField: 'title', filterField: 'category', page: 'agendas',
    fields: [
      { name: 'title', label: 'Title', type: 'bi', required: true, max: 200 },
      { name: 'category', label: 'Category', type: 'select', options: AGENDA_CATEGORIES, required: true },
      { name: 'stage', label: 'Stage', type: 'select', options: AGENDA_STAGES, required: true, help: 'Use "Completed" only when the source shows finished work.' },
      { name: 'dateLabel', label: 'Date shown', type: 'bi', max: 80 },
      { name: 'summary', label: 'Summary', type: 'biText', required: true, max: 600 },
      { name: 'details', label: 'Details (one per line)', type: 'biList' },
      { name: 'image', label: 'Illustration', type: 'image', required: true },
      { name: 'featured', label: 'Show in "Priorities and initiatives" on the home page', type: 'bool' },
      ...source,
    ],
  },
  {
    key: 'records', label: 'Parliamentary records', singular: 'record', titleField: 'title', filterField: 'type', page: 'bills',
    fields: [
      { name: 'title', label: 'Title', type: 'bi', required: true, max: 300 },
      { name: 'type', label: 'Type', type: 'select', options: RECORD_TYPES, required: true, help: 'Use "Bill" only for a bill. A committee role or a speech on a bill is not a bill.' },
      { name: 'status', label: 'Status', type: 'select', options: RECORD_STATUSES, required: true },
      { name: 'dateLabel', label: 'Date shown', type: 'bi', max: 80 },
      { name: 'summary', label: 'Summary', type: 'biText', required: true, max: 800 },
      { name: 'points', label: 'Points (one per line)', type: 'biList' },
      ...source,
    ],
  },
  {
    key: 'stories', label: 'Stories', singular: 'story', titleField: 'title', page: 'stories',
    fields: [
      { name: 'title', label: 'Headline', type: 'bi', required: true, max: 200 },
      { name: 'dateLabel', label: 'Date shown', type: 'bi', max: 80 },
      { name: 'location', label: 'Location', type: 'bi', max: 80 },
      { name: 'summary', label: 'Summary', type: 'biText', required: true, max: 800 },
      { name: 'body', label: 'Body', type: 'biText', max: 20000, help: 'Plain text. Leave an empty line between paragraphs.' },
      { name: 'images', label: 'Images', type: 'images', required: true },
      ...source,
    ],
  },
  {
    key: 'media', label: 'News, articles & media', singular: 'media item', titleField: 'title', filterField: 'type', page: 'media',
    fields: [
      { name: 'title', label: 'Headline', type: 'bi', required: true, max: 200 },
      { name: 'source', label: 'Publisher', type: 'bi', required: true, max: 100 },
      { name: 'dateLabel', label: 'Date shown', type: 'bi', max: 80 },
      { name: 'type', label: 'Type', type: 'select', options: MEDIA_TYPES, required: true },
      { name: 'homeTab', label: 'Home page tab', type: 'select', options: HOME_TABS, required: true },
      { name: 'interview', label: 'Show under "Interviews and speeches" on the home page', type: 'bool' },
      { name: 'summary', label: 'Summary', type: 'biText', required: true, max: 800 },
      { name: 'body', label: 'Body', type: 'biText', max: 20000 },
      { name: 'image', label: 'Thumbnail', type: 'image', required: true },
      { name: 'imageCredit', label: 'Image credit', type: 'bi', required: true, max: 200 },
      { name: 'videoUrl', label: 'Video link', type: 'url', help: 'Optional. The site links to the video; it does not embed it.' },
      ...source,
    ],
  },
  {
    key: 'timeline', label: 'Timeline', singular: 'milestone', titleField: 'title', filterField: 'category', page: 'timeline',
    fields: [
      { name: 'title', label: 'Title', type: 'bi', required: true, max: 200 },
      { name: 'category', label: 'Category', type: 'select', options: TIMELINE_CATEGORIES, required: true },
      { name: 'year', label: 'Large year or label', type: 'bi', required: true, max: 30 },
      { name: 'dateLabel', label: 'Date shown', type: 'bi', required: true, max: 80 },
      { name: 'description', label: 'Description', type: 'biText', required: true, max: 2000 },
      { name: 'images', label: 'Photo collage', type: 'images', required: true },
      ...source,
    ],
  },
  {
    key: 'municipalities', label: 'Municipalities & maps', singular: 'municipality', titleField: 'name', page: 'constituency',
    fields: [
      { name: 'name', label: 'Name', type: 'bi', required: true, max: 80 },
      { name: 'mapId', label: 'Ward map', type: 'select', options: MAP_IDS, required: true },
      { name: 'wards', label: 'Number of wards', type: 'number', required: true },
      { name: 'areaSqKm', label: 'Area (sq km)', type: 'number' },
      { name: 'population', label: 'Population', type: 'number' },
      { name: 'description', label: 'Description', type: 'biText', max: 800 },
      { name: 'wardInfoUrl', label: 'Official ward information page', type: 'url' },
      { name: 'websiteUrl', label: 'Official website', type: 'url' },
      ...source,
    ],
  },
  {
    key: 'sectors', label: 'Constituency overview tabs', singular: 'tab', titleField: 'title', page: 'constituency',
    fields: [
      { name: 'title', label: 'Tab name', type: 'bi', required: true, max: 40 },
      { name: 'text', label: 'Introduction', type: 'biText', required: true, max: 1200 },
      { name: 'points', label: 'Points (one per line)', type: 'biList', required: true },
      { name: 'image', label: 'Image', type: 'image', required: true },
      { name: 'imageKind', label: 'Image is a', type: 'select', options: IMAGE_KINDS, required: true },
      { name: 'note', label: 'Small note', type: 'bi', max: 300 },
      ...source,
    ],
  },
  {
    key: 'gallery', label: 'Constituency gallery', singular: 'gallery group', titleField: 'title', page: 'constituency',
    fields: [
      { name: 'title', label: 'Group name', type: 'bi', required: true, max: 120 },
      { name: 'images', label: 'Images', type: 'images', required: true },
    ],
  },
  {
    key: 'replies', label: 'Chat buttons & knowledge', singular: 'chat answer', titleField: 'label',
    fields: [
      { name: 'label', label: 'Button text or topic', type: 'bi', required: true, max: 60 },
      { name: 'button', label: 'Show as a quick button', type: 'bool' },
      { name: 'answer', label: 'Approved answer', type: 'biText', required: true, max: 1500 },
      { name: 'page', label: 'Related page', type: 'select', options: [...PAGE_OPTIONS, o('contact', 'सम्पर्क फारम', 'Contact form')], required: true },
      { name: 'keywords', label: 'Keywords', type: 'tags', help: 'Separate with commas. Used to match typed questions when AI is off.' },
      ...source,
    ],
  },
];

export const SETTINGS: CollectionDef[] = [
  {
    key: 'profile', label: 'Profile & biography', singular: 'profile', titleField: 'name', page: 'home',
    fields: [
      { name: 'name', label: 'Name', type: 'bi', required: true, max: 80 },
      { name: 'title', label: 'Post', type: 'bi', required: true, max: 160 },
      { name: 'party', label: 'Party', type: 'bi', required: true, max: 160 },
      { name: 'subtitle', label: 'Small heading', type: 'bi', max: 80 },
      { name: 'heading', label: 'Biography heading', type: 'bi', required: true, max: 160 },
      { name: 'paragraphs', label: 'Biography (one paragraph per line)', type: 'biList', required: true },
      { name: 'portrait', label: 'Portrait', type: 'image', required: true },
      { name: 'roles', label: 'Overview card', type: 'rows', fields: [
        { name: 'label', label: 'Label', type: 'bi', required: true, max: 80 },
        { name: 'value', label: 'Value', type: 'bi', required: true, max: 200 },
      ] },
      { name: 'houseTerm', label: 'House and term', type: 'bi', max: 200 },
      { name: 'constituencyParty', label: 'Constituency / party', type: 'bi', max: 200 },
      { name: 'education', label: 'Education', type: 'bi', max: 200 },
      { name: 'experience', label: 'Previous experience', type: 'bi', max: 300 },
      { name: 'publication', label: 'Publication', type: 'bi', max: 200 },
      { name: 'membership', label: 'Party membership', type: 'bi', max: 200 },
      ...source,
    ],
  },
  {
    key: 'hero', label: 'Home hero', singular: 'hero', titleField: 'heading', page: 'home',
    fields: [
      { name: 'image', label: 'Complete hero artwork', type: 'image', required: true, help: 'The name and slogan are part of this artwork. It is always shown whole.' },
      { name: 'heading', label: 'Hidden page heading', type: 'bi', required: true, max: 200, help: 'Read by search engines and screen readers.' },
      { name: 'alt', label: 'Image description', type: 'bi', required: true, max: 200 },
    ],
  },
  {
    key: 'parliament', label: 'Parliament statistics', singular: 'statistics', titleField: 'responsibilities', page: 'bills',
    fields: [
      { name: 'houseAttended', label: 'House meetings attended', type: 'number', required: true },
      { name: 'houseTotal', label: 'House meetings held', type: 'number', required: true },
      { name: 'committeeAttended', label: 'Committee meetings attended', type: 'number', required: true },
      { name: 'committeeTotal', label: 'Committee meetings held', type: 'number', required: true },
      { name: 'speeches', label: 'House speeches', type: 'number', required: true },
      { name: 'responsibilities', label: 'Committee responsibilities (one per line)', type: 'biList', required: true },
      ...source,
    ],
  },
  {
    key: 'constituency', label: 'Constituency introduction', singular: 'introduction', titleField: 'heading', page: 'constituency',
    fields: [
      { name: 'heading', label: 'Heading, first line', type: 'bi', required: true, max: 80 },
      { name: 'headingAccent', label: 'Heading, blue line', type: 'bi', max: 80 },
      { name: 'intro', label: 'Introduction', type: 'biText', required: true, max: 800 },
      { name: 'facts', label: 'Facts strip', type: 'rows', fields: [
        { name: 'value', label: 'Value', type: 'bi', required: true, max: 40 },
        { name: 'label', label: 'Label', type: 'bi', required: true, max: 60 },
      ] },
      { name: 'mapNote', label: 'Note under the maps', type: 'biText', required: true, max: 500 },
      { name: 'mapCredit', label: 'Map credit', type: 'biText', required: true, max: 500 },
      ...source,
    ],
  },
  {
    key: 'contact', label: 'Contact & social links', singular: 'contact details', titleField: 'staff',
    fields: [
      { name: 'location', label: 'Location shown', type: 'bi', required: true, max: 160 },
      { name: 'phone', label: 'Phone', type: 'text', required: true, max: 30 },
      { name: 'staff', label: 'Who answers this phone', type: 'bi', required: true, max: 160 },
      { name: 'email', label: 'Office email', type: 'text', max: 160, help: 'Leave empty until the office confirms an address.' },
      { name: 'facebook', label: 'Facebook', type: 'url', help: 'Only verified accounts. Empty links are not shown on the site.' },
      { name: 'x', label: 'X (Twitter)', type: 'url' },
      { name: 'instagram', label: 'Instagram', type: 'url' },
      { name: 'youtube', label: 'YouTube', type: 'url' },
      { name: 'tiktok', label: 'TikTok', type: 'url' },
      ...source,
    ],
  },
  {
    key: 'chat', label: 'Chat greeting', singular: 'chat settings', titleField: 'greeting',
    fields: [
      { name: 'greeting', label: 'Greeting', type: 'biText', required: true, max: 400 },
      { name: 'unknown', label: 'Reply when the site has no answer', type: 'biText', required: true, max: 400 },
    ],
  },
  {
    key: 'seo', label: 'Search & sharing', singular: 'search settings', titleField: 'ogImage',
    fields: [
      { name: 'ogImage', label: 'Sharing image', type: 'image', required: true },
      { name: 'pages', label: 'Pages', type: 'rows', fields: [
        { name: 'page', label: 'Page', type: 'select', options: PAGE_OPTIONS, required: true },
        { name: 'title', label: 'Title', type: 'bi', required: true, max: 120 },
        { name: 'description', label: 'Description', type: 'biText', required: true, max: 300 },
      ] },
    ],
  },
];

export const findDef = (collection: string, slug?: string) =>
  collection === 'settings' ? SETTINGS.find((d) => d.key === slug) : COLLECTIONS.find((d) => d.key === collection);

export const optionLabel = (options: Option[], value: string, lang: 'ne' | 'en') =>
  options.find((x) => x.value === value)?.[lang] ?? value;

export type FieldError = { path: string; message: string };

const UPLOAD = /^\/uploads\/[0-9a-f-]{36}$/;
const BUNDLED = /^\/(?:art|media|maps)\/(?:[A-Za-z0-9_-]+\/)*[A-Za-z0-9_.-]+\.(?:png|jpe?g|webp|svg)$|^\/rajib-portrait\.webp$/;
export const isImagePath = (s: string) => UPLOAD.test(s) || (BUNDLED.test(s) && !s.includes('..'));

export const isWebUrl = (s: string) => {
  try {
    const u = new URL(s);
    return (u.protocol === 'https:' || u.protocol === 'http:') && !u.username && !u.password;
  } catch {
    return false;
  }
};

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const str = (v: unknown) => (typeof v === 'string' ? v.replace(/\r\n/g, '\n').replace(/\u0000/g, '').trim() : '');

/** Cleans input to exactly the declared fields. `publish` also enforces required fields. */
export function validateFields(fields: Field[], input: unknown, publish: boolean, base = ''): { value: any; errors: FieldError[] } {
  const src = isObj(input) ? input : {};
  const value: Record<string, unknown> = {};
  const errors: FieldError[] = [];
  for (const f of fields) {
    const path = base + f.name;
    const raw = src[f.name];
    const fail = (message: string, p = path) => errors.push({ path: p, message: `${f.label}: ${message}` });
    const need = publish && f.required;
    switch (f.type) {
      case 'bi':
      case 'biText': {
        const v = { ne: str(isObj(raw) ? raw.ne : ''), en: str(isObj(raw) ? raw.en : '') };
        const max = f.max ?? 500;
        if (v.ne.length > max || v.en.length > max) fail(`keep each language under ${max} characters.`);
        if (need && !v.ne) fail('the Nepali text is missing.', `${path}.ne`);
        if (need && !v.en) fail('the English text is missing.', `${path}.en`);
        value[f.name] = v;
        break;
      }
      case 'biList': {
        const list = (x: unknown) => (Array.isArray(x) ? x.map(str).filter(Boolean).slice(0, 60) : []);
        const v = { ne: list(isObj(raw) ? raw.ne : []), en: list(isObj(raw) ? raw.en : []) };
        if ([...v.ne, ...v.en].some((s) => s.length > 3000)) fail('one line is longer than 3000 characters.');
        if (need && (!v.ne.length || !v.en.length)) fail('add at least one line in each language.');
        value[f.name] = v;
        break;
      }
      case 'text': {
        const v = str(raw);
        if (v.length > (f.max ?? 500)) fail(`keep this under ${f.max ?? 500} characters.`);
        if (need && !v) fail('this is missing.');
        if (f.name === 'email' && v && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) fail('this is not a valid email address.');
        if (f.name === 'phone' && v && !/^\+?[0-9 ()-]{6,30}$/.test(v)) fail('use digits, spaces, dashes and an optional leading +.');
        value[f.name] = v;
        break;
      }
      case 'select': {
        const v = str(raw);
        if (v && !f.options!.some((x) => x.value === v)) fail('choose one of the listed options.');
        if (need && !v) fail('choose an option.');
        value[f.name] = v;
        break;
      }
      case 'url': {
        const v = str(raw);
        if (v && (!isWebUrl(v) || v.length > 1000)) fail('enter a full web address that starts with https://.');
        if (need && !v) fail('this is missing.');
        value[f.name] = v;
        break;
      }
      case 'date': {
        const v = str(raw);
        const ok = /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v)) && new Date(v).toISOString().startsWith(v);
        if (v && !ok) fail('use the form YYYY-MM-DD.');
        else if (v && Date.parse(v) > Date.now() + 86_400_000) fail('this date is in the future.');
        if (need && !v) fail('this is missing.');
        value[f.name] = v;
        break;
      }
      case 'number': {
        const v = raw === '' || raw === null || raw === undefined ? 0 : Number(raw);
        if (!Number.isFinite(v) || v < 0 || v > 1e9) fail('enter a number of zero or more.');
        if (need && (raw === '' || raw === null || raw === undefined)) fail('this is missing.');
        value[f.name] = Number.isFinite(v) ? v : 0;
        break;
      }
      case 'bool':
        value[f.name] = raw === true;
        break;
      case 'tags':
        value[f.name] = (Array.isArray(raw) ? raw : []).map(str).filter(Boolean).map((s) => s.slice(0, 60)).slice(0, 40);
        break;
      case 'image': {
        const v = str(raw);
        if (v && !isImagePath(v)) fail('choose an image from the library.');
        if (need && !v) fail('choose an image.');
        value[f.name] = v;
        break;
      }
      case 'images': {
        const rows = (Array.isArray(raw) ? raw : []).filter(isObj).slice(0, 40);
        let main = rows.findIndex((r) => r.main === true);
        if (main < 0) main = 0;
        value[f.name] = rows.map((r, i) => {
          const image = {
            src: str(r.src),
            caption: { ne: str(isObj(r.caption) ? r.caption.ne : '').slice(0, 400), en: str(isObj(r.caption) ? r.caption.en : '').slice(0, 400) },
            kind: r.kind === 'illustration' ? 'illustration' : 'photo',
            credit: str(r.credit).slice(0, 300),
            main: i === main,
          };
          const at = `${path}.${i}`;
          if (!isImagePath(image.src)) fail(`image ${i + 1} must come from the library.`, at);
          if (publish && (!image.caption.ne || !image.caption.en)) fail(`image ${i + 1} needs a caption in both languages.`, at);
          if (publish && !image.credit) fail(`image ${i + 1} needs a credit.`, at);
          return image;
        });
        if (need && !rows.length) fail('add at least one image.');
        break;
      }
      case 'rows': {
        const rows = (Array.isArray(raw) ? raw : []).filter(isObj).slice(0, 40);
        value[f.name] = rows.map((r, i) => {
          const res = validateFields(f.fields!, r, publish, `${path}.${i}.`);
          errors.push(...res.errors.map((e) => ({ ...e, message: `${f.label} row ${i + 1}, ${e.message}` })));
          return res.value;
        });
        break;
      }
    }
  }
  return { value, errors };
}

export function validateEntry(collection: string, slug: string, data: unknown, publish: boolean) {
  const def = findDef(collection, slug);
  if (!def) return { value: {}, errors: [{ path: '', message: 'Unknown content type.' }] };
  const res = validateFields(def.fields, data, publish);
  if (def.key === 'parliament') {
    const v = res.value;
    if (v.houseAttended > v.houseTotal) res.errors.push({ path: 'houseAttended', message: 'House meetings attended is higher than meetings held.' });
    if (v.committeeAttended > v.committeeTotal) res.errors.push({ path: 'committeeAttended', message: 'Committee meetings attended is higher than meetings held.' });
  }
  return res;
}
