export interface Coordinates {
  latitude: number;
  longitude: number;
}

// Coordinates mapping for Maharashtra tourist hubs and destinations
const DESTINATION_COORDS: Record<string, Coordinates> = {
  'kelva': { latitude: 19.6200, longitude: 72.7300 }, // Kelva Beach
  'kelwa': { latitude: 19.6200, longitude: 72.7300 },
  'kelva beach': { latitude: 19.6200, longitude: 72.7300 },
  'kelwa beach': { latitude: 19.6200, longitude: 72.7300 },
  'boisar': { latitude: 19.8000, longitude: 72.7500 },
  'palghar': { latitude: 19.6936, longitude: 72.7655 },
  'dahanu': { latitude: 19.9723, longitude: 72.7275 },
  'jawhar': { latitude: 19.9051, longitude: 73.2285 },
  'bordi': { latitude: 20.1171, longitude: 72.7237 },
  'saphale': { latitude: 19.5786, longitude: 72.8228 },
  'wada': { latitude: 19.6548, longitude: 73.1386 },
  'lonavala': { latitude: 18.7541, longitude: 73.4024 },
  'khandala': { latitude: 18.7610, longitude: 73.3740 },
  'mahabaleshwar': { latitude: 17.9258, longitude: 73.6601 },
  'alibaug': { latitude: 18.6584, longitude: 72.8777 },
  'matheran': { latitude: 18.9840, longitude: 73.2678 },
  'igatpuri': { latitude: 19.6936, longitude: 73.5510 },
  'karjat': { latitude: 18.9102, longitude: 73.3282 },
  'mangelwada': { latitude: 19.6200, longitude: 72.7300 }, // Part of Kelva
  'kaulghar': { latitude: 19.6200, longitude: 72.7300 },
  'shitladevi': { latitude: 19.6200, longitude: 72.7300 },
  'mumbai': { latitude: 19.0760, longitude: 72.8777 } // Fallback
};

/**
 * Cleans and standardizes raw location strings:
 * - Trims trailing/leading whitespace and collapses multiple internal spaces.
 * - Trims each comma-separated segment (fixes trailing spaces like "Lonavala ", "Boisar ").
 * - Standardizes "Kelwa" / "Kelwe" / "Kelve" transliterations to "Kelva".
 */
export function cleanLocation(locationStr: string | undefined | null): string {
  if (!locationStr) return '';
  return locationStr
    .split(',')
    .map(part => {
      let cleaned = part.trim().replace(/\s+/g, ' ');
      // Standardize Kelwa/Kelwe/Kelve transliterations to Kelva
      cleaned = cleaned
        .replace(/\bKelwa\b/gi, 'Kelva')
        .replace(/\bKelwe\b/gi, 'Kelva')
        .replace(/\bKelve\b/gi, 'Kelva');
      return cleaned;
    })
    .filter(Boolean)
    .join(', ');
}

/**
 * Reusable alias map grouping synonymous destination names, transliterations, and beaches
 */
export const DESTINATION_ALIASES: Record<string, string[]> = {
  'kelva': ['kelva', 'kelwa', 'kelva beach', 'kelwa beach', 'kelve', 'kelwe'],
  'lonavala': ['lonavala', 'khandala', 'tungarli', 'gold valley'],
  'alibaug': ['alibaug', 'varsoli', 'nagaon', 'mandwa', 'kihim', 'akshi'],
  'mahabaleshwar': ['mahabaleshwar', 'panchgani', 'bhilhar'],
  'igatpuri': ['igatpuri', 'bhavali'],
  'dahanu': ['dahanu', 'bordi', 'gholvad'],
  'palghar': ['palghar', 'kelva', 'kelwa', 'saphale', 'boisar', 'manor']
};

/**
 * Normalizes text for search comparison:
 * - Lowercases and trims.
 * - Maps "kelwa", "kelwe", "kelve" to "kelva".
 * - Collapses extra spaces.
 */
export function normalizeSearchText(text: string | undefined | null): string {
  if (!text) return '';
  return text
    .toLowerCase()
    .replace(/\bkelwa\b/g, 'kelva')
    .replace(/\bkelwe\b/g, 'kelva')
    .replace(/\bkelve\b/g, 'kelva')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Checks whether a property matches a destination or general keyword search query.
 * Handles:
 * - Phonetic / transliteration equivalence ("kelva" <-> "kelwa")
 * - Destination equivalence (searching "Kelva" or "Kelva Beach" matches both "Kelva" and "Kelva Beach")
 * - Trailing/leading spaces in user queries ("Lonavala ", "Boisar ")
 * - Multi-word token matching across title, location, description, type, and amenities
 */
export interface DestinationInfo {
  name: string;
  image: string;
  tagline?: string;
  desc: string;
  tags: string[];
  region: string;
  matchKeys: string[];
}

export const DESTINATIONS_DATA: DestinationInfo[] = [
  {
    name: 'Palghar',
    tagline: 'Beach & Nature Escapes',
    image: 'https://site.outlookindia.com/traveller/wp-content/uploads/files/2015/05/200715163414-Palghar1.jpg',
    desc: 'Pristine beaches, historic forts, and beautiful nature escapes near Mumbai.',
    tags: ['Beaches', 'Forts', 'Nature', 'Chikoo Farms'],
    region: 'North Konkan',
    matchKeys: ['palghar', 'kelva', 'kelwa', 'saphale', 'manor']
  },
  {
    name: 'Lonavala',
    tagline: 'Hill Station Retreats',
    image: 'https://www.noblehousetours.com/wp-content/uploads/2025/08/Things-to-Do-in-Lonavala-The-Ultimate-Guide-for-First-Time-Visitors.jpg',
    desc: 'Famous hill station retreat with lush valleys, waterfalls, and scenic viewpoints.',
    tags: ['Hill Station', 'Waterfalls', 'Valleys', 'Trekking'],
    region: 'Pune District',
    matchKeys: ['lonavala', 'khandala', 'tungarli', 'gold valley']
  },
  {
    name: 'Alibaug',
    tagline: 'Coastal Weekend Getaway',
    image: 'https://www.stayvista.com/blog/wp-content/uploads/2024/06/Anjarle_beach-1.jpg',
    desc: 'Coastal paradise known for its clean beaches, water sports, and luxury villas.',
    tags: ['Coastal', 'Water Sports', 'Villas', 'Seafood'],
    region: 'Raigad',
    matchKeys: ['alibaug', 'varsoli', 'nagaon', 'mandwa', 'kihim', 'akshi']
  },
  {
    name: 'Mahabaleshwar',
    tagline: 'Strawberry Valley Stays',
    image: 'https://s7ap1.scene7.com/is/image/incredibleindia/1-pratapgarh-fort-mahabaleshwar-maharashtra-2-city-hero?qlt=82&ts=1726668937680',
    desc: 'Strawberry capital of Maharashtra featuring breathtaking mountain viewpoints.',
    tags: ['Mountains', 'Strawberries', 'Viewpoints', 'Forts'],
    region: 'Satara District',
    matchKeys: ['mahabaleshwar', 'panchgani', 'bhilhar']
  },
  {
    name: 'Igatpuri',
    tagline: 'Misty Mountain Resorts',
    image: '/igatpuri.jpg',
    desc: 'Misty green mountain getaway surrounded by serene lakes and waterfalls.',
    tags: ['Monsoon', 'Lakes', 'Waterfalls', 'Vipassana'],
    region: 'Nashik District',
    matchKeys: ['igatpuri', 'bhavali']
  },
  {
    name: 'Dahanu',
    tagline: 'Chikoo Farm Homestays',
    image: 'https://exploredahanu.com/assets/image1/3.jpg',
    desc: 'Serene chikoo orchards, beautiful homestays, and quiet uncrowded beaches.',
    tags: ['Quiet Beaches', 'Orchards', 'Homestays', 'Warli Art'],
    region: 'Palghar District',
    matchKeys: ['dahanu', 'bordi', 'gholvad']
  }
];

/**
 * Calculates the real count of stays matching a destination from the actual properties in the database.
 */
export function getDestinationStayCount(
  properties: { location?: string; title?: string; description?: string; type?: string; amenities?: string[] }[],
  destName: string,
  matchKeys?: string[]
): number {
  if (!properties || properties.length === 0) return 0;
  const keys = matchKeys && matchKeys.length > 0 ? matchKeys : [destName.toLowerCase()];
  
  return properties.filter(p => {
    const loc = normalizeSearchText(p.location || '');
    const title = normalizeSearchText(p.title || '');
    
    return keys.some(k => {
      const normK = normalizeSearchText(k);
      return loc.includes(normK) || title.includes(normK);
    }) || loc.includes(normalizeSearchText(destName)) || title.includes(normalizeSearchText(destName));
  }).length;
}

export function propertyMatchesQuery(
  property: {
    title?: string;
    location?: string;
    description?: string;
    type?: string;
    amenities?: string[];
  },
  query: string
): boolean {
  const rawQ = (query || '').trim();
  if (!rawQ) return true;

  const q = normalizeSearchText(rawQ);
  if (!q) return true;

  const loc = normalizeSearchText(property.location || '');
  const title = normalizeSearchText(property.title || '');
  const desc = normalizeSearchText(property.description || '');
  const type = normalizeSearchText(property.type || '');
  const amenities = (property.amenities || []).map(a => normalizeSearchText(a));

  // 1. Direct substring match on any field
  if (
    loc.includes(q) ||
    title.includes(q) ||
    desc.includes(q) ||
    type.includes(q) ||
    amenities.some(a => a.includes(q))
  ) {
    return true;
  }

  // 2. Destination alias & equivalence matching for Kelva / Kelva Beach
  const isKelvaQuery = q === 'kelva' || q === 'kelva beach' || q === 'kelwa' || q === 'kelwa beach';
  const isKelvaProperty = loc.includes('kelva') || title.includes('kelva');
  if (isKelvaQuery && isKelvaProperty) {
    return true;
  }

  // 3. Destination alias matching (e.g. searching "Palghar" matches Kelva/Kelwa properties; searching "Lonavala" matches Khandala/Tungarli)
  const matchedDest = DESTINATIONS_DATA.find(d => {
    const dName = normalizeSearchText(d.name);
    return q === dName || q.includes(dName);
  });
  if (matchedDest) {
    const isDestMatch = matchedDest.matchKeys.some(k => loc.includes(normalizeSearchText(k)) || title.includes(normalizeSearchText(k)));
    if (isDestMatch) return true;
  }

  // 4. Multi-word token matching: every query word matches at least one property field
  const tokens = q.split(' ').filter(Boolean);
  if (tokens.length > 1) {
    const allTokensMatch = tokens.every(token => {
      // If token is "beach" and property is located in Kelva, treat as match
      if (token === 'beach' && isKelvaProperty) return true;
      return (
        loc.includes(token) ||
        title.includes(token) ||
        desc.includes(token) ||
        type.includes(token) ||
        amenities.some(a => a.includes(token))
      );
    });
    if (allTokensMatch) return true;
  }

  return false;
}

export function getPropertyCoordinates(locationStr: string): Coordinates {
  const normalized = normalizeSearchText(locationStr);
  for (const [key, coords] of Object.entries(DESTINATION_COORDS)) {
    if (normalized.includes(key)) {
      return coords;
    }
  }
  return DESTINATION_COORDS.mumbai; // Fallback to Mumbai center
}

export function calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371; // Earth's radius in kilometers
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}
