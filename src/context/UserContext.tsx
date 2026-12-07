import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { useAuth } from './AuthContext';
import { bookingService, Booking } from '../services/bookingService';
import { authService } from '../services/authService';
import { Property } from '../services/propertyService';

export interface FavoriteProperty {
  id: string | number;
  name: string;
  image: string;
  location: string;
  price: number;
  type: string;
  rating?: number;
}

interface UserContextType {
  favorites: FavoriteProperty[];
  bookings: Booking[];
  compareList: Property[];
  loadingData: boolean;
  toggleFavorite: (property: FavoriteProperty) => Promise<void>;
  isFavorite: (propertyId: string | number) => boolean;
  toggleCompare: (property: Property) => void;
  isComparing: (propertyId: string | number) => boolean;
  clearCompare: () => void;
  fetchUserBookings: () => Promise<void>;
}

const UserContext = createContext<UserContextType | undefined>(undefined);

const GUEST_FAVORITES_KEY = 'staysearch_guest_favorites';

function readGuestFavorites(): FavoriteProperty[] {
  try {
    const raw = localStorage.getItem(GUEST_FAVORITES_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function writeGuestFavorites(list: FavoriteProperty[]) {
  try {
    localStorage.setItem(GUEST_FAVORITES_KEY, JSON.stringify(list));
  } catch {
    // ignore storage quota errors
  }
}

export function UserProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [favorites, setFavorites] = useState<FavoriteProperty[]>(() => readGuestFavorites());
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [compareList, setCompareList] = useState<Property[]>([]);
  const [loadingData, setLoadingData] = useState(true);

  const loadUserData = async () => {
    if (user && user.uid) {
      setLoadingData(true);
      try {
        const userFavorites = await authService.getFavorites(user.uid);
        const guestFavorites = readGuestFavorites();
        if (guestFavorites.length > 0) {
          const merged = [...userFavorites];
          guestFavorites.forEach((gf) => {
            if (!merged.some((uf) => uf.id === gf.id)) merged.push(gf);
          });
          setFavorites(merged);
          await authService.updateFavorites(user.uid, merged);
          writeGuestFavorites([]);
        } else {
          setFavorites(userFavorites);
        }
        
        const userBookings = await bookingService.getBookingsByUser(user.uid);
        setBookings(userBookings);
      } catch (error) {
        console.error("Error loading user data:", error);
      } finally {
        setLoadingData(false);
      }
    } else {
      setFavorites(readGuestFavorites());
      setBookings([]);
      setLoadingData(false);
    }
  };

  useEffect(() => {
    loadUserData();
  }, [user]);

  const toggleFavorite = async (property: FavoriteProperty) => {
    const updatedFavorites = favorites.some(fav => fav.id === property.id)
      ? favorites.filter(fav => fav.id !== property.id)
      : [...favorites, property];

    setFavorites(updatedFavorites);

    if (user && user.uid) {
      try {
        await authService.updateFavorites(user.uid, updatedFavorites);
      } catch (e) {
        console.error("Failed to update favorites", e);
      }
    } else {
      writeGuestFavorites(updatedFavorites);
    }
  };

  const isFavorite = (propertyId: string | number) => {
    return favorites.some(fav => fav.id === propertyId);
  };

  const toggleCompare = (property: Property) => {
    if (!property.id) return;
    setCompareList(prev => {
      const exists = prev.some(item => item.id === property.id);
      if (exists) {
        return prev.filter(item => item.id !== property.id);
      } else {
        if (prev.length >= 3) {
          alert("You can compare a maximum of 3 properties at a time.");
          return prev;
        }
        return [...prev, property];
      }
    });
  };

  const isComparing = (propertyId: string | number) => {
    return compareList.some(item => item.id === propertyId);
  };

  const clearCompare = () => {
    setCompareList([]);
  };

  return (
    <UserContext.Provider value={{ 
      favorites, 
      bookings, 
      compareList,
      loadingData, 
      toggleFavorite, 
      isFavorite, 
      toggleCompare, 
      isComparing, 
      clearCompare,
      fetchUserBookings: loadUserData 
    }}>
      {children}
    </UserContext.Provider>
  );
}

export function useUser() {
  const context = useContext(UserContext);
  if (context === undefined) {
    throw new Error('useUser must be used within a UserProvider');
  }
  return context;
}
