import { collection, doc, getDocs, setDoc, deleteDoc, increment } from 'firebase/firestore';
import { db } from '../firebase/config';

export interface DailyStat {
  clicks: number;
  visitors: number;
  pageViews: number;
  whatsappClicks: number;
}

export interface PropertyAnalytics {
  propertyId: string;
  propertyTitle: string;
  clicks: number;
  cardClicks: number;
  pageViews: number;
  uniqueVisitors: number;
  whatsappClicks: number;
  contactClicks: number;
  mobileViews: number;
  desktopViews: number;
  lastVisitedAt?: string;
  lastClickedAt?: string;
  dailyStats?: Record<string, DailyStat>;
}

export type ClickActionType =
  | 'card_click'
  | 'whatsapp_inquiry'
  | 'contact_number'
  | 'website_link'
  | 'gmb_profile'
  | 'instagram_profile'
  | 'google_maps';

const ANALYTICS_LOCAL_KEY = 'staysearch_analytics_local';
const VISITOR_ID_KEY = 'staysearch_visitor_id';
const VISITED_RESORTS_KEY = 'staysearch_visited_resorts';

// In-memory debounce to avoid React StrictMode double-invocations counting twice
const recentViewTimestamps = new Map<string, number>();

function getTodayKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getDeviceType(): 'mobile' | 'desktop' {
  if (typeof window === 'undefined') return 'desktop';
  return window.innerWidth < 768 ? 'mobile' : 'desktop';
}

export function getOrCreateVisitorId(): string {
  try {
    let id = localStorage.getItem(VISITOR_ID_KEY);
    if (!id) {
      id = `v_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
      localStorage.setItem(VISITOR_ID_KEY, id);
    }
    return id;
  } catch {
    return 'v_anon';
  }
}

function getVisitedResortsMap(): Record<string, string> {
  try {
    const raw = localStorage.getItem(VISITED_RESORTS_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function markResortVisited(propertyId: string): boolean {
  try {
    const map = getVisitedResortsMap();
    if (map[propertyId]) {
      return false; // Already visited before by this browser
    }
    map[propertyId] = new Date().toISOString();
    localStorage.setItem(VISITED_RESORTS_KEY, JSON.stringify(map));
    return true; // New unique visitor for this resort
  } catch {
    return false;
  }
}

function readLocalAnalytics(): Record<string, PropertyAnalytics> {
  try {
    const raw = localStorage.getItem(ANALYTICS_LOCAL_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function writeLocalAnalytics(map: Record<string, PropertyAnalytics>) {
  try {
    localStorage.setItem(ANALYTICS_LOCAL_KEY, JSON.stringify(map));
  } catch (e) {
    console.warn('Could not persist local analytics', e);
  }
}

function ensureLocalEntry(
  map: Record<string, PropertyAnalytics>,
  propertyId: string,
  propertyTitle: string
): PropertyAnalytics {
  if (!map[propertyId]) {
    map[propertyId] = {
      propertyId,
      propertyTitle: propertyTitle || propertyId,
      clicks: 0,
      cardClicks: 0,
      pageViews: 0,
      uniqueVisitors: 0,
      whatsappClicks: 0,
      contactClicks: 0,
      mobileViews: 0,
      desktopViews: 0,
      dailyStats: {},
    };
  } else if (propertyTitle && map[propertyId].propertyTitle !== propertyTitle) {
    map[propertyId].propertyTitle = propertyTitle;
  }
  return map[propertyId];
}

function ensureDailyStat(entry: PropertyAnalytics, dateKey: string): DailyStat {
  if (!entry.dailyStats) entry.dailyStats = {};
  if (!entry.dailyStats[dateKey]) {
    entry.dailyStats[dateKey] = {
      clicks: 0,
      visitors: 0,
      pageViews: 0,
      whatsappClicks: 0,
    };
  }
  return entry.dailyStats[dateKey];
}

const analyticsRef = collection(db, 'property_analytics');

export const analyticsService = {
  /**
   * Tracks a resort detail page visit (increments pageViews and uniqueVisitors if first time).
   */
  async trackPropertyVisit(propertyId: string, propertyTitle: string): Promise<void> {
    if (!propertyId) return;

    // Prevent React StrictMode / instant double mount duplicate counting (5s window)
    const nowMs = Date.now();
    const lastMs = recentViewTimestamps.get(propertyId) || 0;
    if (nowMs - lastMs < 5000) {
      return;
    }
    recentViewTimestamps.set(propertyId, nowMs);

    getOrCreateVisitorId();
    const isNewVisitor = markResortVisited(propertyId);
    const todayKey = getTodayKey();
    const nowIso = new Date().toISOString();
    const device = getDeviceType();

    // Update localStorage synchronously
    const localMap = readLocalAnalytics();
    const entry = ensureLocalEntry(localMap, propertyId, propertyTitle);
    entry.pageViews += 1;
    if (isNewVisitor) entry.uniqueVisitors += 1;
    if (device === 'mobile') entry.mobileViews += 1;
    else entry.desktopViews += 1;
    entry.lastVisitedAt = nowIso;

    const daily = ensureDailyStat(entry, todayKey);
    daily.pageViews += 1;
    if (isNewVisitor) daily.visitors += 1;
    writeLocalAnalytics(localMap);

    // Sync atomically to Firestore
    try {
      const docRef = doc(db, 'property_analytics', propertyId);
      await setDoc(
        docRef,
        {
          propertyId,
          propertyTitle: propertyTitle || propertyId,
          pageViews: increment(1),
          ...(isNewVisitor ? { uniqueVisitors: increment(1) } : {}),
          ...(device === 'mobile' ? { mobileViews: increment(1) } : { desktopViews: increment(1) }),
          lastVisitedAt: nowIso,
          dailyStats: {
            [todayKey]: {
              pageViews: increment(1),
              ...(isNewVisitor ? { visitors: increment(1) } : {}),
            },
          },
        },
        { merge: true }
      );
    } catch (err) {
      console.warn('Firestore analytics visit sync skipped (using local tracking):', err);
    }
  },

  /**
   * Tracks clicks on a resort card or high-intent CTA (WhatsApp, phone, website, GMB, maps).
   */
  async trackPropertyClick(
    propertyId: string,
    propertyTitle: string,
    actionType: ClickActionType = 'card_click'
  ): Promise<void> {
    if (!propertyId) return;

    const todayKey = getTodayKey();
    const nowIso = new Date().toISOString();
    const isCardClick = actionType === 'card_click';
    const isWhatsApp = actionType === 'whatsapp_inquiry';
    const isContactCta = !isCardClick && !isWhatsApp;

    // Update localStorage synchronously
    const localMap = readLocalAnalytics();
    const entry = ensureLocalEntry(localMap, propertyId, propertyTitle);
    entry.clicks += 1;
    if (isCardClick) entry.cardClicks += 1;
    if (isWhatsApp) entry.whatsappClicks += 1;
    if (isContactCta) entry.contactClicks += 1;
    entry.lastClickedAt = nowIso;

    const daily = ensureDailyStat(entry, todayKey);
    daily.clicks += 1;
    if (isWhatsApp) daily.whatsappClicks += 1;
    writeLocalAnalytics(localMap);

    // Sync atomically to Firestore
    try {
      const docRef = doc(db, 'property_analytics', propertyId);
      await setDoc(
        docRef,
        {
          propertyId,
          propertyTitle: propertyTitle || propertyId,
          clicks: increment(1),
          ...(isCardClick ? { cardClicks: increment(1) } : {}),
          ...(isWhatsApp ? { whatsappClicks: increment(1) } : {}),
          ...(isContactCta ? { contactClicks: increment(1) } : {}),
          lastClickedAt: nowIso,
          dailyStats: {
            [todayKey]: {
              clicks: increment(1),
              ...(isWhatsApp ? { whatsappClicks: increment(1) } : {}),
            },
          },
        },
        { merge: true }
      );
    } catch (err) {
      console.warn('Firestore analytics click sync skipped (using local tracking):', err);
    }
  },

  /**
   * Fetches all resort analytics from Firestore and merges with local fallback data.
   */
  async getAllAnalytics(): Promise<Record<string, PropertyAnalytics>> {
    const localMap = readLocalAnalytics();
    const merged: Record<string, PropertyAnalytics> = { ...localMap };

    try {
      const snapshot = await getDocs(analyticsRef);
      snapshot.forEach((docSnap) => {
        const data = docSnap.data() as Partial<PropertyAnalytics>;
        const id = docSnap.id;
        const local = merged[id];

        // Prefer Firestore metrics when present, taking max with local to avoid losing unsynced offline events
        merged[id] = {
          propertyId: id,
          propertyTitle: data.propertyTitle || local?.propertyTitle || id,
          clicks: Math.max(data.clicks || 0, local?.clicks || 0),
          cardClicks: Math.max(data.cardClicks || 0, local?.cardClicks || 0),
          pageViews: Math.max(data.pageViews || 0, local?.pageViews || 0),
          uniqueVisitors: Math.max(data.uniqueVisitors || 0, local?.uniqueVisitors || 0),
          whatsappClicks: Math.max(data.whatsappClicks || 0, local?.whatsappClicks || 0),
          contactClicks: Math.max(data.contactClicks || 0, local?.contactClicks || 0),
          mobileViews: Math.max(data.mobileViews || 0, local?.mobileViews || 0),
          desktopViews: Math.max(data.desktopViews || 0, local?.desktopViews || 0),
          lastVisitedAt: data.lastVisitedAt || local?.lastVisitedAt,
          lastClickedAt: data.lastClickedAt || local?.lastClickedAt,
          dailyStats: mergeDailyStats(data.dailyStats, local?.dailyStats),
        };
      });
    } catch (err) {
      console.warn('Using local analytics fallback due to Firestore read error:', err);
    }

    return merged;
  },

  /**
   * Clears analytics for a specific resort or all resorts.
   */
  async resetAnalytics(propertyId?: string): Promise<void> {
    if (propertyId) {
      const localMap = readLocalAnalytics();
      delete localMap[propertyId];
      writeLocalAnalytics(localMap);
      try {
        await deleteDoc(doc(db, 'property_analytics', propertyId));
      } catch (err) {
        console.warn('Could not delete Firestore analytics doc:', err);
      }
    } else {
      writeLocalAnalytics({});
      try {
        localStorage.removeItem(VISITED_RESORTS_KEY);
        const snapshot = await getDocs(analyticsRef);
        await Promise.all(snapshot.docs.map((d) => deleteDoc(d.ref)));
      } catch (err) {
        console.warn('Could not clear Firestore analytics collection:', err);
      }
    }
  },
};

function mergeDailyStats(
  remote?: Record<string, Partial<DailyStat>>,
  local?: Record<string, Partial<DailyStat>>
): Record<string, DailyStat> {
  const result: Record<string, DailyStat> = {};
  const keys = new Set([
    ...Object.keys(remote || {}),
    ...Object.keys(local || {}),
  ]);
  keys.forEach((k) => {
    const r = remote?.[k];
    const l = local?.[k];
    result[k] = {
      clicks: Math.max(r?.clicks || 0, l?.clicks || 0),
      visitors: Math.max(r?.visitors || 0, l?.visitors || 0),
      pageViews: Math.max(r?.pageViews || 0, l?.pageViews || 0),
      whatsappClicks: Math.max(r?.whatsappClicks || 0, l?.whatsappClicks || 0),
    };
  });
  return result;
}
