import { collection, doc, getDocs, getDoc, addDoc, updateDoc, deleteDoc, query, where } from 'firebase/firestore';
import { db } from '../firebase/config';
import { MOCK_PROPERTIES } from '../scripts/seed';
import { cleanLocation, normalizeSearchText, propertyMatchesQuery } from '../lib/location';

export interface Property {
  id?: string;
  title: string;
  location: string;
  description: string;
  price: number;
  amenities: string[];
  images: string[];
  availability: boolean;
  ownerId: string;
  createdAt: string;
  type?: string;
  rating?: number;
  
  // Extended resort requirements
  contactNumber?: string;
  mapsUrl?: string;
  isVerified?: boolean;
  isPureVeg?: boolean;
  isFeatured?: boolean;
  isHidden?: boolean;
  maxGuests?: number;
  bedrooms?: number;
  bathrooms?: number;
  checkInTime?: string;
  checkOutTime?: string;
  rules?: string[];
  foodType?: 'Veg' | 'Non-Veg' | 'Both';
  websiteLink?: string;
  googleMyBusiness?: string;
  instagramProfile?: string;
}

const LOCAL_STORAGE_KEY = 'staysearch_properties_local';

export function isPureVegProperty(property?: Property | null): boolean {
  if (!property) return false;
  if (property.isPureVeg === true) return true;
  if (property.foodType === 'Veg') return true;
  const title = (property.title || '').toLowerCase();
  if (title.includes('pearl') || title.includes('suvidha') || title.includes('sukoon')) return true;
  const desc = (property.description || '').toLowerCase();
  if (desc.includes('pure veg') || desc.includes('100% veg')) return true;
  if (property.amenities?.some(a => a.toLowerCase().includes('pure veg') || a.toLowerCase().includes('100% veg'))) return true;
  return false;
}

export function sanitizeProperty(item: Property): Property {
  if (item.location) {
    item.location = cleanLocation(item.location);
  }
  if (isPureVegProperty(item)) {
    item.isPureVeg = true;
    item.foodType = 'Veg';
  }
  return item;
}

function getLocalProperties(): Property[] {
  try {
    const data = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (data) {
      const parsed: Property[] = JSON.parse(data);
      if (parsed.length < MOCK_PROPERTIES.length) {
        localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(MOCK_PROPERTIES));
        return MOCK_PROPERTIES as Property[];
      }
      let updated = false;
      parsed.forEach(p => {
        const oldLoc = p.location;
        sanitizeProperty(p);
        if (oldLoc !== p.location) {
          updated = true;
        }
        if (p.isVerified === undefined) {
          const mockMatch = MOCK_PROPERTIES.find(m => m.id === p.id || m.title === p.title);
          if (mockMatch && (mockMatch as any).isVerified !== undefined) {
            p.isVerified = (mockMatch as any).isVerified;
            updated = true;
          }
        }
      });
      if (updated) {
        localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(parsed));
      }
      return parsed;
    }
  } catch (e) {
    console.error("Error reading properties from localStorage", e);
  }
  
  // Set initial mock data in localStorage if empty
  try {
    const cleanedMocks = MOCK_PROPERTIES.map(p => sanitizeProperty({ ...p } as Property));
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(cleanedMocks));
    return cleanedMocks;
  } catch (e) {
    console.error("Error saving mock properties to localStorage", e);
  }
  return MOCK_PROPERTIES as Property[];
}

function saveLocalProperties(props: Property[]) {
  try {
    const cleaned = props.map(p => sanitizeProperty({ ...p }));
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(cleaned));
  } catch (e) {
    console.error("Error writing properties to localStorage", e);
  }
}

const propertiesRef = collection(db, 'properties');

let cachedProperties: Property[] | null = null;
let lastFetchTime = 0;
const CACHE_DURATION = 2 * 60 * 1000; // 2 minutes in-memory cache duration

export const propertyService = {
  getLocalPropertiesSync(includeHidden: boolean = false): Property[] {
    const props = getLocalProperties();
    return includeHidden ? props : props.filter(p => !p.isHidden);
  },

  async getAllProperties(includeHidden: boolean = false): Promise<Property[]> {
    const now = Date.now();
    let result: Property[];
    if (cachedProperties && (now - lastFetchTime < CACHE_DURATION)) {
      result = cachedProperties;
    } else {
      try {
        const querySnapshot = await getDocs(propertiesRef);
        if (querySnapshot.empty) {
          result = getLocalProperties();
        } else {
          result = querySnapshot.docs.map(doc => {
            const data = doc.data() as Property;
            const item = { id: doc.id, ...data };
            return sanitizeProperty(item);
          });
          saveLocalProperties(result);
        }
      } catch (error) {
        console.warn("Using mock/local properties fallback due to Firestore error", error);
        result = getLocalProperties();
      }
      cachedProperties = result;
      lastFetchTime = now;
    }
    return includeHidden ? result : result.filter(p => !p.isHidden);
  },

  async getPropertyById(id: string): Promise<Property | null> {
    try {
      const docRef = doc(db, 'properties', id);
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
        const item = { id: docSnap.id, ...docSnap.data() } as Property;
        return sanitizeProperty(item);
      }
    } catch (err) {
      console.warn("Firestore error getPropertyById, checking local storage", err);
    }
    
    const localProps = getLocalProperties();
    const found = localProps.find(p => p.id === id || p.title.toLowerCase().replace(/\s+/g, '-') === id);
    return found ? sanitizeProperty(found) : null;
  },

  async getPropertiesByOwner(ownerId: string): Promise<Property[]> {
    try {
      const q = query(propertiesRef, where("ownerId", "==", ownerId));
      const querySnapshot = await getDocs(q);
      if (!querySnapshot.empty) {
        return querySnapshot.docs.map(doc => sanitizeProperty({ id: doc.id, ...doc.data() } as Property));
      }
    } catch (err) {
      console.warn("Fallback for getPropertiesByOwner", err);
    }
    const localProps = getLocalProperties();
    return localProps.filter(p => p.ownerId === ownerId).map(p => sanitizeProperty(p));
  },

  async addProperty(property: Omit<Property, 'id' | 'createdAt'>): Promise<string> {
    // Invalidate memory cache so next read fetches fresh data
    cachedProperties = null;

    const newProperty: Property = {
      ...property,
      location: cleanLocation(property.location),
      createdAt: new Date().toISOString()
    };
    
    // Add to Local Storage first for local reactivity
    const localProps = getLocalProperties();
    const tempId = 'local-' + Math.random().toString(36).substr(2, 9);
    const savedProperty = sanitizeProperty({ ...newProperty, id: tempId });
    localProps.push(savedProperty);
    saveLocalProperties(localProps);

    try {
      const docRef = await addDoc(propertiesRef, newProperty);
      // Replace temp ID with firestore ID in local storage
      const updatedLocal = getLocalProperties();
      const idx = updatedLocal.findIndex(p => p.id === tempId);
      if (idx !== -1) {
        updatedLocal[idx].id = docRef.id;
        saveLocalProperties(updatedLocal);
      }
      return docRef.id;
    } catch (error) {
      console.warn("Saved to local storage only due to Firestore write error", error);
      return tempId;
    }
  },

  async updateProperty(id: string, property: Partial<Property>): Promise<void> {
    // Invalidate memory cache so next read fetches fresh data
    cachedProperties = null;

    const sanitizedProperty: Partial<Property> = {
      ...property,
      ...(property.location ? { location: cleanLocation(property.location) } : {})
    };

    // Update local storage first
    const localProps = getLocalProperties();
    const idx = localProps.findIndex(p => p.id === id);
    if (idx !== -1) {
      localProps[idx] = sanitizeProperty({ ...localProps[idx], ...sanitizedProperty });
      saveLocalProperties(localProps);
    }

    try {
      const docRef = doc(db, 'properties', id);
      await updateDoc(docRef, sanitizedProperty);
    } catch (error) {
      console.warn("Updated local storage only due to Firestore write error", error);
    }
  },

  async deleteProperty(id: string): Promise<void> {
    // Invalidate memory cache so next read fetches fresh data
    cachedProperties = null;

    // Delete from local storage first
    const localProps = getLocalProperties();
    const filtered = localProps.filter(p => p.id !== id);
    saveLocalProperties(filtered);

    try {
      const docRef = doc(db, 'properties', id);
      await deleteDoc(docRef);
    } catch (error) {
      console.warn("Deleted from local storage only due to Firestore write error", error);
    }
  },

  async togglePropertyVisibility(id: string, isHidden: boolean): Promise<void> {
    await this.updateProperty(id, { isHidden });
  },

  async bulkToggleVisibilityByLocation(targetLocation: string, isHidden: boolean): Promise<number> {
    cachedProperties = null;
    const normTarget = normalizeSearchText(targetLocation);
    
    const localProps = getLocalProperties();
    let updatedCount = 0;
    const updatedProps = localProps.map(p => {
      const normLoc = normalizeSearchText(p.location);
      if (normLoc.includes(normTarget) || propertyMatchesQuery(p, targetLocation)) {
        updatedCount++;
        return { ...p, isHidden };
      }
      return p;
    });
    saveLocalProperties(updatedProps);

    try {
      const querySnapshot = await getDocs(propertiesRef);
      const updatePromises = querySnapshot.docs
        .filter(docSnap => {
          const data = docSnap.data();
          const normLoc = normalizeSearchText(data.location || '');
          return normLoc.includes(normTarget) || propertyMatchesQuery(data as Property, targetLocation);
        })
        .map(docSnap => updateDoc(doc(db, 'properties', docSnap.id), { isHidden }));
      await Promise.all(updatePromises);
    } catch (error) {
      console.warn("Updated local storage only during bulk operation due to Firestore error", error);
    }

    return updatedCount;
  }
};
