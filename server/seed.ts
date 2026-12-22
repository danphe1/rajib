/**
 * First content for an empty database. It is written once; later edits happen in the admin panel.
 * Facts come from the pages named in each sourceUrl, checked on the date in verifiedOn.
 */
import * as old from './seed-data.ts';
import { COLLECTIONS, SETTINGS, validateEntry } from '../shared/schema.ts';
import type { Bi, Collections, GalleryImage, Settings } from '../shared/types.ts';
import type { Db } from './db.ts';

const CHECKED = '2026-12-22';
const PARLIAMENT = 'https://digital.parliament.gov.np/members/rajib-khatry';
const THIMI = 'https://madhyapurthimimun.gov.np/local-level-profile/';
const THIMI_BOOK = 'https://www.madhyapurthimimun.gov.np/sites/madhyapurthimimun.gov.np/files/documents/Destination%20Madhyapur%20Thimi.pdf';
const SURYA = 'https://www.suryabinayakmun.gov.np/local-level-profile/';
const b = (ne: string, en: string): Bi => ({ ne, en });
const official = { sourceUrl: PARLIAMENT, verifiedOn: CHECKED };
const drawing = (src: string, ne: string, en: string): GalleryImage => ({ src, caption: b(ne, en), kind: 'illustration', credit: 'Site illustration', main: false });
const photo = (src: string, caption: Bi, credit: string, main = false): GalleryImage => ({ src, caption, kind: 'photo', credit, main });

const settings: Settings = {
  profile: {
    name: old.siteConfig.name, title: old.siteConfig.title, party: old.siteConfig.party,
    subtitle: old.siteConfig.bio.subtitle, heading: old.siteConfig.bio.heading,
    paragraphs: {
      ne: old.siteConfig.bio.paragraphs.ne,
      en: [old.siteConfig.bio.paragraphs.en[0], old.siteConfig.bio.paragraphs.en[1].replace('deputy chief commissioner', 'co-chief commissioner')],
    },
    portrait: '/rajib-portrait.webp',
    roles: old.siteConfig.overviewCard.roles,
    houseTerm: b('प्रतिनिधि सभा · २०८२–हाल · पहिलो कार्यकाल', 'House of Representatives · 2082–present · first term'),
    constituencyParty: b('भक्तपुर–२ · राष्ट्रिय स्वतन्त्र पार्टी', 'Bhaktapur–2 · Rastriya Swatantra Party'),
    education: b('प्रविणता प्रमाणपत्र तह', 'Proficiency Certificate Level'),
    experience: b('२० वर्ष पत्रकारिता; नेपाल स्काउटको सह–प्रमुख आयुक्त', 'Twenty years in journalism; Nepal Scouts co-chief commissioner'),
    publication: b('स्कार्फ — नियात्रा संग्रह', 'Scarf — travelogue collection'),
    membership: b('रास्वपामा पहिलो सदस्यता: २०८२/१०/२७', 'First party membership: RSP, 2082/10/27'),
    ...official,
  },
  hero: {
    image: '/art/home-hero-dotted-final.png',
    heading: b('राजिव खत्री — समाचार कक्षदेखि संसदसम्म', 'Rajib Khatry — from the newsroom to Parliament'),
    alt: b('राजिव खत्रीको नीलो जलरङ चित्र — समाचार कक्षदेखि संसदसम्म', 'Blue watercolour portrait of Rajib Khatry with his name and the words “From the newsroom to Parliament” in Nepali'),
  },
  parliament: {
    houseAttended: 56, houseTotal: 71, committeeAttended: 34, committeeTotal: 45, speeches: 7,
    responsibilities: {
      ne: ['कृषि तथा प्राकृतिक स्रोत समिति — सदस्य', 'मल आपूर्ति सहजीकरण, अध्ययन तथा अनुगमन उपसमिति, २०८३ — संयोजक', 'संसदीय सुनुवाइ समिति (संयुक्त) — सदस्य'],
      en: ['Agriculture and Natural Resources Committee — member', 'Fertilizer Supply Facilitation, Study and Monitoring Subcommittee, 2083 — coordinator', 'Parliamentary Hearing Committee (joint) — member'],
    },
    ...official,
  },
  constituency: {
    heading: b('हाम्रो निर्वाचन क्षेत्र।', 'Our constituency.'),
    headingAccent: b('हाम्रो जिम्मेवारी।', 'Our responsibility.'),
    intro: b('मध्यपुर थिमि र सूर्यविनायकका समुदाय, नेवार संस्कृति, स्थानीय सीप र खेतीसँग जोडिएको भक्तपुर–२। साझा सरोकार र स्थानीय सम्भावनालाई बुझ्ने हाम्रो क्षेत्रको परिचय।',
      'Discover Bhaktapur–2 through Madhyapur Thimi and Suryabinayak: communities connected by Newar heritage, local craftsmanship and cultivation.'),
    facts: [
      { value: b('बागमती', 'Bagmati'), label: b('प्रदेश', 'Province') },
      { value: b('२', '2'), label: b('नगरपालिका', 'Municipalities') },
      { value: b('१९', '19'), label: b('नगरपालिकाका वडा', 'Municipal wards') },
      { value: b('नेवार', 'Newar'), label: b('सांस्कृतिक सम्पदा', 'Cultural heritage') },
      { value: b('भक्तपुर–२', 'Bhaktapur–2'), label: b('प्रतिनिधि सभा', 'House of Representatives') },
    ],
    mapNote: b('नक्सामा नगरपालिका र वडाका प्रशासनिक सीमाना देखाइएको छ। यो निर्वाचन आयोगको आधिकारिक निर्वाचन सीमाना नक्सा होइन।',
      'The maps show municipal and ward boundaries, which are administrative. They are not the Election Commission’s official electoral boundary map.'),
    mapCredit: b('वडा सीमाना: SaugatPdl/nepal-administrative-boundary-shapefiles। नगरपालिका सीमाना जाँच: younginnovations/nepal-locallevel-map (MIT)। जानकारीका लागि मात्र।',
      'Ward boundaries: SaugatPdl/nepal-administrative-boundary-shapefiles. Municipal outlines checked against younginnovations/nepal-locallevel-map (MIT). For information only.'),
    sourceUrl: SURYA, verifiedOn: CHECKED,
  },
  contact: {
    location: old.siteConfig.location, phone: old.siteConfig.phone, staff: b('स्वकीय कर्मचारी: शिव कुमार ठाकुर', 'Personal staff: Shiv Kumar Thakur'),
    email: '', facebook: old.siteConfig.social.facebook, x: '', instagram: '', youtube: '', tiktok: '', ...official,
  },
  chat: {
    greeting: b('नमस्कार! कुन विषयमा जानकारी चाहनुहुन्छ? तलको बटन छान्नुहोस् वा प्रश्न लेख्नुहोस्।', 'Namaste! What would you like to know? Choose a button below or type a question.'),
    unknown: b('यो विषयको उत्तर साइटमा उपलब्ध छैन। कृपया तलको विषय छान्नुहोस् वा सम्पर्क विकल्प प्रयोग गर्नुहोस्।', 'This website has no information on that. Please choose a topic below or use the contact option.'),
  },
  seo: {
    ogImage: '/art/home-hero-dotted-final.png',
    pages: [
      { page: 'home', title: b('राजिव खत्री', 'Rajib Khatry, MP for Bhaktapur–2'), description: b('भक्तपुर–२ का प्रतिनिधि सभा सदस्य राजिव खत्रीको परिचय, संसदीय काम र प्रकाशित सामग्री।', 'Profile, parliamentary work and published stories of Rajib Khatry, Member of Parliament for Bhaktapur–2.') },
      { page: 'agendas', title: b('एजेन्डा — राजिव खत्री', 'Agendas — Rajib Khatry'), description: b('मल आपूर्ति, सहकारी बचत, स्थानीय सीप र न्यायसम्बन्धी स्रोतसहितका विषय।', 'Sourced topics: fertilizer supply, cooperative savings, local skills and justice.') },
      { page: 'bills', title: b('संसदीय अभिलेख — राजिव खत्री', 'Parliamentary records — Rajib Khatry'), description: b('समिति जिम्मेवारी, सदन वक्तव्य र उपस्थितिको जाँचिएको अभिलेख।', 'Checked records of committee responsibilities, House speeches and attendance.') },
      { page: 'stories', title: b('कथाहरू — राजिव खत्री', 'Stories — Rajib Khatry'), description: b('जनजीवन र सार्वजनिक यात्राका प्रकाशित कथाहरू।', 'Published stories about people and public life.') },
      { page: 'media', title: b('मिडिया — राजिव खत्री', 'Media — Rajib Khatry'), description: b('समाचार, अन्तर्वार्ता र प्रकाशित फोटो सामग्रीका मूल स्रोत।', 'News, interviews and photo features with their original sources.') },
      { page: 'timeline', title: b('समयरेखा — राजिव खत्री', 'Timeline — Rajib Khatry'), description: b('पत्रकारितादेखि संसदसम्मका कोसेढुङ्गा।', 'Milestones from journalism to Parliament.') },
      { page: 'constituency', title: b('भक्तपुर–२ निर्वाचन क्षेत्र', 'Bhaktapur–2 constituency'), description: b('मध्यपुर थिमि र सूर्यविनायकको वडा नक्सा, सम्पदा, शिक्षा, कृषि, उद्योग र स्वास्थ्यको परिचय।', 'Ward maps and an introduction to the heritage, education, farming, industry and health of Madhyapur Thimi and Suryabinayak.') },
    ],
  },
};

const stages: Record<string, string> = { fertilizer: 'active', cooperatives: 'concern', craft: 'concern', justice: 'raised' };
const speech = (ne: string, en: string, dateNe: string, dateEn: string) => ({
  title: b(ne, en), type: 'speech', status: 'delivered', dateLabel: b(dateNe, dateEn),
  summary: b(`${dateNe} मा प्रतिनिधि सभामा दिइएको वक्तव्य। छलफलमा बोल्नु विधेयक प्रस्ताव गर्नु होइन।`, `Remarks in the House of Representatives on ${dateEn}. Speaking in a debate does not mean proposing the bill.`),
  points: { ne: ['सङ्घीय संसद्को सार्वजनिक अभिलेखमा सूचीकृत'], en: ['Listed in the Federal Parliament public record'] }, ...official,
});
const homeTabs: Record<string, string> = {
  'cricket-photo-story': 'writing', 'ropai-jatra': 'writing', 'setopati-interview': 'writing', 'parliament-profile': 'parliament', 'parliament-video': 'parliament',
};
const publishers: Record<string, Bi> = {
  'Federal Parliament of Nepal': b('सङ्घीय संसद्', 'Federal Parliament of Nepal'), Onlinekhabar: b('अनलाइनखबर', 'Onlinekhabar'), Setopati: b('सेतोपाटी', 'Setopati'),
  'Baahrakhari / बाह्रखरी': b('बाह्रखरी', 'Baahrakhari'), Republica: b('रिपब्लिका', 'Republica'), 'Nagarik / नागरिक': b('नागरिक', 'Nagarik'),
};
const dates: Record<string, Bi> = {
  'Checked 1 October 2026 / २०८३ असोज १५': b('जाँचिएको: २२ डिसेम्बर २०२६', 'Checked 22 December 2026'),
  'Election 2082 profile / निर्वाचन २०८२': b('निर्वाचन २०८२', 'Election 2082'),
  'Election result, 2082 / निर्वाचन परिणाम २०८२': b('निर्वाचन परिणाम २०८२', 'Election result, 2082'),
  '23 September 2026': b('२३ सेप्टेम्बर २०२६', '23 September 2026'),
  '२३ वैशाख २०८३': b('२३ वैशाख २०८३', '23 Baisakh 2083'), '११ फागुन २०८२': b('११ फागुन २०८२', '11 Falgun 2082'),
  '१४ कार्तिक २०८०': b('१४ कार्तिक २०८०', '14 Kartik 2080'), '१४ भाद्र २०८०': b('१४ भाद्र २०८०', '14 Bhadra 2080'),
  '२०८३ असार २५–२६': b('२०८३ असार २५–२६', '25–26 Asar 2083'),
};
// Items other than the parliament pages keep the date on which the earlier project checked them.
const checkedOn = (url: string) => (url === PARLIAMENT ? CHECKED : '2026-10-04');
const discussion = b('यी सार्वजनिक स्रोतमा उल्लेख भएका स्थानीय तथ्य हुन्; सांसदले सम्पन्न गरेका योजना होइनन्।', 'These are local facts from public sources, not projects completed by the MP.');

const collections: { [K in keyof Collections]: Collections[K][] } = {
  agendas: old.agendasData.map((a) => ({
    title: b(a.title, a.titleEn), category: a.category === 'सुशासन' ? 'governance' : 'economy', stage: stages[a.id], dateLabel: b('२०८३', '2026'),
    summary: b(a.summary, a.summaryEn), details: { ne: a.details, en: a.detailsEn }, image: `/art/agendas/${a.id}.png`, featured: a.id !== 'justice',
    sourceUrl: a.sourceUrl, verifiedOn: checkedOn(a.sourceUrl),
  })),
  records: [
    ...old.billsData.map((r) => ({
      title: b(r.title, r.titleEn), type: 'responsibility', status: 'current', dateLabel: b('जाँचिएको: २२ डिसेम्बर २०२६', 'Checked 22 December 2026'),
      summary: b(r.summary, r.summaryEn), points: { ne: r.keyPoints, en: r.keyPointsEn }, ...official,
    })),
    speech('बालबालिका सम्बन्धी (पहिलो संशोधन) विधेयक, २०८३ माथिको छलफल', 'Debate on the Children (First Amendment) Bill, 2083', '२०८३ भदौ ३१', '31 Bhadra 2083'),
    speech('बालश्रम (निषेध तथा नियमित गर्ने) विधेयक, २०८३ माथिको छलफल', 'Debate on the Child Labour (Prohibition and Regulation) Bill, 2083', '२०८३ भदौ ३', '3 Bhadra 2083'),
    speech('आकस्मिक समय', 'Emergency time', '२०८३ भदौ १', '1 Bhadra 2083'),
    speech('विधेयकमाथि छलफल', 'Debate on a bill', '२०८३ असार २६', '26 Asar 2083'),
    speech('विशेष समय', 'Special time', '२०८३ असार २५', '25 Asar 2083'),
    speech('सांस्कृतिक सम्पदा (संरक्षण) विधेयक, २०८३ माथिको छलफल', 'Debate on the Cultural Heritage (Protection) Bill, 2083', '२०८३ जेठ २९', '29 Jestha 2083'),
    speech('विशेष समय', 'Special time', '२०८२ चैत २५', '25 Chaitra 2082'),
  ],
  stories: old.storiesData.map((s) => ({
    title: b(s.title, s.titleEn), dateLabel: dates[s.date], location: s.location === 'Nepal' ? b('नेपाल', 'Nepal') : b('भक्तपुर–२', 'Bhaktapur–2'),
    summary: b(s.description, s.descriptionEn), body: b('', ''),
    images: [photo(s.imageUrl, b(s.title, s.titleEn), s.imageAlt, true)], sourceUrl: s.sourceUrl, verifiedOn: checkedOn(s.sourceUrl),
  })),
  media: old.mediaData.map((m) => ({
    title: b(m.title, m.titleEn), source: publishers[m.source], dateLabel: dates[m.date], type: m.typeEn === 'Parliament' ? 'parliament' : 'news',
    homeTab: homeTabs[m.id] ?? 'news', interview: ['setopati-interview', 'parliament-video'].includes(m.id),
    summary: b(m.summary, m.summaryEn), body: b('', ''), image: m.imageUrl!, imageCredit: m.imageUrl === '/rajib-portrait.webp' ? b('सङ्घीय संसद्को परिचय तस्बिर', 'Federal Parliament portrait') : b(m.imageCredit, m.imageCredit),
    videoUrl: '', sourceUrl: m.sourceUrl, verifiedOn: checkedOn(m.sourceUrl),
  })),
  timeline: old.timelineData.map((t, i) => ({
    year: b(t.yearDevanagari, t.year), dateLabel: b(t.dateLabel, t.dateLabelEn), category: t.categoryEn.toLowerCase(), title: b(t.title, t.titleEn), description: b(t.description, t.descriptionEn),
    images: t.photos.map((p, n) => photo(p.imageUrl,
      p.imageUrl === '/rajib-portrait.webp' ? b('संसदीय परिचय तस्बिर; घटनाको तस्बिर होइन', 'Parliamentary portrait; not a photograph of the event')
        : i === 0 ? b('सेतोपाटी अन्तर्वार्ता (२०८३); घटनाको तस्बिर होइन', 'Setopati interview (2026); not a photograph of the event') : b('सेतोपाटी · निर्वाचन समाचार', 'Setopati · election coverage'),
      p.imageUrl === '/rajib-portrait.webp' ? 'Federal Parliament of Nepal' : 'Setopati', n === 0)),
    sourceUrl: [PARLIAMENT, 'https://nagariknews.nagariknetwork.com/photo-feature/1336031-1698757172.html', 'https://www.setopati.com/politics/383730', PARLIAMENT][i],
    verifiedOn: i === 0 || i === 3 ? CHECKED : '2026-10-04',
  })),
  municipalities: [
    { name: b('मध्यपुर थिमि', 'Madhyapur Thimi'), mapId: 'thimi', wards: 9, areaSqKm: 11.47, population: 119756,
      description: b('माटोका भाँडा, तरकारी खेती र नेवार जात्राका लागि चिनिने नगरपालिका।', 'A municipality known for pottery, vegetable farming and Newar festivals.'),
      wardInfoUrl: 'https://madhyapurthimimun.gov.np/ward-profile', websiteUrl: 'https://madhyapurthimimun.gov.np/', sourceUrl: THIMI, verifiedOn: CHECKED },
    { name: b('सूर्यविनायक', 'Suryabinayak'), mapId: 'suryabinayak', wards: 10, areaSqKm: 42.45, population: 140085,
      description: b('सूर्यविनायक गणेश मन्दिर र हरियाली वन क्षेत्रका लागि चिनिने नगरपालिका।', 'A municipality known for the Suryabinayak Ganesh temple and its green, forested areas.'),
      wardInfoUrl: 'https://www.suryabinayakmun.gov.np/ward-profile', websiteUrl: 'https://www.suryabinayakmun.gov.np/', sourceUrl: SURYA, verifiedOn: CHECKED },
  ],
  sectors: [
    { title: b('पर्यटन', 'Tourism'), image: '/art/heritage.png',
      text: b('मध्यपुर थिमिका मन्दिर, जात्रा र सूर्यविनायक गणेश मन्दिर यस क्षेत्रका मुख्य सांस्कृतिक आकर्षण हुन्।', 'The temples and festivals of Madhyapur Thimi and the Suryabinayak Ganesh temple are the area’s main cultural attractions.'),
      points: { ne: ['बालकुमारी मन्दिर, निलवाराही र थिमि लायकू', 'बिस्का: र ३२ खट जात्रा, बोडेको जिब्रो छेड्ने जात्रा', 'प्रसिद्ध सूर्यविनायक गणेश मन्दिर'], en: ['Balkumari temple, Nilbarahi and Thimi Layaku', 'Biska and the 32 khat procession, and the tongue-piercing festival in Bode', 'The well-known Suryabinayak Ganesh temple'] }, sourceUrl: THIMI_BOOK },
    { title: b('शिक्षा', 'Education'), image: '/art/agendas/justice.png',
      text: b('मध्यपुर थिमिका ऐतिहासिक लायकू परिसरमा सामुदायिक विद्यालय सञ्चालनमा छन्।', 'In Madhyapur Thimi, community schools operate inside the historic Layaku palace grounds.'),
      points: { ne: ['थिमि लायकू परिसरमा आदर्श माध्यमिक विद्यालय', 'बोडे लायकू परिसरमा बोडे माध्यमिक विद्यालय', 'बोडेमा कृषि तालिम केन्द्र'], en: ['Adarsha Secondary School in the Thimi Layaku grounds', 'Bode Secondary School in the Bode Layaku grounds', 'An agricultural training centre in Bode'] }, sourceUrl: THIMI_BOOK },
    { title: b('कृषि', 'Agriculture'), image: '/art/agendas/fertilizer.png',
      text: b('मध्यपुर थिमि हरियो तरकारीका लागि चिनिन्छ। भक्तपुर–२ का मतदाताले मलको उपलब्धतालाई सरोकारका रूपमा उठाएका छन्।', 'Madhyapur Thimi is known for green vegetables. Voters in Bhaktapur–2 have raised the supply of fertilizer as a concern.'),
      points: { ne: ['नगदेश: तरकारी खेतीको क्षेत्र', 'बोडेको कृषि तालिम केन्द्र', 'विष्णुकुण्ड नजिक सहरी फोहोरबाट प्राङ्गारिक मल बनाउने केन्द्र'], en: ['Nagadesh, a vegetable-growing area', 'The agricultural training centre in Bode', 'A centre near Vishnu Kunda that turns city waste into compost'] }, sourceUrl: THIMI_BOOK },
    { title: b('उद्योगहरू', 'Industry'), image: '/art/agendas/craft.png',
      text: b('माटोका भाँडा थिमिको परम्परागत पेशा हो। यसको भविष्यबारे स्थानीयले चिन्ता व्यक्त गरेका छन्।', 'Pottery is the traditional trade of Thimi. Local people have voiced concern about its future.'),
      points: { ne: ['चपाचोको थिमि पोटरी स्क्वायर', 'सेरामिक र मुखुण्डो विदेश निर्यात', 'परम्परागत सीप र स्थानीय जीविका'], en: ['Thimi Pottery Square in Chapacho', 'Ceramics and masks exported abroad', 'Traditional skills and local livelihoods'] }, sourceUrl: THIMI_BOOK },
    { title: b('स्वास्थ्य', 'Health'), image: '/art/heritage.png',
      text: b('मध्यपुर थिमिमा नगरपालिकाले सञ्चालन गरेको अस्पताल छ। सूर्यविनायक नगरपालिकाले स्वास्थ्यलाई आफ्नो प्राथमिकतामा राखेको छ।', 'Madhyapur Thimi has a hospital run by the municipality. Suryabinayak Municipality lists health among its priorities.'),
      points: { ne: ['सिद्धिकाली मन्दिर नजिक नेपाल–कोरिया मैत्री नगर अस्पताल', 'खुला दिसामुक्त र पूर्ण खोप घोषित नगरपालिका (मध्यपुर थिमि)', 'सूर्यविनायक: शिक्षा, स्वास्थ्य र वातावरण संरक्षण प्राथमिकतामा'], en: ['Nepal–Korea Friendship Municipality Hospital near the Siddhikali temple', 'Madhyapur Thimi is declared open-defecation free and fully vaccinated', 'Suryabinayak lists education, health and environmental protection as priorities'] }, sourceUrl: THIMI_BOOK },
  ].map((s) => ({ ...s, imageKind: 'illustration', note: discussion, verifiedOn: CHECKED })),
  gallery: [{
    title: b('संस्कृति र जीविका', 'Culture and livelihoods'),
    images: [
      { ...drawing('/art/heritage.png', 'मन्दिर र सांस्कृतिक सम्पदा', 'Temples and cultural heritage'), main: true },
      drawing('/art/agendas/craft.png', 'माटोका भाँडा र स्थानीय सीप', 'Pottery and local skills'),
      drawing('/art/agendas/fertilizer.png', 'खेती र समुदाय', 'Cultivation and community'),
    ],
  }],
  replies: [
    { label: b('राजिवको परिचय', 'About Rajib'), page: 'home', button: true, keywords: ['rajib', 'rajiv', 'profile', 'about', 'who is', 'education', 'journalist', 'journalism', 'book', 'scarf', 'राजिव', 'राजिब', 'को हुन्', 'परिचय', 'शिक्षा', 'पत्रकार', 'स्कार्फ'],
      answer: b('राजिव खत्री भक्तपुर–२ बाट राष्ट्रिय स्वतन्त्र पार्टीका प्रतिनिधि सभा सदस्य हुन्। उनको आधिकारिक प्रोफाइलमा २० वर्ष पत्रकारिता, नेपाल स्काउटको सह–प्रमुख आयुक्तको अनुभव र स्कार्फ नियात्रा संग्रह उल्लेख छ।', 'Rajib Khatry represents Bhaktapur–2 in the House of Representatives for Rastriya Swatantra Party. His official profile records twenty years in journalism, Nepal Scouts co-chief commissioner experience and the travelogue Scarf.') },
    { label: b('संसदीय काम', 'Parliamentary work'), page: 'bills', button: true, keywords: ['parliament', 'parliamentary', 'committee', 'attendance', 'speech', 'speeches', 'bill', 'bills', 'संसद', 'समिति', 'उपस्थिति', 'वक्तव्य', 'विधेयक'],
      answer: b('राजिव कृषि तथा प्राकृतिक स्रोत समिति र संयुक्त संसदीय सुनुवाइ समितिका सदस्य तथा मल आपूर्ति अध्ययन र अनुगमन उपसमितिका संयोजक हुन्। उपस्थिति र वक्तव्यको जाँचिएको तथ्याङ्क संसदीय अभिलेख पृष्ठमा जाँच मितिसहित छ।', 'Rajib is a member of the Agriculture and Natural Resources Committee and the joint Parliamentary Hearing Committee, and coordinates the fertilizer supply study and monitoring subcommittee. Attendance and speech figures are on the parliamentary records page, with the date they were checked.') },
    { label: b('भक्तपुर–२', 'Bhaktapur–2'), page: 'constituency', button: true, keywords: ['constituency', 'bhaktapur', 'thimi', 'suryabinayak', 'ward', 'wards', 'map', 'निर्वाचन क्षेत्र', 'भक्तपुर', 'थिमि', 'सूर्यविनायक', 'वडा', 'नक्सा'],
      answer: b('भक्तपुर–२ मा मध्यपुर थिमि (९ वडा) र सूर्यविनायक (१० वडा) नगरपालिका पर्छन्। निर्वाचन क्षेत्र पृष्ठमा वडा नक्सा र स्थानीय परिचय हेर्न सकिन्छ।', 'Bhaktapur–2 covers Madhyapur Thimi (9 wards) and Suryabinayak (10 wards). The constituency page has ward maps and a local introduction.'), sourceUrl: SURYA },
    { label: b('प्राथमिकता र एजेन्डा', 'Priorities and agendas'), page: 'agendas', button: true, keywords: ['agenda', 'agendas', 'fertilizer', 'priority', 'priorities', 'cooperative', 'cooperatives', 'pottery', 'justice', 'एजेन्डा', 'मल', 'प्राथमिकता', 'सहकारी', 'माटोका भाँडा', 'न्याय'],
      answer: b('एजेन्डा पृष्ठमा मल आपूर्ति, सहकारी बचत, स्थानीय माटोका भाँडाको पेशा र न्यायसम्बन्धी स्रोतसहितका विषय छन्। उठाइएका सरोकार र सम्पन्न काम छुट्टाछुट्टै जनाइएको छ।', 'The agendas page covers fertilizer supply, cooperative savings, traditional pottery livelihoods and justice, with source links. Reported concerns are marked separately from completed work.') },
    { label: b('सम्पर्क / सरोकार', 'Contact / share a concern'), page: 'contact', button: true, keywords: ['contact', 'phone', 'call', 'email', 'complaint', 'concern', 'message', 'सम्पर्क', 'फोन', 'सरोकार', 'गुनासो', 'भेट्न'],
      answer: b('आधिकारिक संसदीय प्रोफाइलमा स्वकीय कर्मचारी शिव कुमार ठाकुरको नम्बर 9851153931 दिइएको छ। सम्पर्क फारमबाट पठाइएको सन्देश कार्यालयले हेर्ने सूचीमा सुरक्षित हुन्छ। यो च्याटले सन्देश पठाउँदैन।', 'The official parliamentary profile lists personal staff Shiv Kumar Thakur at 9851153931. A message sent with the contact form is saved for the office to read. This chat does not send messages.') },
  ].map((r) => ({ sourceUrl: PARLIAMENT, verifiedOn: CHECKED, ...r })),
};

export async function seed(db: Db): Promise<number> {
  return db.tx(async (q) => {
    const [{ count }] = await q.query('SELECT count(*)::int AS count FROM entries');
    if (count) return 0;
    let made = 0;
    const put = async (collection: string, slug: string, data: unknown, position: number) => {
      const { value, errors } = validateEntry(collection, slug, data, true);
      if (errors.length) throw new Error(`Starting content ${collection}/${slug}: ${errors.map((e) => `${e.path} ${e.message}`).join('; ')}`);
      await q.query("INSERT INTO entries(collection, slug, status, position, draft, published, published_at) VALUES ($1,$2,'published',$3,$4::jsonb,$4::jsonb, now())", [collection, slug, position, JSON.stringify(value)]);
      made++;
    };
    for (const s of SETTINGS) await put('settings', s.key, settings[s.key as keyof Settings], 0);
    for (const c of COLLECTIONS) for (const [i, item] of collections[c.key as keyof Collections].entries()) await put(c.key, `${c.key}-${i + 1}`, item, i + 1);
    return made;
  });
}
