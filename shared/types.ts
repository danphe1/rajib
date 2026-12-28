export type Language = 'ne' | 'en';
export type Bi = { ne: string; en: string };
export type BiList = { ne: string[]; en: string[] };
export type EntryStatus = 'draft' | 'published' | 'archived';
export type Role = 'admin' | 'editor';

export type GalleryImage = { src: string; caption: Bi; kind: 'photo' | 'illustration'; credit: string; main: boolean };

/** What every public item carries besides its own fields. */
export type Item<T> = T & { id: string; slug: string };

type Sourced = { sourceUrl: string; verifiedOn: string };

export type Profile = Sourced & {
  name: Bi; title: Bi; party: Bi; subtitle: Bi; heading: Bi; paragraphs: BiList; portrait: string;
  houseTerm: Bi; constituencyParty: Bi; education: Bi; experience: Bi; publication: Bi; membership: Bi;
  roles: { label: Bi; value: Bi }[];
};
export type Hero = { image: string; alt: Bi; heading: Bi };
export type Contact = {
  location: Bi; phone: string; staff: Bi; email: string;
  facebook: string; x: string; instagram: string; youtube: string; tiktok: string;
} & Sourced;
export type Parliament = Sourced & {
  houseAttended: number; houseTotal: number; committeeAttended: number; committeeTotal: number;
  speeches: number; responsibilities: BiList;
};
export type ConstituencyInfo = Sourced & {
  heading: Bi; headingAccent: Bi; intro: Bi; facts: { value: Bi; label: Bi }[]; mapNote: Bi; mapCredit: Bi;
};
export type ChatSettings = { greeting: Bi; unknown: Bi };
export type Seo = { ogImage: string; pages: { page: string; title: Bi; description: Bi }[] };

export type Settings = {
  profile: Profile; hero: Hero; contact: Contact; parliament: Parliament;
  constituency: ConstituencyInfo; chat: ChatSettings; seo: Seo;
};

export type Agenda = Sourced & {
  title: Bi; category: string; stage: string; dateLabel: Bi; summary: Bi; details: BiList; image: string; featured: boolean;
};
export type RecordItem = Sourced & {
  title: Bi; type: string; status: string; dateLabel: Bi; summary: Bi; points: BiList;
};
export type Story = Sourced & { title: Bi; dateLabel: Bi; location: Bi; summary: Bi; body: Bi; images: GalleryImage[] };
export type MediaEntry = Sourced & {
  title: Bi; source: Bi; dateLabel: Bi; type: string; homeTab: string; interview: boolean;
  summary: Bi; body: Bi; image: string; imageCredit: Bi; videoUrl: string;
};
export type Milestone = Sourced & {
  year: Bi; dateLabel: Bi; category: string; title: Bi; description: Bi; images: GalleryImage[];
};
export type Municipality = Sourced & {
  name: Bi; mapId: string; wards: number; areaSqKm: number; population: number; description: Bi; wardInfoUrl: string; websiteUrl: string;
};
export type Sector = Sourced & { title: Bi; text: Bi; points: BiList; image: string; imageKind: string; note: Bi };
export type GalleryEntry = { title: Bi; images: GalleryImage[] };
export type QuickReply = { label: Bi; answer: Bi; page: string; keywords: string[]; button: boolean } & Sourced;

export type Collections = {
  agendas: Agenda; records: RecordItem; stories: Story; media: MediaEntry; timeline: Milestone;
  municipalities: Municipality; sectors: Sector; gallery: GalleryEntry; replies: QuickReply;
};
export type SiteContent = {
  settings: Settings;
  collections: { [K in keyof Collections]: Item<Collections[K]>[] };
  /** Set when only the home page is open and this visitor has not entered the trial password. */
  locked?: boolean;
};

export type PageView = 'home' | 'agendas' | 'bills' | 'stories' | 'media' | 'timeline' | 'constituency';
export const PAGES: PageView[] = ['home', 'agendas', 'bills', 'stories', 'media', 'timeline', 'constituency'];
export const pagePath = (page: PageView) => (page === 'home' ? '/' : `/${page}`);
