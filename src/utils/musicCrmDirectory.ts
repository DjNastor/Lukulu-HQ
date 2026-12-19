export type MusicCrmSegment =
  | 'Radio & TV'
  | 'DJs & Promoters'
  | 'Labels & DSPs'
  | 'Rights & PROs'
  | 'Press & Media'
  | 'Industry & Direct';

export interface MusicCrmContact {
  email: string;
  localPart: string;
  domain: string;
  outletLabel: string;
  contactName: string;
  segment: MusicCrmSegment;
  isFlagged: boolean;
  flagReason: string | null;
}

export interface MusicCrmDirectoryResult {
  contacts: MusicCrmContact[];
  totalRaw: number;
  activeCount: number;
  flaggedCount: number;
  segmentCounts: Record<MusicCrmSegment, number>;
}

export const MUSIC_CRM_CSV_PATH = '/assets/aistudio/Lukulu_Global_Music_CRM_Master_Updated_97abb2b0.csv';

export const MUSIC_CRM_SEGMENTS: MusicCrmSegment[] = [
  'Radio & TV',
  'DJs & Promoters',
  'Labels & DSPs',
  'Rights & PROs',
  'Press & Media',
  'Industry & Direct',
];

const OUTLET_OVERRIDES: Record<string, string> = {
  'sabc.co.za': 'SABC Broadcast',
  'gagasi995.co.za': 'Gagasi 99.5 FM',
  '5fm.co.za': '5FM',
  'yfm.co.za': 'YFM 99.2',
  'kayafm.co.za': 'Kaya 959',
  'jozifm.co.za': 'Jozi FM',
  'vumafm.co.za': 'Vuma 103 FM',
  '1kzntv.co.za': '1KZN TV',
  'urbanbrew.co.za': 'Urban Brew Studios',
  'soulcandi.co.za': 'Soul Candi',
  'afrotainment.co.za': 'Afrotainment',
  'sheer.co.za': 'Sheer Publishing',
  'sonymusic.com': 'Sony Music',
  'samro.org.za': 'SAMRO',
  'capasso.co.za': 'CAPASSO',
  'risa.org.za': 'RISA',
  'sampra.org.za': 'SAMPRA',
  'inl.co.za': 'Independent Media (INL)',
  'ilanganews.co.za': 'Ilanga News',
  'dailysun.co.za': 'Daily Sun',
  'dbn.caxton.co.za': 'Caxton Durban',
  'bizcommunity.com': 'Bizcommunity',
  'kzndac.gov.za': 'KZN Arts & Culture',
  'durban.gov.za': 'eThekwini / Durban',
};

const FREE_DOMAINS = new Set([
  'gmail.com',
  'yahoo.com',
  'yahoo.co.uk',
  'ymail.com',
  'hotmail.com',
  'hotmail.co.uk',
  'outlook.com',
  'live.com',
  'icloud.com',
  'me.com',
  'webmail.co.za',
  'mweb.co.za',
  'telkomsa.net',
  'vodamail.co.za',
  'rocketmail.com',
  'aol.com',
  'protonmail.com',
  'googlemail.com',
]);

function titleCase(str: string): string {
  return str
    .replace(/[._-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .split(' ')
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

function detectFlag(email: string, localPart: string, domain: string): string | null {
  if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,12}$/i.test(email)) return 'Malformed syntax';
  if (/\.(con|o\.za)$/i.test(domain)) return 'Typo domain';
  if (domain.includes('nomail.promo.ly')) return 'No-mail Promoly placeholder';
  if (domain.includes('facebookmail.com')) return 'Legacy Facebook relay';
  if (domain.includes('indeedemail.com')) return 'Temporary job relay';
  if (domain.startsWith('mxit.') || domain.endsWith('.mxit')) return 'Legacy Mxit handle';
  if (domain.includes('blackberry.com')) return 'Legacy BlackBerry BIS';
  if (
    localPart === 'mailer-daemon' ||
    localPart === 'postmaster' ||
    localPart.includes('noreply') ||
    localPart.includes('no-reply') ||
    localPart.includes('donotreply') ||
    localPart.includes('do-not-reply') ||
    localPart.startsWith('bounce')
  ) {
    return 'Automated / no-reply address';
  }
  return null;
}

function classifySegment(localPart: string, domain: string): MusicCrmSegment {
  const combined = `${localPart}@${domain}`;

  if (
    /sabc\.co\.za|gagasi|5fm|yfm|kayafm|jozifm|vumafm|metrofm|ukhozi|trufm|rsg|lotusfm|algoafm|kfm|ecr\.co\.za|ofm\.co\.za|capricornfm|1kzntv|urbanbrew|etv\.co\.za|channelo|mtvbase|trace\.tv|radiostation|radio|fm\.co\.za|broadcast/i.test(
      combined
    )
  ) {
    return 'Radio & TV';
  }

  if (
    /samro|capasso|sampra|risa|norm\.co\.za|nisaonline|kznmusichouse|kzndac|contentca|royalt|publishing|musicrights|samusicawards/i.test(
      combined
    )
  ) {
    return 'Rights & PROs';
  }

  if (
    /sonymusic|umusic|universalmusic|warnermusic|gallo|sheer|soulcandi|afrotainment|soulistic|kalawa|cygnus|symphonic|traxsource|beatport|bandcamp|label-worx|label-engine|reverbnation|keinemusik|moblack|offeringrecordings|houseafrika|gogo-music|deepershades|records|recordings|musicgroup|distro/i.test(
      combined
    )
  ) {
    return 'Labels & DSPs';
  }

  if (
    /inl\.co\.za|caxton|ilanganews|dailysun|sowetan|sundaytimes|sundayworld|witness\.co\.za|media24|drum\.co\.za|bizcommunity|musicinafrica|bpmmag|zululandobserver|timesmedia|news24|editorial|journalist|press/i.test(
      combined
    )
  ) {
    return 'Press & Media';
  }

  if (
    /(^|[._-])(dj|deejay|promoter|events|bookings|booking|club|festival|gig|nightlife|promo)([._-]|$)/i.test(
      localPart
    ) ||
    /dj|events|bookings|entertainment|promo|nightlife|sound|audio/i.test(domain)
  ) {
    return 'DJs & Promoters';
  }

  return 'Industry & Direct';
}

function deriveOutletLabel(domain: string, localPart: string): string {
  if (OUTLET_OVERRIDES[domain]) return OUTLET_OVERRIDES[domain];
  if (FREE_DOMAINS.has(domain)) {
    return titleCase(localPart) || domain;
  }
  const hostCore = domain.replace(/\.(co\.za|org\.za|gov\.za|ac\.za|net\.za|com|org|net|tv|fm|io|co\.uk)$/i, '');
  return titleCase(hostCore) || domain;
}

let cachedPromise: Promise<MusicCrmDirectoryResult> | null = null;

export function clearMusicCrmCache(): void {
  cachedPromise = null;
}

export async function loadMusicCrmDirectory(): Promise<MusicCrmDirectoryResult> {
  if (cachedPromise) return cachedPromise;

  cachedPromise = (async () => {
    const res = await fetch(MUSIC_CRM_CSV_PATH);
    if (!res.ok) {
      throw new Error(`Unable to load Global Music CRM CSV (${res.status}).`);
    }
    const rawText = await res.text();
    const lines = rawText.split(/\r?\n/);

    const seen = new Set<string>();
    const contacts: MusicCrmContact[] = [];
    const segmentCounts: Record<MusicCrmSegment, number> = {
      'Radio & TV': 0,
      'DJs & Promoters': 0,
      'Labels & DSPs': 0,
      'Rights & PROs': 0,
      'Press & Media': 0,
      'Industry & Direct': 0,
    };

    let totalRaw = 0;
    let activeCount = 0;
    let flaggedCount = 0;

    for (let i = 0; i < lines.length; i += 1) {
      const cleaned = lines[i].replace(/^"+|"+$/g, '').trim().toLowerCase();
      if (!cleaned || (i === 0 && cleaned === 'email')) continue;
      totalRaw += 1;
      if (seen.has(cleaned)) continue;
      seen.add(cleaned);

      const atIdx = cleaned.indexOf('@');
      const localPart = atIdx >= 0 ? cleaned.slice(0, atIdx) : cleaned;
      const domain = atIdx >= 0 ? cleaned.slice(atIdx + 1) : '';
      const flagReason = detectFlag(cleaned, localPart, domain);
      const isFlagged = Boolean(flagReason);
      const segment = classifySegment(localPart, domain);
      const outletLabel = deriveOutletLabel(domain, localPart);
      const contactName = FREE_DOMAINS.has(domain)
        ? titleCase(localPart) || cleaned
        : `${outletLabel} (${titleCase(localPart) || 'Desk'})`;

      if (isFlagged) {
        flaggedCount += 1;
      } else {
        activeCount += 1;
        segmentCounts[segment] += 1;
      }

      contacts.push({
        email: cleaned,
        localPart,
        domain,
        outletLabel,
        contactName,
        segment,
        isFlagged,
        flagReason,
      });
    }

    // Sort clean priority outlets first (Radio, Labels, Rights, DJs, Press, Direct), then alphabetically
    const rank: Record<MusicCrmSegment, number> = {
      'Radio & TV': 0,
      'Labels & DSPs': 1,
      'Rights & PROs': 2,
      'DJs & Promoters': 3,
      'Press & Media': 4,
      'Industry & Direct': 5,
    };

    contacts.sort((a, b) => {
      if (a.isFlagged !== b.isFlagged) return a.isFlagged ? 1 : -1;
      if (rank[a.segment] !== rank[b.segment]) return rank[a.segment] - rank[b.segment];
      return a.email.localeCompare(b.email);
    });

    return {
      contacts,
      totalRaw,
      activeCount,
      flaggedCount,
      segmentCounts,
    };
  })();

  try {
    return await cachedPromise;
  } catch (err) {
    cachedPromise = null;
    throw err;
  }
}
