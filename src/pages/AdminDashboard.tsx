import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { 
  ShieldAlert, Users, Home, Calendar, Plus, Database, X as XIcon, 
  Star, MapPin, Phone, Clock, Utensils, Heart, Sparkles, Check, 
  Trash2, Edit3, CheckCircle, AlertTriangle, Eye, EyeOff, Search, Layers, ShieldCheck,
  Upload, Key, RefreshCw, Globe, Instagram, BarChart3, MousePointerClick
} from 'lucide-react';
import { propertyService, Property } from '../services/propertyService';
import { bookingService, Booking } from '../services/bookingService';
import { analyticsService, PropertyAnalytics } from '../services/analyticsService';
import ResortAnalyticsPanel from '../components/admin/ResortAnalyticsPanel';
import { seedDatabase } from '../scripts/seed';
import { storage } from '../firebase/config';
import { ref, uploadBytesResumable, getDownloadURL } from 'firebase/storage';
import { cleanLocation, propertyMatchesQuery } from '../lib/location';
import { formatRating } from '../lib/utils';
import SEO from '../components/SEO';

const AVAILABLE_AMENITIES = [
  'Free WiFi', 'Swimming Pool', 'AC', 'Parking', 'Restaurant', 
  'Room Service', 'Spa', 'Gym', 'Beach Access', 'Near Beach',
  'Pet Friendly', 'Bar', 'Kitchen', 'TV', 'Lawn & Garden',
  'Indoor Games', 'Cottages', 'Kids Area', 'Barbecue', 
  'Couple Friendly', 'Modern Rooms', 'Breakfast'
];

export default function AdminDashboard({ isPradeep = false }: { isPradeep?: boolean }) {
  const { user, userRole, loading } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<'overview' | 'analytics' | 'properties' | 'bookings'>('overview');
  
  const [properties, setProperties] = useState<Property[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [analyticsMap, setAnalyticsMap] = useState<Record<string, PropertyAnalytics>>({});
  const [analyticsLoading, setAnalyticsLoading] = useState<boolean>(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [visibilityFilter, setVisibilityFilter] = useState<'all' | 'visible' | 'hidden'>('all');
  const [bulkLocation, setBulkLocation] = useState<string>('');
  const [isBulkUpdating, setIsBulkUpdating] = useState<boolean>(false);

  // Password Lock state
  const [isAdminAuthenticated, setIsAdminAuthenticated] = useState<boolean>(() => {
    const key = isPradeep ? 'staysearch_pradeep_authenticated' : 'staysearch_admin_authenticated';
    return localStorage.getItem(key) === 'true';
  });
  const [passwordInput, setPasswordInput] = useState('');
  const [showAdminPassword, setShowAdminPassword] = useState(false);
  const [loginError, setLoginError] = useState('');

  // Modal & Form State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingPropertyId, setEditingPropertyId] = useState<string | null>(null);
  
  // Expanded form data for resort requirements
  const [formData, setFormData] = useState({
    title: '',
    location: '',
    description: '',
    price: 0,
    amenities: [] as string[],
    images: ['', '', '', ''], // 4 slots for images
    type: 'Resort',
    rating: '' as number | string,
    contactNumber: '919987091858',
    mapsUrl: '',
    isVerified: true,
    isFeatured: false,
    isHidden: false,
    maxGuests: 4,
    bedrooms: 2,
    bathrooms: 2,
    checkInTime: '12:00 PM',
    checkOutTime: '10:00 AM',
    foodType: 'Both' as 'Veg' | 'Non-Veg' | 'Both',
    rulesInput: '', // comma-separated house rules
    websiteLink: '',
    googleMyBusiness: '',
    instagramProfile: ''
  });
  
  const [isUploading, setIsUploading] = useState(false);

  // Image Upload State
  const [uploadMethod, setUploadMethod] = useState<'base64' | 'firebase' | 'imgbb'>(() => {
    const saved = localStorage.getItem('staysearch_upload_method');
    return (saved as 'base64' | 'firebase' | 'imgbb') || 'base64';
  });
  const [imgbbApiKey, setImgbbApiKey] = useState<string>(() => {
    return localStorage.getItem('staysearch_imgbb_api_key') || import.meta.env.VITE_IMGBB_API_KEY || '';
  });
  const [uploadProgress, setUploadProgress] = useState<number[]>([0, 0, 0, 0]);
  const [uploadingIndex, setUploadingIndex] = useState<number | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  
  const [customAmenityInput, setCustomAmenityInput] = useState('');

  const handleAddCustomAmenity = () => {
    const trimmed = customAmenityInput.trim();
    if (trimmed && !formData.amenities.includes(trimmed)) {
      setFormData(prev => ({
        ...prev,
        amenities: [...prev.amenities, trimmed]
      }));
      setCustomAmenityInput('');
    }
  };


  const saveUploadMethod = (method: 'base64' | 'firebase' | 'imgbb') => {
    setUploadMethod(method);
    localStorage.setItem('staysearch_upload_method', method);
  };

  const saveImgbbApiKey = (key: string) => {
    setImgbbApiKey(key);
    localStorage.setItem('staysearch_imgbb_api_key', key);
  };

  const compressImageBlob = (file: File): Promise<Blob> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = (event) => {
        const img = new Image();
        img.src = event.target?.result as string;
        img.onload = () => {
          const canvas = document.createElement('canvas');
          const MAX_WIDTH = 900;
          const MAX_HEIGHT = 675;
          let width = img.width;
          let height = img.height;

          if (width > height) {
            if (width > MAX_WIDTH) {
              height *= MAX_WIDTH / width;
              width = MAX_WIDTH;
            }
          } else {
            if (height > MAX_HEIGHT) {
              width *= MAX_HEIGHT / height;
              height = MAX_HEIGHT;
            }
          }

          canvas.width = Math.round(width);
          canvas.height = Math.round(height);
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            reject(new Error("Failed to initialize canvas context"));
            return;
          }
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          canvas.toBlob(
            (blob) => {
              if (blob) {
                resolve(blob);
              } else {
                reject(new Error("Failed to compress image"));
              }
            },
            'image/jpeg',
            0.62
          );
        };
        img.onerror = (err) => reject(err);
      };
      reader.onerror = (err) => reject(err);
    });
  };

  const compressAndConvertToBase64 = async (file: File): Promise<string> => {
    const blob = await compressImageBlob(file);
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result as string);
      reader.onerror = (err) => reject(err);
      reader.readAsDataURL(blob);
    });
  };

  const compressUploadFile = async (file: File): Promise<File> => {
    try {
      const blob = await compressImageBlob(file);
      const baseName = file.name.replace(/\.[^.]+$/, '');
      return new File([blob], `${baseName}.jpg`, { type: 'image/jpeg' });
    } catch {
      return file;
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>, index: number) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingIndex(index);
    setUploadError(null);
    setUploadProgress(prev => {
      const next = [...prev];
      next[index] = 0;
      return next;
    });

    try {
      let downloadURL = '';
      if (uploadMethod === 'base64') {
        // 1. Client-side Base64 Image Compression
        setUploadProgress(prev => {
          const next = [...prev];
          next[index] = 40;
          return next;
        });
        downloadURL = await compressAndConvertToBase64(file);
        setUploadProgress(prev => {
          const next = [...prev];
          next[index] = 100;
          return next;
        });
      } else if (uploadMethod === 'firebase') {
        // 2. Firebase Storage upload (pre-compressed JPEG)
        const compressedFile = await compressUploadFile(file);
        try {
          const fileName = `property_${Date.now()}_${index}.jpg`;
          const storageRef = ref(storage, `properties/${fileName}`);
          const uploadTask = uploadBytesResumable(storageRef, compressedFile);

          await new Promise<void>((resolve, reject) => {
            uploadTask.on('state_changed',
              (snapshot) => {
                const progress = Math.round((snapshot.bytesTransferred / snapshot.totalBytes) * 100);
                setUploadProgress(prev => {
                  const next = [...prev];
                  next[index] = progress;
                  return next;
                });
              },
              (error) => {
                reject(error);
              },
              async () => {
                try {
                  downloadURL = await getDownloadURL(uploadTask.snapshot.ref);
                  resolve();
                } catch (err) {
                  reject(err);
                }
              }
            );
          });
        } catch (firebaseErr: any) {
          console.error("Firebase upload failed, trying fallback to ImgBB if configured", firebaseErr);
          // If we have an ImgBB key, we can auto fallback, else throw
          if (imgbbApiKey.trim()) {
            setUploadError("Firebase Storage failed (CORS / Rule block). Attempting ImgBB fallback...");
            downloadURL = await uploadToImgBB(compressedFile, index);
          } else {
            throw new Error(`Firebase Storage upload failed due to CORS policies or missing permissions. Please set up Firebase Storage CORS / rules or use the free ImgBB API instead.`);
          }
        }
      } else {
        // 3. ImgBB Upload (pre-compressed JPEG)
        if (!imgbbApiKey.trim()) {
          throw new Error("Please enter your ImgBB API key to upload images, or select Firebase Storage.");
        }
        const compressedFile = await compressUploadFile(file);
        downloadURL = await uploadToImgBB(compressedFile, index);
      }

      if (downloadURL) {
        setFormData(prev => {
          const newImgs = [...prev.images];
          newImgs[index] = downloadURL;
          return { ...prev, images: newImgs };
        });
        setUploadProgress(prev => {
          const next = [...prev];
          next[index] = 100;
          return next;
        });
      }
    } catch (err: any) {
      console.error("File upload failed", err);
      setUploadError(err.message || "Upload failed. Please try again.");
    } finally {
      setUploadingIndex(null);
    }
  };

  const uploadToImgBB = (file: File, index: number): Promise<string> => {
    return new Promise((resolve, reject) => {
      const formData = new FormData();
      formData.append('image', file);

      const xhr = new XMLHttpRequest();
      xhr.open('POST', `https://api.imgbb.com/1/upload?key=${imgbbApiKey.trim()}`, true);

      xhr.upload.onprogress = (event) => {
        if (event.lengthComputable) {
          const progress = Math.round((event.loaded / event.total) * 100);
          setUploadProgress(prev => {
            const next = [...prev];
            next[index] = progress;
            return next;
          });
        }
      };

      xhr.onload = () => {
        if (xhr.status === 200) {
          try {
            const response = JSON.parse(xhr.responseText);
            if (response.success && response.data && response.data.url) {
              resolve(response.data.url);
            } else {
              reject(new Error(response.error?.message || 'ImgBB upload response failed'));
            }
          } catch (e) {
            reject(new Error('Invalid response format from ImgBB'));
          }
        } else {
          reject(new Error(`ImgBB responded with status ${xhr.status}`));
        }
      };

      xhr.onerror = () => reject(new Error('Network error during ImgBB upload'));
      xhr.send(formData);
    });
  };

  useEffect(() => {
    if (!loading && isAdminAuthenticated) {
      loadData();
    }
  }, [user, userRole, loading, navigate, isAdminAuthenticated]);

  const loadData = async () => {
    try {
      setAnalyticsLoading(true);
      const [p, b, a] = await Promise.all([
        propertyService.getAllProperties(true),
        bookingService.getAllBookings(),
        analyticsService.getAllAnalytics(),
      ]);
      setProperties(p);
      setBookings(b);
      setAnalyticsMap(a);
    } catch (e) {
      console.error("Failed to load admin data", e);
    } finally {
      setAnalyticsLoading(false);
    }
  };

  const refreshAnalytics = async () => {
    try {
      setAnalyticsLoading(true);
      const a = await analyticsService.getAllAnalytics();
      setAnalyticsMap(a);
    } catch (e) {
      console.error("Failed to refresh analytics", e);
    } finally {
      setAnalyticsLoading(false);
    }
  };

  const handleResetPropertyStats = async (propertyId: string, title: string) => {
    if (window.confirm(`Reset all recorded clicks and visitor stats for "${title}"?`)) {
      await analyticsService.resetAnalytics(propertyId);
      await refreshAnalytics();
    }
  };

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    const correctPassword = isPradeep ? 'pradeep@123' : 'admin@123';
    if (passwordInput === correctPassword) {
      setIsAdminAuthenticated(true);
      const key = isPradeep ? 'staysearch_pradeep_authenticated' : 'staysearch_admin_authenticated';
      localStorage.setItem(key, 'true');
      setLoginError('');
    } else {
      setLoginError(isPradeep ? 'Invalid Manager Password' : 'Invalid Administrator Password');
    }
  };

  const handleLogout = () => {
    setIsAdminAuthenticated(false);
    const key = isPradeep ? 'staysearch_pradeep_authenticated' : 'staysearch_admin_authenticated';
    localStorage.removeItem(key);
    setPasswordInput('');
  };



  const handleOpenModal = (property?: Property) => {
    setIsUploading(false);
    if (property) {
      setEditingPropertyId(property.id || null);
      
      // Ensure images array has 4 items
      const imgs = [...(property.images || [])];
      while (imgs.length < 4) {
        imgs.push('');
      }

      setFormData({
        title: property.title,
        location: cleanLocation(property.location),
        description: property.description,
        price: property.price,
        amenities: property.amenities || [],
        images: imgs.slice(0, 4),
        type: property.type || 'Resort',
        rating: property.rating !== undefined ? property.rating : '',
        contactNumber: property.contactNumber || '919987091858',
        mapsUrl: property.mapsUrl || '',
        isVerified: property.isVerified === true,
        isPureVeg: !!property.isPureVeg,
        isFeatured: !!property.isFeatured,
        isHidden: !!property.isHidden,
        maxGuests: property.maxGuests || 4,
        bedrooms: property.bedrooms || 2,
        bathrooms: property.bathrooms || 2,
        checkInTime: property.checkInTime || '12:00 PM',
        checkOutTime: property.checkOutTime || '10:00 AM',
        foodType: property.foodType || 'Both',
        rulesInput: property.rules ? property.rules.join(', ') : '',
        websiteLink: property.websiteLink || '',
        googleMyBusiness: property.googleMyBusiness || '',
        instagramProfile: property.instagramProfile || ''
      });
    } else {
      setEditingPropertyId(null);
      setFormData({
        title: '',
        location: '',
        description: '',
        price: 0,
        amenities: [],
        images: ['', '', '', ''],
        type: 'Resort',
        rating: '',
        contactNumber: '919987091858',
        mapsUrl: '',
        isVerified: true,
        isPureVeg: false,
        isFeatured: false,
        isHidden: false,
        maxGuests: 4,
        bedrooms: 2,
        bathrooms: 2,
        checkInTime: '12:00 PM',
        checkOutTime: '10:00 AM',
        foodType: 'Both',
        rulesInput: '',
        websiteLink: '',
        googleMyBusiness: '',
        instagramProfile: ''
      });
    }
    setIsModalOpen(true);
  };

  const handleSaveProperty = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsUploading(true);

    try {
      const activeImages = formData.images.map(url => url.trim()).filter(Boolean);
      const rules = formData.rulesInput.split(',').map(s => s.trim()).filter(Boolean);

      const newPropData = {
        title: formData.title.trim(),
        location: cleanLocation(formData.location),
        description: formData.description.trim(),
        price: Number(formData.price),
        amenities: formData.amenities,
        images: activeImages.length > 0 ? activeImages : ['https://images.unsplash.com/photo-1566073771259-6a8506099945?q=80&w=1200&auto=format&fit=crop'],
        type: formData.type,
        ...(formData.rating !== '' && !isNaN(Number(formData.rating)) ? { rating: Number(formData.rating) } : {}),
        contactNumber: formData.contactNumber,
        mapsUrl: formData.mapsUrl,
        isVerified: formData.isVerified,
        isPureVeg: formData.isPureVeg,
        isFeatured: formData.isFeatured,
        isHidden: formData.isHidden,
        maxGuests: Number(formData.maxGuests),
        bedrooms: Number(formData.bedrooms),
        bathrooms: Number(formData.bathrooms),
        checkInTime: formData.checkInTime,
        checkOutTime: formData.checkOutTime,
        foodType: formData.foodType,
        rules: rules,
        availability: true,
        ownerId: isPradeep ? 'pradeep' : (user?.uid || 'admin'),
        websiteLink: formData.websiteLink,
        googleMyBusiness: formData.googleMyBusiness,
        instagramProfile: formData.instagramProfile
      };

      if (editingPropertyId) {
        await propertyService.updateProperty(editingPropertyId, newPropData);
      } else {
        await propertyService.addProperty(newPropData);
      }
      setIsModalOpen(false);
      loadData();
    } catch (error) {
      console.error("Error saving property", error);
      alert("Failed to save property. See console for details.");
    } finally {
      setIsUploading(false);
    }
  };

  const handleToggleVisibility = async (id: string, currentIsHidden: boolean) => {
    try {
      await propertyService.togglePropertyVisibility(id, !currentIsHidden);
      loadData();
    } catch (e) {
      console.error("Failed to toggle property visibility", e);
    }
  };

  const handleBulkVisibility = async (hide: boolean) => {
    if (!bulkLocation) return;
    const actionText = hide ? "HIDE" : "UNHIDE";
    const matchingCount = displayProperties.filter(p => 
      propertyMatchesQuery(p, bulkLocation)
    ).length;

    if (window.confirm(`Are you sure you want to ${actionText} all ${matchingCount} resort(s) in "${bulkLocation}"?`)) {
      setIsBulkUpdating(true);
      try {
        const updatedCount = await propertyService.bulkToggleVisibilityByLocation(bulkLocation, hide);
        alert(`Successfully ${hide ? 'hidden' : 'unhidden'} ${updatedCount} resort(s) matching "${bulkLocation}"!`);
        loadData();
      } catch (e) {
        console.error("Bulk visibility error", e);
        alert("Failed to perform bulk operation. See console for details.");
      } finally {
        setIsBulkUpdating(false);
      }
    }
  };

  const handleDeleteProperty = async (id: string) => {
    if (window.confirm("Are you sure you want to delete this property?")) {
      try {
        await propertyService.deleteProperty(id);
        loadData();
      } catch (e) {
        console.error("Failed to delete", e);
      }
    }
  };

  const handleUpdateBookingStatus = async (id: string, status: 'completed' | 'cancelled') => {
    try {
      await bookingService.updateBookingStatus(id, status);
      loadData();
    } catch (e) {
      console.error("Failed to update status", e);
    }
  };

  const displayProperties = isPradeep 
    ? properties.filter(p => p.ownerId === 'pradeep')
    : properties;

  const displayBookings = isPradeep
    ? bookings.filter(b => {
        const prop = properties.find(p => p.id === b.propertyId);
        return prop?.ownerId === 'pradeep';
      })
    : bookings;

  const hiddenProperties = displayProperties.filter(p => !!p.isHidden);
  const visibleProperties = displayProperties.filter(p => !p.isHidden);

  const filteredProperties = displayProperties.filter(p => {
    const matchesSearch = propertyMatchesQuery(p, searchTerm);

    if (!matchesSearch) return false;
    if (visibilityFilter === 'visible') return !p.isHidden;
    if (visibilityFilter === 'hidden') return !!p.isHidden;
    return true;
  });

  const uniqueLocations: string[] = Array.from(
    new Set<string>(
      displayProperties
        .flatMap(p => cleanLocation(p.location || '').split(',').map(s => s.trim()))
        .filter((b): b is string => Boolean(b) && b.length > 2)
    )
  ).sort();

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center text-[#222222] bg-[#fafafa]">
        <div className="w-12 h-12 border-4 border-[#FF385C] border-t-transparent rounded-full animate-spin mb-4"></div>
        <p className="text-[#222222]/70 text-sm font-bold uppercase tracking-widest">Loading StaySearch Portal...</p>
      </div>
    );
  }

  if (!isAdminAuthenticated) {
    return (
      <>
        <SEO
          title={isPradeep ? "Manager Portal (Pradeep) | StaySearch" : "Admin Dashboard | StaySearch Portal"}
          description={isPradeep ? "Manage your uploaded resorts and homestays on StaySearch." : "Manage bookings, properties, and payouts on StaySearch."}
          keywords={isPradeep ? "staysearch manager, pradeep portal, staysearch admin" : "staysearch dashboard, resort manager portal, staysearch admin"}
          canonical="https://staysearch.in/admin"
          robots="noindex, nofollow"
        />
        <div className="min-h-screen pt-36 pb-16 bg-[#fafafa] relative overflow-hidden flex flex-col items-center justify-center">
        {/* Glow Effects */}
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[400px] h-[400px] hidden" />
        
        <div className="max-w-md w-full mx-auto px-4 relative z-10 animate-fadeIn">
          <div className="bg-white border border-gray-200 shadow-md p-8 rounded-[2.5rem] shadow-2xl space-y-6">
            <div className="text-center">
              <img 
                src="/logostay.jpg" 
                alt="StaySearch Logo" 
                className="w-16 h-16 rounded-2xl object-contain mx-auto mb-4 shadow-lg shadow-[#FF385C]/20 border border-gray-200 bg-white p-1" 
              />
              <h2 className="text-2xl font-black text-[#222222]">{isPradeep ? "Manager Access" : "Administrator Access"}</h2>
              <p className="text-[#222222]/50 text-xs mt-1 uppercase tracking-widest font-bold">
                {isPradeep ? "Pradeep's Verification Portal" : "StaySearch Verification Portal"}
              </p>
            </div>

            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-[10px] font-bold text-[#222222]/50 uppercase tracking-widest mb-2">Password</label>
                <div className="relative">
                  <input 
                    type={showAdminPassword ? 'text' : 'password'} 
                    required 
                    placeholder="Enter administrator password" 
                    value={passwordInput} 
                    onChange={e => setPasswordInput(e.target.value)} 
                    className="w-full bg-white border border-gray-300 rounded-xl pl-4 pr-10 py-3.5 text-sm text-gray-800 placeholder-gray-400 focus:outline-none focus:border-[#FF385C] transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setShowAdminPassword(!showAdminPassword)}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-[#222222]/40 hover:text-[#222222]/85 transition-colors cursor-pointer"
                  >
                    {showAdminPassword ? (
                      <EyeOff className="h-4 h-4" />
                    ) : (
                      <Eye className="h-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              {loginError && (
                <div className="flex items-center gap-2 text-xs text-red-400 bg-red-500/10 border border-red-500/20 px-4 py-3 rounded-xl">
                  <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                  <span>{loginError}</span>
                </div>
              )}

              <button 
                type="submit" 
                className="w-full bg-[#FF385C] hover:bg-[#E61E4D] text-white py-3.5 rounded-xl font-bold uppercase tracking-widest text-xs transition-colors cursor-pointer shadow-lg shadow-[#FF385C]/20"
              >
                Authenticate
              </button>
            </form>
          </div>
        </div>
      </div>
      </>
    );
  }

  return (
    <>
      <SEO
        title={isPradeep ? "Manager Portal (Pradeep) | StaySearch" : "Admin Dashboard | StaySearch Portal"}
        description={isPradeep ? "Manage your uploaded resorts and homestays on StaySearch." : "Manage bookings, properties, and payouts on StaySearch."}
        keywords={isPradeep ? "staysearch manager, pradeep portal, staysearch admin" : "staysearch dashboard, resort manager portal, staysearch admin"}
        canonical="https://staysearch.in/admin"
        robots="noindex, nofollow"
      />
      <div className="pt-24 md:pt-32 min-h-screen relative overflow-hidden pb-20 bg-[#fafafa]">
        {/* Glow Effects */}
        <div className="absolute top-0 right-0 w-[500px] h-[500px] hidden" />
        <div className="absolute bottom-0 left-0 w-[400px] h-[400px] hidden" />
        
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          
          {/* Header Banner */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-5 mb-6 md:mb-10 p-5 sm:p-8 bg-white border border-gray-200 shadow-sm rounded-3xl">
            <div className="flex items-center gap-3.5 sm:gap-4">
              <img 
                src="/logostay.jpg" 
                alt="StaySearch Logo" 
                className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl object-contain shadow-md border border-gray-200 bg-white p-1 shrink-0" 
              />
              <div className="min-w-0">
                <h1 className="text-xl sm:text-3xl font-extrabold tracking-tight text-[#222222] flex items-center gap-2 flex-wrap">
                  {isPradeep ? "Manager Portal" : "Admin Portal"}
                  <span className="text-[10px] sm:text-xs bg-[#FF385C]/10 text-[#FF385C] border border-[#FF385C]/25 px-2.5 py-0.5 rounded-full font-bold uppercase tracking-widest">
                    {isPradeep ? "Pradeep's Stays" : "Verified Stays Manager"}
                  </span>
                </h1>
                <p className="text-[#222222]/50 text-[11px] sm:text-xs mt-1 uppercase tracking-widest font-bold truncate">
                  {isPradeep ? "Manage your uploaded resorts & homestays" : "Manage resorts, traffic analytics & bookings"}
                </p>
              </div>
            </div>
            <div className="flex gap-2.5 sm:gap-3 flex-wrap">
              {!isPradeep && (
                <button 
                  onClick={async () => {
                    if (window.confirm("This will clean the current local storage listings and re-seed the default verified resorts. Proceed?")) {
                      await seedDatabase();
                      // Clear local storage for properties to force refresh from mock database
                      localStorage.removeItem('staysearch_properties_local');
                      loadData();
                    }
                  }}
                  className="bg-gray-50 border border-gray-200 hover:bg-gray-100 text-[#222222] px-3.5 sm:px-5 py-2.5 sm:py-3 rounded-xl text-[11px] font-bold uppercase tracking-wider flex items-center gap-1.5 transition-all cursor-pointer shadow-xs"
                >
                  <Database className="w-4 h-4 text-[#FF385C]" /> <span className="hidden sm:inline">Reset &amp; Seed defaults</span><span className="sm:hidden">Seed</span>
                </button>
              )}
              <button 
                onClick={() => handleOpenModal()}
                className="bg-[#FF385C] hover:bg-[#E61E4D] text-white px-4 sm:px-5 py-2.5 sm:py-3 rounded-xl text-[11px] font-bold uppercase tracking-wider flex items-center gap-1.5 transition-all cursor-pointer shadow-md shadow-[#FF385C]/20 flex-grow sm:flex-grow-0 justify-center"
              >
                <Plus className="w-4 h-4" /> Add Resort
              </button>
              <button 
                onClick={handleLogout}
                className="bg-red-50 border border-red-200 hover:bg-red-100 hover:border-red-300 text-red-600 px-3.5 sm:px-5 py-2.5 sm:py-3 rounded-xl text-[11px] font-bold uppercase tracking-wider flex items-center gap-1.5 transition-all cursor-pointer shadow-xs"
              >
                <XIcon className="w-4 h-4" /> <span className="hidden sm:inline">Log Out</span><span className="sm:hidden">Exit</span>
              </button>
            </div>
          </div>

          <div className="flex flex-col lg:flex-row gap-6 lg:gap-8">
            {/* Sidebar Navigation (Horizontal scrollable pill bar on mobile, sidebar on desktop) */}
            <div className="w-full lg:w-64 flex-shrink-0">
              <div className="bg-white border border-gray-200 rounded-2xl p-2 sm:p-4 shadow-sm flex lg:flex-col gap-1.5 sm:gap-2 overflow-x-auto scrollbar-none">
                <p className="hidden lg:block text-[10px] font-bold text-[#222222]/40 uppercase tracking-widest px-4 py-2 border-b border-gray-100 mb-1">Navigation</p>
                
                <button onClick={() => setActiveTab('overview')} className={`shrink-0 lg:w-full flex items-center gap-2.5 px-3.5 sm:px-4 py-2.5 sm:py-3.5 rounded-xl font-bold uppercase tracking-wider text-[11px] transition-all cursor-pointer ${activeTab === 'overview' ? 'text-[#FF385C] bg-rose-50/70 border border-rose-200' : 'text-[#222222]/70 hover:bg-gray-50 hover:text-[#222222]'}`}>
                  <Layers className={`w-4 h-4 ${activeTab === 'overview' ? 'text-[#FF385C]' : 'text-[#222222]/40'}`} /> Overview
                </button>
                <button onClick={() => setActiveTab('analytics')} className={`shrink-0 lg:w-full flex items-center gap-2.5 px-3.5 sm:px-4 py-2.5 sm:py-3.5 rounded-xl font-bold uppercase tracking-wider text-[11px] transition-all cursor-pointer ${activeTab === 'analytics' ? 'text-[#FF385C] bg-rose-50/70 border border-rose-200' : 'text-[#222222]/70 hover:bg-gray-50 hover:text-[#222222]'}`}>
                  <BarChart3 className={`w-4 h-4 ${activeTab === 'analytics' ? 'text-[#FF385C]' : 'text-[#222222]/40'}`} /> Resort Analytics
                </button>
                <button onClick={() => setActiveTab('properties')} className={`shrink-0 lg:w-full flex items-center gap-2.5 px-3.5 sm:px-4 py-2.5 sm:py-3.5 rounded-xl font-bold uppercase tracking-wider text-[11px] transition-all cursor-pointer ${activeTab === 'properties' ? 'text-[#FF385C] bg-rose-50/70 border border-rose-200' : 'text-[#222222]/70 hover:bg-gray-50 hover:text-[#222222]'}`}>
                  <Home className={`w-4 h-4 ${activeTab === 'properties' ? 'text-[#FF385C]' : 'text-[#222222]/40'}`} /> Resorts &amp; Stays
                </button>
                <button onClick={() => setActiveTab('bookings')} className={`shrink-0 lg:w-full flex items-center gap-2.5 px-3.5 sm:px-4 py-2.5 sm:py-3.5 rounded-xl font-bold uppercase tracking-wider text-[11px] transition-all cursor-pointer ${activeTab === 'bookings' ? 'text-[#FF385C] bg-rose-50/70 border border-rose-200' : 'text-[#222222]/70 hover:bg-gray-50 hover:text-[#222222]'}`}>
                  <Calendar className={`w-4 h-4 ${activeTab === 'bookings' ? 'text-[#FF385C]' : 'text-[#222222]/40'}`} /> Booking Orders
                </button>
              </div>
            </div>

            {/* Main Content Area */}
            <div className="flex-grow min-w-0">
              <div className="bg-white border border-gray-200 rounded-3xl p-4 sm:p-6 md:p-8 shadow-sm min-h-[500px]">
                
                {/* 1. Overview Tab */}
                {activeTab === 'overview' && (
                  <div className="space-y-6 sm:space-y-8 animate-fadeIn">
                    <div>
                      <h2 className="text-xl sm:text-2xl font-bold text-[#222222] mb-1">Platform Overview</h2>
                      <p className="text-[#222222]/50 text-xs sm:text-sm">Overview of metrics, traffic insights, and status pipeline.</p>
                    </div>
                    
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
                      <div
                        onClick={() => setActiveTab('analytics')}
                        className="relative overflow-hidden bg-gradient-to-br from-indigo-50/60 to-white border border-indigo-200/80 p-4 sm:p-6 rounded-2xl shadow-xs hover:shadow-md transition-all cursor-pointer group"
                      >
                        <Users className="w-7 h-7 sm:w-8 sm:h-8 text-indigo-600 mb-3" />
                        <p className="text-[#222222]/50 text-[10px] font-bold uppercase tracking-widest mb-1">Total Visitors</p>
                        <p className="text-2xl sm:text-4xl font-extrabold text-indigo-700">
                          {displayProperties.reduce((acc, p) => acc + (p.id ? (analyticsMap[p.id]?.uniqueVisitors || 0) : 0), 0).toLocaleString('en-IN')}
                        </p>
                        <p className="text-[10px] text-indigo-600 mt-2 font-bold group-hover:underline">View Resort Analytics →</p>
                      </div>
                      <div
                        onClick={() => setActiveTab('analytics')}
                        className="relative overflow-hidden bg-gradient-to-br from-rose-50/60 to-white border border-rose-200/80 p-4 sm:p-6 rounded-2xl shadow-xs hover:shadow-md transition-all cursor-pointer group"
                      >
                        <MousePointerClick className="w-7 h-7 sm:w-8 sm:h-8 text-[#FF385C] mb-3" />
                        <p className="text-[#222222]/50 text-[10px] font-bold uppercase tracking-widest mb-1">Total Clicks</p>
                        <p className="text-2xl sm:text-4xl font-extrabold text-[#FF385C]">
                          {displayProperties.reduce((acc, p) => acc + (p.id ? (analyticsMap[p.id]?.clicks || 0) : 0), 0).toLocaleString('en-IN')}
                        </p>
                        <p className="text-[10px] text-[#FF385C] mt-2 font-bold group-hover:underline">Inspect Per Resort →</p>
                      </div>
                      <div className="relative overflow-hidden bg-white border border-gray-200 p-4 sm:p-6 rounded-2xl shadow-xs group">
                        <Home className="w-7 h-7 sm:w-8 sm:h-8 text-[#222222] mb-3" />
                        <p className="text-[#222222]/50 text-[10px] font-bold uppercase tracking-widest mb-1">Total Listed Stays</p>
                        <p className="text-2xl sm:text-4xl font-extrabold text-[#222222]">{displayProperties.length}</p>
                        <p className="text-[10px] text-[#222222]/40 mt-2 font-medium">
                          {visibleProperties.length} Visible | {hiddenProperties.length} Hidden
                        </p>
                      </div>
                      <div 
                        onClick={() => {
                          setActiveTab('properties');
                          setVisibilityFilter('hidden');
                        }}
                        className={`relative overflow-hidden border p-4 sm:p-6 rounded-2xl shadow-xs transition-all cursor-pointer group ${
                          hiddenProperties.length > 0
                            ? 'bg-amber-500/5 border-amber-500/30 hover:border-amber-500/50'
                            : 'bg-white border-gray-200'
                        }`}
                      >
                        <EyeOff className={`w-7 h-7 sm:w-8 sm:h-8 mb-3 ${hiddenProperties.length > 0 ? 'text-amber-600' : 'text-gray-400'}`} />
                        <p className="text-[#222222]/50 text-[10px] font-bold uppercase tracking-widest mb-1">Hidden Resorts</p>
                        <p className={`text-2xl sm:text-4xl font-extrabold ${hiddenProperties.length > 0 ? 'text-amber-600' : 'text-[#222222]'}`}>
                          {hiddenProperties.length}
                        </p>
                        <p className="text-[10px] text-amber-700/80 mt-2 font-bold flex items-center gap-1 group-hover:underline">
                          {hiddenProperties.length > 0 ? 'Click to view hidden →' : 'All resorts visible'}
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="relative overflow-hidden bg-white border border-gray-200 p-5 rounded-2xl shadow-xs flex items-center justify-between">
                        <div>
                          <p className="text-[#222222]/50 text-[10px] font-bold uppercase tracking-widest mb-1">Verified Stays</p>
                          <p className="text-2xl font-extrabold text-green-600">
                            {displayProperties.filter(p => p.isVerified === true).length}
                          </p>
                          <p className="text-[10px] text-[#222222]/40 mt-1 font-medium">
                            {Math.round((displayProperties.filter(p => p.isVerified === true).length / (displayProperties.length || 1)) * 100)}% verified ratio
                          </p>
                        </div>
                        <ShieldCheck className="w-10 h-10 text-green-600/80" />
                      </div>
                      <div className="relative overflow-hidden bg-white border border-gray-200 p-5 rounded-2xl shadow-xs flex items-center justify-between">
                        <div>
                          <p className="text-[#222222]/50 text-[10px] font-bold uppercase tracking-widest mb-1">Total Reservations</p>
                          <p className="text-2xl font-extrabold text-[#222222]">{displayBookings.length}</p>
                          <p className="text-[10px] text-[#222222]/40 mt-1 font-medium">Pending, upcoming &amp; completed</p>
                        </div>
                        <Calendar className="w-10 h-10 text-blue-500/80" />
                      </div>
                    </div>

                    <div className="bg-gray-50 border border-gray-200 rounded-2xl p-5 sm:p-6">
                      <h3 className="text-sm font-bold text-[#222222] uppercase tracking-wider mb-4 flex items-center gap-2">
                        <Sparkles className="w-4 h-4 text-[#FF385C]" /> Admin Guidelines
                      </h3>
                      <ul className="space-y-3 text-xs text-[#222222]/60">
                        <li className="flex items-start gap-2">
                          <Check className="w-4 h-4 text-[#FF385C] mt-0.5 flex-shrink-0" />
                          Specify the correct owner WhatsApp phone number with country code (e.g. 919987091858) so booking inquires route to the resort owner directly.
                        </li>
                        <li className="flex items-start gap-2">
                          <Check className="w-4 h-4 text-[#FF385C] mt-0.5 flex-shrink-0" />
                          Provide at least 3-4 high-quality image URLs for the gallery. If left empty, a default luxury resort image will be used.
                        </li>
                        <li className="flex items-start gap-2">
                          <Check className="w-4 h-4 text-[#FF385C] mt-0.5 flex-shrink-0" />
                          Use the Resort Analytics tab to monitor unique visitors, card clicks, and WhatsApp leads for any specific resort.
                        </li>
                      </ul>
                    </div>
                  </div>
                )}

                {/* Analytics Tab */}
                {activeTab === 'analytics' && (
                  <ResortAnalyticsPanel
                    properties={displayProperties}
                    analyticsMap={analyticsMap}
                    isLoading={analyticsLoading}
                    onRefresh={refreshAnalytics}
                    onResetPropertyStats={handleResetPropertyStats}
                  />
                )}

                {/* 2. Properties Tab */}
                {activeTab === 'properties' && (
                  <div className="space-y-6 animate-fadeIn">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                      <div>
                        <h2 className="text-2xl font-bold text-[#222222]">Manage Resorts & Stays</h2>
                        <p className="text-[#222222]/50 text-xs mt-1">Listing modification, bulk actions, and search pipeline.</p>
                      </div>
                      
                      {/* Search Input */}
                      <div className="relative w-full md:w-72">
                        <Search className="w-4 h-4 text-[#222222]/40 absolute left-4 top-1/2 -translate-y-1/2" />
                        <input 
                          type="text" 
                          placeholder="Search title, location..." 
                          value={searchTerm}
                          onChange={e => setSearchTerm(e.target.value)}
                          className="w-full bg-white/5 border border-gray-200 hover:border-white/20 rounded-xl pl-10 pr-4 py-2.5 text-xs text-[#222222] placeholder-white/30 focus:outline-none focus:border-[#FF385C] transition-colors"
                        />
                      </div>
                    </div>

                    {/* Visibility Filter Pills */}
                    <div className="flex flex-wrap items-center justify-between gap-3 bg-gray-50/80 p-2 rounded-2xl border border-gray-200">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          onClick={() => setVisibilityFilter('all')}
                          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                            visibilityFilter === 'all'
                              ? 'bg-white text-[#222222] shadow-sm border border-gray-200'
                              : 'text-[#222222]/60 hover:text-[#222222] hover:bg-white/50'
                          }`}
                        >
                          <Home className="w-3.5 h-3.5" /> All Resorts ({displayProperties.length})
                        </button>
                        <button
                          onClick={() => setVisibilityFilter('visible')}
                          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                            visibilityFilter === 'visible'
                              ? 'bg-emerald-500 text-white shadow-sm'
                              : 'text-emerald-700 hover:bg-emerald-50/60'
                          }`}
                        >
                          <Eye className="w-3.5 h-3.5" /> Visible Only ({visibleProperties.length})
                        </button>
                        <button
                          onClick={() => setVisibilityFilter('hidden')}
                          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                            visibilityFilter === 'hidden'
                              ? 'bg-amber-500 text-white shadow-sm'
                              : 'text-amber-700 hover:bg-amber-50/60'
                          }`}
                        >
                          <EyeOff className="w-3.5 h-3.5" /> Hidden Only ({hiddenProperties.length})
                        </button>
                      </div>

                      {visibilityFilter !== 'all' && (
                        <button
                          onClick={() => setVisibilityFilter('all')}
                          className="text-[11px] font-bold text-[#FF385C] hover:underline px-3 py-1 cursor-pointer"
                        >
                          Clear Filter ×
                        </button>
                      )}
                    </div>

                    {/* Hidden Resorts Notice Banner */}
                    {hiddenProperties.length > 0 && (
                      <div className="bg-gradient-to-r from-amber-500/10 via-amber-500/5 to-amber-500/10 border border-amber-500/30 p-4 rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-sm">
                        <div className="flex items-start gap-3">
                          <div className="p-2 bg-amber-500/20 rounded-xl text-amber-700 mt-0.5 sm:mt-0 flex-shrink-0">
                            <AlertTriangle className="w-5 h-5" />
                          </div>
                          <div>
                            <h4 className="font-bold text-amber-900 text-xs sm:text-sm flex items-center gap-2">
                              {hiddenProperties.length} Resort{hiddenProperties.length === 1 ? '' : 's'} Currently Hidden From Public View
                            </h4>
                            <p className="text-xs text-amber-800/80 mt-0.5 line-clamp-2">
                              Hidden: {hiddenProperties.map(p => `"${p.title} (${p.location})"`).join(', ')}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 self-end sm:self-auto flex-shrink-0">
                          {visibilityFilter !== 'hidden' && (
                            <button
                              onClick={() => setVisibilityFilter('hidden')}
                              className="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold transition-all cursor-pointer shadow-sm"
                            >
                              Show Hidden Only
                            </button>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Bulk Location Visibility Control Toolbar */}
                    <div className="bg-gradient-to-r from-gray-50 to-gray-100/90 border border-gray-200 p-4 sm:p-5 rounded-2xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4 shadow-sm">
                      <div className="flex items-center gap-3">
                        <div className="p-2.5 bg-white rounded-xl shadow-sm border border-gray-200 text-[#FF385C]">
                          <Layers className="w-5 h-5" />
                        </div>
                        <div>
                          <h4 className="font-extrabold text-[#222222] text-sm flex items-center gap-2">
                            Bulk Location Visibility
                          </h4>
                          <p className="text-xs text-[#222222]/60 mt-0.5">
                            Hide or unhide all resorts in a specific region at once.
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
                        <select
                          value={bulkLocation}
                          onChange={e => setBulkLocation(e.target.value)}
                          className="bg-white border border-gray-300 rounded-xl px-3.5 py-2.5 text-xs font-bold text-[#222222] focus:outline-none focus:border-[#FF385C] shadow-sm cursor-pointer min-w-[170px]"
                        >
                          <option value="">Select Location...</option>
                          {uniqueLocations.map(loc => {
                            const count = displayProperties.filter(p => propertyMatchesQuery(p, loc)).length;
                            return (
                              <option key={loc} value={loc}>
                                {loc} ({count} {count === 1 ? 'stay' : 'stays'})
                              </option>
                            );
                          })}
                        </select>

                        <button
                          disabled={!bulkLocation || isBulkUpdating}
                          onClick={() => handleBulkVisibility(true)}
                          className="px-4 py-2.5 bg-amber-500/10 hover:bg-amber-500/20 disabled:opacity-40 disabled:cursor-not-allowed text-amber-700 border border-amber-500/30 rounded-xl text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 transition-all cursor-pointer shadow-sm"
                        >
                          <EyeOff className="w-3.5 h-3.5" /> Bulk Hide
                        </button>

                        <button
                          disabled={!bulkLocation || isBulkUpdating}
                          onClick={() => handleBulkVisibility(false)}
                          className="px-4 py-2.5 bg-emerald-500/10 hover:bg-emerald-500/20 disabled:opacity-40 disabled:cursor-not-allowed text-emerald-700 border border-emerald-500/30 rounded-xl text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 transition-all cursor-pointer shadow-sm"
                        >
                          <Eye className="w-3.5 h-3.5" /> Bulk Unhide
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4">
                      {filteredProperties.map(p => (
                        <div key={p.id} className="bg-white border border-gray-200 hover:border-gray-300 p-5 rounded-2xl flex flex-col md:flex-row items-start md:items-center justify-between gap-6 transition-all">
                          <div className="flex items-center gap-4">
                            <div className="w-20 h-20 rounded-xl overflow-hidden border border-gray-200 flex-shrink-0 bg-white/5">
                              <img 
                                src={p.images && p.images[0] ? p.images[0] : 'https://images.unsplash.com/photo-1566073771259-6a8506099945?q=80&w=150&auto=format&fit=crop'} 
                                alt={p.title} 
                                className="w-full h-full object-cover"
                              />
                            </div>
                            <div>
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="text-[10px] font-bold text-[#FF385C] uppercase tracking-widest">{p.type || 'Resort'}</span>
                                {p.isHidden ? (
                                  <span className="text-[8px] bg-red-500/10 text-red-600 border border-red-500/20 px-1.5 py-0.5 rounded font-extrabold uppercase tracking-wider flex items-center gap-0.5" title="Hidden from public listings">
                                    <EyeOff className="w-2.5 h-2.5" /> Hidden
                                  </span>
                                ) : (
                                  <span className="text-[8px] bg-emerald-500/10 text-emerald-600 border border-emerald-500/20 px-1.5 py-0.5 rounded font-extrabold uppercase tracking-wider flex items-center gap-0.5" title="Visible on public website">
                                    <Eye className="w-2.5 h-2.5" /> Visible
                                  </span>
                                )}
                                {p.isVerified === true && (
                                  <span className="text-[8px] bg-green-500/20 text-green-600 border border-green-500/30 px-1.5 py-0.5 rounded font-extrabold uppercase tracking-wider flex items-center gap-0.5">
                                    <ShieldCheck className="w-2 h-2" /> Verified Stay
                                  </span>
                                )}
                                {(p.isPureVeg || p.foodType === 'Veg') && (
                                  <span className="text-[8px] bg-emerald-600 text-white border border-emerald-500 px-1.5 py-0.5 rounded font-extrabold uppercase tracking-wider flex items-center gap-0.5">
                                    🌱 Pure Veg
                                  </span>
                                )}
                                {p.isFeatured && (
                                  <span className="text-[8px] bg-amber-500/20 text-amber-600 border border-amber-500/30 px-1.5 py-0.5 rounded font-extrabold uppercase tracking-wider flex items-center gap-0.5">
                                    ★ Featured
                                  </span>
                                )}
                              </div>
                              <h3 className="font-bold text-[#222222] text-lg mt-1 flex items-center gap-2">
                                {p.title}
                                {p.isHidden && <span className="text-xs text-red-500 font-normal italic">(Hidden from guests)</span>}
                              </h3>
                              
                              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#222222]/50 mt-1">
                                <span className="flex items-center gap-1"><MapPin className="w-3 h-3 text-[#FF385C]" /> {p.location}</span>
                                {formatRating(p.rating) ? (
                                  <>
                                    <span>•</span>
                                    <span className="flex items-center gap-0.5 text-amber-600 font-bold"><Star className="w-3 h-3 fill-current" /> {formatRating(p.rating)}</span>
                                  </>
                                ) : null}
                                <span>•</span>
                                <span className="inline-flex items-center gap-1 text-indigo-600 font-bold">
                                  <Users className="w-3 h-3" /> {p.id ? (analyticsMap[p.id]?.uniqueVisitors || 0) : 0} visitors
                                </span>
                                <span className="inline-flex items-center gap-1 text-[#FF385C] font-bold">
                                  <MousePointerClick className="w-3 h-3" /> {p.id ? (analyticsMap[p.id]?.clicks || 0) : 0} clicks
                                </span>
                              </div>
                            </div>
                          </div>
                          
                          <div className="flex flex-wrap items-center gap-2 self-stretch md:self-auto justify-end border-t border-gray-100 md:border-none pt-3 md:pt-0">
                            <button 
                              onClick={() => p.id && handleToggleVisibility(p.id, !!p.isHidden)} 
                              title={p.isHidden ? "Unhide property to show in public listings" : "Hide property from public listings"}
                              className={`text-xs font-bold uppercase tracking-widest px-4 py-2.5 rounded-xl border transition-all cursor-pointer flex items-center gap-1.5 ${
                                p.isHidden 
                                  ? 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border-emerald-200' 
                                  : 'bg-amber-50 hover:bg-amber-100 text-amber-700 border-amber-200'
                              }`}
                            >
                              {p.isHidden ? (
                                <><Eye className="w-3.5 h-3.5 text-emerald-600" /> Unhide</>
                              ) : (
                                <><EyeOff className="w-3.5 h-3.5 text-amber-600" /> Hide</>
                              )}
                            </button>
                            <button 
                              onClick={() => handleOpenModal(p)} 
                              className="text-xs font-bold uppercase tracking-widest px-4 py-2.5 bg-white hover:bg-gray-50 rounded-xl text-[#222222]/80 border border-gray-200 hover:text-[#222222] transition-all cursor-pointer flex items-center gap-1.5"
                            >
                              <Edit3 className="w-3.5 h-3.5" /> Edit
                            </button>
                            <button 
                              onClick={() => p.id && handleDeleteProperty(p.id)} 
                              className="text-xs font-bold uppercase tracking-widest px-4 py-2.5 bg-red-500/10 hover:bg-red-500/20 rounded-xl text-red-400 border border-red-500/20 hover:border-red-500/35 transition-all cursor-pointer flex items-center gap-1.5"
                            >
                              <Trash2 className="w-3.5 h-3.5" /> Delete
                            </button>
                          </div>
                        </div>
                      ))}
                      {filteredProperties.length === 0 && (
                        <div className="text-center py-12 bg-gray-50 rounded-2xl border border-dashed border-gray-200">
                          <AlertTriangle className="w-8 h-8 text-[#FF385C]/60 mx-auto mb-2" />
                          <p className="text-[#222222]/50 text-sm">No resorts or stays match the search term.</p>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* 3. Bookings Tab */}
                {activeTab === 'bookings' && (
                  <div className="space-y-6 animate-fadeIn">
                    <div>
                      <h2 className="text-2xl font-bold text-[#222222]">Manage Booking Orders</h2>
                      <p className="text-[#222222]/50 text-xs mt-1">Review guest reservations and accept or reject status pipelines.</p>
                    </div>
                    
                    <div className="overflow-x-auto rounded-2xl border border-gray-200 shadow-lg">
                      <table className="w-full text-left text-xs text-[#222222]/70 border-collapse">
                        <thead className="text-[10px] uppercase bg-white/5 text-[#222222]/50 font-bold tracking-widest border-b border-gray-200">
                          <tr>
                            <th className="px-5 py-4">Property</th>
                            <th className="px-5 py-4">Dates</th>
                            <th className="px-5 py-4">User ID</th>
                            <th className="px-5 py-4">Amount</th>
                            <th className="px-5 py-4">Status</th>
                            <th className="px-5 py-4 text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-y divide-gray-150 bg-white">
                          {displayBookings.map(b => (
                            <tr key={b.id} className="hover:bg-white/5 transition-colors">
                              <td className="px-5 py-4 font-bold text-[#222222] max-w-[200px] truncate">{b.propertyName}</td>
                              <td className="px-5 py-4 text-[#222222]/60 font-medium">{b.checkIn} - {b.checkOut}</td>
                              <td className="px-5 py-4 text-[10px] font-mono text-[#222222]/40">{b.userId.substring(0,8)}...</td>
                              <td className="px-5 py-4 font-bold text-green-600">₹{b.totalAmount}</td>
                              <td className="px-5 py-4">
                                <span className={`px-2.5 py-1 rounded text-[9px] font-extrabold uppercase tracking-widest border ${
                                  b.bookingStatus === 'upcoming' 
                                    ? 'bg-blue-500/10 text-blue-400 border-blue-500/25' 
                                    : b.bookingStatus === 'completed' 
                                      ? 'bg-green-500/10 text-green-600 border-green-500/25' 
                                      : 'bg-red-500/10 text-red-400 border-red-500/25'
                                }`}>
                                  {b.bookingStatus}
                                </span>
                              </td>
                              <td className="px-5 py-4 text-right">
                                {b.bookingStatus === 'upcoming' && b.id ? (
                                  <div className="flex justify-end gap-2">
                                    <button 
                                      onClick={() => handleUpdateBookingStatus(b.id!, 'completed')} 
                                      className="text-[10px] font-bold uppercase tracking-widest px-3 py-1.5 bg-green-500/10 border border-green-500/20 hover:border-green-500/40 rounded-lg text-green-600 hover:bg-green-500/20 transition-all cursor-pointer"
                                    >
                                      Accept
                                    </button>
                                    <button 
                                      onClick={() => handleUpdateBookingStatus(b.id!, 'cancelled')} 
                                      className="text-[10px] font-bold uppercase tracking-widest px-3 py-1.5 bg-red-500/10 border border-red-500/20 hover:border-red-500/40 rounded-lg text-red-400 hover:bg-red-500/20 transition-all cursor-pointer"
                                    >
                                      Reject
                                    </button>
                                  </div>
                                ) : (
                                  <span className="text-[10px] text-[#222222]/30 italic">No actions</span>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                      {displayBookings.length === 0 && (
                        <div className="text-center py-12 bg-gray-50">
                          <p className="text-[#222222]/40 text-sm">No reservations found in database.</p>
                        </div>
                      )}
                    </div>
                  </div>
                )}

              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 4. Edit/Add Property Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md overflow-y-auto">
          <div className="bg-white border border-gray-200 rounded-[2.5rem] shadow-2xl p-8 w-full max-w-4xl max-h-[90vh] overflow-y-auto shadow-2xl relative my-8">
            <button 
              onClick={() => setIsModalOpen(false)}
              className="absolute top-6 right-6 p-2 bg-white/5 border border-gray-200 hover:bg-white/10 text-[#222222]/70 hover:text-[#222222] rounded-full transition-all cursor-pointer"
            >
              <XIcon className="w-5 h-5" />
            </button>
            
            <div className="flex items-center gap-3 mb-6">
              <div className="p-2.5 bg-rose-50 border border-rose-100 rounded-xl">
                <Sparkles className="w-5 h-5 text-[#FF385C]" />
              </div>
              <div>
                <h2 className="text-2xl font-black text-[#222222]">
                  {editingPropertyId ? 'Edit Verified Listing' : 'Add New Resort / Stay'}
                </h2>
                <p className="text-[#222222]/50 text-xs">Fill out specifications based on resort requirements.</p>
              </div>
            </div>
            
            <form onSubmit={handleSaveProperty} className="space-y-6">
              
              {/* Section 1: Basic Information */}
              <div className="bg-gray-50 border border-gray-200 p-6 rounded-2xl space-y-4">
                <p className="text-[10px] font-bold text-[#FF385C] uppercase tracking-widest mb-2">1. Basic Information</p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[10px] font-bold text-[#222222]/50 uppercase tracking-widest mb-1.5">Property Title / Name</label>
                    <input required placeholder="e.g. A Coconut Valley Resort" value={formData.title} onChange={e => setFormData({...formData, title: e.target.value})} className="w-full bg-white border border-gray-300 rounded-xl px-4 py-3 text-xs text-gray-800 focus:outline-none focus:border-[#FF385C]" />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-[#222222]/50 uppercase tracking-widest mb-1.5">Location / Address</label>
                    <input required placeholder="e.g. Kelva Beach, Palghar" value={formData.location} onChange={e => setFormData({...formData, location: e.target.value})} className="w-full bg-white border border-gray-300 rounded-xl px-4 py-3 text-xs text-gray-800 focus:outline-none focus:border-[#FF385C]" />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-[10px] font-bold text-[#222222]/50 uppercase tracking-widest mb-1.5">Property Type</label>
                    <select value={formData.type} onChange={e => setFormData({...formData, type: e.target.value})} className="w-full bg-white border border-gray-300 rounded-xl px-4 py-3 text-xs text-gray-800 focus:outline-none focus:border-[#FF385C] [&>option]:bg-[#fafafa]">
                      <option value="Resort">Resort</option>
                      <option value="Villa">Villa</option>
                      <option value="Hotels">Hotels</option>
                      <option value="Homestay">Homestay</option>
                      <option value="Farmhouse">Farmhouse</option>
                      <option value="Guest House">Guest House</option>
                      <option value="Agro Tourism">Agro Tourism</option>
                      <option value="Camping">Camping</option>
                      <option value="Waterpark">Waterpark</option>
                      <option value="Wedding Lawn">Wedding Lawn</option>
                      <option value="Banquet Hall">Banquet Hall</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-[#222222]/50 uppercase tracking-widest mb-1.5">Standard Pricing (₹)</label>
                    <input required type="number" placeholder="e.g. 5000" value={formData.price || ''} onChange={e => setFormData({...formData, price: Number(e.target.value)})} className="w-full bg-white border border-gray-300 rounded-xl px-4 py-3 text-xs text-gray-800 focus:outline-none focus:border-[#FF385C]" />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-[#222222]/50 uppercase tracking-widest mb-1.5">Platform Rating (1.0 - 5.0) - Optional</label>
                    <input type="number" step="0.1" min="1" max="5" placeholder="None" value={formData.rating} onChange={e => setFormData({...formData, rating: e.target.value})} className="w-full bg-white border border-gray-300 rounded-xl px-4 py-3 text-xs text-gray-800 focus:outline-none focus:border-[#FF385C]" />
                  </div>
                </div>

                {/* Pricing / Package Includes Helper Info */}
                <div className="bg-white/5 p-4 rounded-xl border border-gray-100 space-y-2">
                  <div className="flex items-center justify-between">
                    <p className="text-[10px] font-bold text-[#FF385C] uppercase tracking-widest">Selected Pricing Type</p>
                    <p className="text-[#222222] text-xs font-bold uppercase tracking-wider">
                      {formData.type?.toLowerCase() === 'villa' ? 'per night' : 'Per Person'}
                    </p>
                  </div>
                  <div className="text-[10px] text-[#222222]/50 space-y-1">
                    <p className="font-bold text-[#222222]/70">Included Package Details (Standard):</p>
                    {formData.type?.toLowerCase() === 'villa' ? (
                      <p>✓ Stay &nbsp;&nbsp; ✓ Indoor/ Outdoor Activities</p>
                    ) : (
                      <p>✓ Stay &nbsp;&nbsp; ✓ All Meal Plan &nbsp;&nbsp; ✓ Indoor/ Outdoor Activities</p>
                    )}
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-[#222222]/50 uppercase tracking-widest mb-1.5">Resort Description</label>
                  <textarea required rows={3} placeholder="A short description of property highlights, atmosphere, surrounding nature, and distance to attractions..." value={formData.description} onChange={e => setFormData({...formData, description: e.target.value})} className="w-full bg-white border border-gray-300 rounded-xl px-4 py-3 text-xs text-gray-800 focus:outline-none focus:border-[#FF385C] leading-relaxed" />
                </div>
              </div>

              {/* Section 2: About This Property Options */}
              <div className="bg-gray-50 border border-gray-200 p-6 rounded-2xl space-y-4">
                <p className="text-[10px] font-bold text-[#FF385C] uppercase tracking-widest mb-2">2. About This Property Options</p>
                
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
                  <div>
                    <label className="block text-[10px] font-bold text-[#222222]/50 uppercase tracking-widest mb-1.5 flex items-center gap-1">
                      <Phone className="w-3 h-3 text-[#FF385C]" /> Contact Number
                    </label>
                    <input required placeholder="e.g. 919987091858" value={formData.contactNumber} onChange={e => setFormData({...formData, contactNumber: e.target.value})} className="w-full bg-white/5 border border-gray-200 rounded-xl px-3 py-2.5 text-xs text-[#222222] focus:outline-none focus:border-[#FF385C]" />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-[#222222]/50 uppercase tracking-widest mb-1.5 flex items-center gap-1">
                      <Globe className="w-3 h-3 text-[#FF385C]" /> Website Link
                    </label>
                    <input placeholder="e.g. www.resortname.com" value={formData.websiteLink} onChange={e => setFormData({...formData, websiteLink: e.target.value})} className="w-full bg-white/5 border border-gray-200 rounded-xl px-3 py-2.5 text-xs text-[#222222] focus:outline-none focus:border-[#FF385C]" />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-[#222222]/50 uppercase tracking-widest mb-1.5 flex items-center gap-1">
                      <MapPin className="w-3 h-3 text-[#FF385C]" /> GMB Profile Link
                    </label>
                    <input placeholder="GMB Profile (for reviews)" value={formData.googleMyBusiness} onChange={e => setFormData({...formData, googleMyBusiness: e.target.value})} className="w-full bg-white/5 border border-gray-200 rounded-xl px-3 py-2.5 text-xs text-[#222222] focus:outline-none focus:border-[#FF385C]" />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-[#222222]/50 uppercase tracking-widest mb-1.5 flex items-center gap-1">
                      <Instagram className="w-3 h-3 text-[#FF385C]" /> Instagram Profile
                    </label>
                    <input placeholder="Instagram handle or URL" value={formData.instagramProfile} onChange={e => setFormData({...formData, instagramProfile: e.target.value})} className="w-full bg-white/5 border border-gray-200 rounded-xl px-3 py-2.5 text-xs text-[#222222] focus:outline-none focus:border-[#FF385C]" />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                  <div>
                    <label className="block text-[10px] font-bold text-[#222222]/50 uppercase tracking-widest mb-1.5">Google Maps directions URL</label>
                    <input placeholder="https://maps.google.com/..." value={formData.mapsUrl} onChange={e => setFormData({...formData, mapsUrl: e.target.value})} className="w-full bg-white border border-gray-300 rounded-xl px-4 py-3 text-xs text-gray-800 focus:outline-none focus:border-[#FF385C]" />
                  </div>
                  <div className="flex flex-wrap md:flex-nowrap gap-3 pt-4 md:pt-6">
                    <label className="flex-1 min-w-[120px] flex items-center gap-2 bg-[#fafafa]/30 border border-gray-100 hover:border-gray-200 px-3 py-2 rounded-xl cursor-pointer transition-colors">
                      <input 
                        type="checkbox" 
                        className="rounded bg-gray-100 border-white/20 text-[#FF385C] focus:ring-[#FF385C] w-4 h-4 cursor-pointer"
                        checked={formData.isVerified}
                        onChange={e => setFormData({...formData, isVerified: e.target.checked})}
                      />
                      <div>
                        <p className="text-[10px] font-bold text-[#222222]">Verified Stay</p>
                      </div>
                    </label>
                    <label className="flex-1 min-w-[120px] flex items-center gap-2 bg-emerald-50 border border-emerald-200 hover:border-emerald-300 px-3 py-2 rounded-xl cursor-pointer transition-colors">
                      <input 
                        type="checkbox" 
                        className="rounded bg-white border-emerald-300 text-emerald-600 focus:ring-emerald-500 w-4 h-4 cursor-pointer"
                        checked={formData.isPureVeg}
                        onChange={e => setFormData({...formData, isPureVeg: e.target.checked, foodType: e.target.checked ? 'Veg' : formData.foodType})}
                      />
                      <div>
                        <p className="text-[10px] font-black text-emerald-800 flex items-center gap-1">
                          🌱 100% Pure Veg
                        </p>
                      </div>
                    </label>
                    <label className="flex-1 min-w-[120px] flex items-center gap-2 bg-[#fafafa]/30 border border-gray-100 hover:border-gray-200 px-3 py-2 rounded-xl cursor-pointer transition-colors">
                      <input 
                        type="checkbox" 
                        className="rounded bg-gray-100 border-white/20 text-[#FF385C] focus:ring-[#FF385C] w-4 h-4 cursor-pointer"
                        checked={formData.isFeatured}
                        onChange={e => setFormData({...formData, isFeatured: e.target.checked})}
                      />
                      <div>
                        <p className="text-[10px] font-bold text-[#222222]">Featured Stay</p>
                      </div>
                    </label>
                    <label className="flex-1 min-w-[120px] flex items-center gap-2 bg-red-50/50 border border-red-200/60 hover:border-red-300 px-3 py-2 rounded-xl cursor-pointer transition-colors">
                      <input 
                        type="checkbox" 
                        className="rounded bg-gray-100 border-red-300 text-red-600 focus:ring-red-500 w-4 h-4 cursor-pointer"
                        checked={formData.isHidden}
                        onChange={e => setFormData({...formData, isHidden: e.target.checked})}
                      />
                      <div>
                        <p className="text-[10px] font-bold text-red-700">Hide Resort</p>
                      </div>
                    </label>
                  </div>
                </div>
              </div>

              {/* Section 3: Room Specs, Timings & Food */}
              <div className="bg-gray-50 border border-gray-200 p-6 rounded-2xl space-y-4">
                <p className="text-[10px] font-bold text-[#FF385C] uppercase tracking-widest mb-2">3. Specifications, Timings & Dining</p>
                
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                  <div>
                    <label className="block text-[10px] font-bold text-[#222222]/50 uppercase tracking-widest mb-1.5">Max Guests</label>
                    <input type="number" min="1" value={formData.maxGuests} onChange={e => setFormData({...formData, maxGuests: Number(e.target.value)})} className="w-full bg-white border border-gray-300 rounded-xl px-4 py-3 text-xs text-gray-800 focus:outline-none focus:border-[#FF385C]" />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-[#222222]/50 uppercase tracking-widest mb-1.5">Bedrooms Count</label>
                    <input type="number" min="1" value={formData.bedrooms} onChange={e => setFormData({...formData, bedrooms: Number(e.target.value)})} className="w-full bg-white border border-gray-300 rounded-xl px-4 py-3 text-xs text-gray-800 focus:outline-none focus:border-[#FF385C]" />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-[#222222]/50 uppercase tracking-widest mb-1.5">Bathrooms Count</label>
                    <input type="number" min="1" value={formData.bathrooms} onChange={e => setFormData({...formData, bathrooms: Number(e.target.value)})} className="w-full bg-white border border-gray-300 rounded-xl px-4 py-3 text-xs text-gray-800 focus:outline-none focus:border-[#FF385C]" />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-[#222222]/50 uppercase tracking-widest mb-1.5">Food Options</label>
                    <select value={formData.foodType} onChange={e => setFormData({...formData, foodType: e.target.value as 'Veg' | 'Non-Veg' | 'Both'})} className="w-full bg-white border border-gray-300 rounded-xl px-4 py-3 text-xs text-gray-800 focus:outline-none focus:border-[#FF385C] [&>option]:bg-[#fafafa]">
                      <option value="Both">Veg & Non-Veg</option>
                      <option value="Veg">Veg Only</option>
                      <option value="Non-Veg">Non-Veg Only</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[10px] font-bold text-[#222222]/50 uppercase tracking-widest mb-1.5">Check-in Timing</label>
                    <input placeholder="e.g. 12:00 PM" value={formData.checkInTime} onChange={e => setFormData({...formData, checkInTime: e.target.value})} className="w-full bg-white border border-gray-300 rounded-xl px-4 py-3 text-xs text-gray-800 focus:outline-none focus:border-[#FF385C]" />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-[#222222]/50 uppercase tracking-widest mb-1.5">Check-out Timing</label>
                    <input placeholder="e.g. 10:00 AM" value={formData.checkOutTime} onChange={e => setFormData({...formData, checkOutTime: e.target.value})} className="w-full bg-white border border-gray-300 rounded-xl px-4 py-3 text-xs text-gray-800 focus:outline-none focus:border-[#FF385C]" />
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-[#222222]/50 uppercase tracking-widest mb-1.5">House Rules (Comma separated)</label>
                  <input placeholder="e.g. Swimming suit mandatory for pool usage, No smoking in rooms, Couples friendly" value={formData.rulesInput} onChange={e => setFormData({...formData, rulesInput: e.target.value})} className="w-full bg-white border border-gray-300 rounded-xl px-4 py-3 text-xs text-gray-800 focus:outline-none focus:border-[#FF385C]" />
                  <p className="text-[10px] text-[#222222]/30 mt-1">Split each guideline with a comma.</p>
                </div>
              </div>

              {/* Section 4: Amenities Checklist */}
              <div className="bg-gray-50 border border-gray-200 p-6 rounded-2xl space-y-4">
                <p className="text-[10px] font-bold text-[#FF385C] uppercase tracking-widest mb-2">4. Amenities Checklist</p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {Array.from(new Set([...AVAILABLE_AMENITIES, ...formData.amenities])).map(amenity => (
                    <label key={amenity} className="flex items-center gap-2.5 text-[#222222]/80 cursor-pointer text-xs select-none hover:text-[#222222] transition-colors">
                      <input 
                        type="checkbox" 
                        className="rounded bg-gray-100 border-white/20 text-[#FF385C] focus:ring-[#FF385C] w-4 h-4 cursor-pointer"
                        checked={formData.amenities.includes(amenity)}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setFormData({...formData, amenities: [...formData.amenities, amenity]});
                          } else {
                            setFormData({...formData, amenities: formData.amenities.filter(a => a !== amenity)});
                          }
                        }}
                      />
                      {amenity}
                    </label>
                  ))}
                </div>

                {/* Custom Amenity Addition */}
                <div className="flex gap-2 items-center pt-4 border-t border-gray-200 mt-2">
                  <input
                    type="text"
                    placeholder="Add custom amenity (e.g. Private Theater)"
                    value={customAmenityInput}
                    onChange={(e) => setCustomAmenityInput(e.target.value)}
                    className="flex-grow bg-white border border-gray-300 rounded-xl px-4 py-2.5 text-xs text-gray-800 focus:outline-none focus:border-[#FF385C]"
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddCustomAmenity();
                      }
                    }}
                  />
                  <button
                    type="button"
                    onClick={handleAddCustomAmenity}
                    className="bg-[#222222] hover:bg-gray-800 text-white px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-all cursor-pointer flex items-center gap-1.5 shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add</span>
                  </button>
                </div>
              </div>

              {/* Section 5: Gallery Images & Live Previews */}
              <div className="bg-gray-50 border border-gray-200 p-6 rounded-2xl space-y-6">
                <div>
                  <p className="text-[10px] font-bold text-[#FF385C] uppercase tracking-widest">5. Image Gallery & Uploader</p>
                  <p className="text-[#222222]/40 text-[10px] mt-0.5">Upload images directly or paste image URLs. Real-time thumbnails will render below to verify accuracy.</p>
                </div>

                {/* Upload Settings panel */}
                <div className="bg-black/40 border border-gray-200 rounded-2xl p-4 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-3 border-b border-gray-100">
                    <div>
                      <p className="text-xs font-bold text-[#222222] uppercase tracking-wider flex items-center gap-1.5">
                        <Key className="w-3.5 h-3.5 text-[#FF385C]" /> Upload Provider Settings
                      </p>
                      <p className="text-[9px] text-[#222222]/40">Choose your preferred free image hosting service</p>
                    </div>
                    
                    <div className="flex bg-white/5 p-1 rounded-xl border border-gray-100">
                      <button
                        type="button"
                        onClick={() => saveUploadMethod('base64')}
                        className={`px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all cursor-pointer ${uploadMethod === 'base64' ? 'bg-[#FF385C] text-[#222222] shadow-md' : 'text-[#222222]/60 hover:text-[#222222]'}`}
                      >
                        Base64 (Database)
                      </button>
                      <button
                        type="button"
                        onClick={() => saveUploadMethod('firebase')}
                        className={`px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all cursor-pointer ${uploadMethod === 'firebase' ? 'bg-[#FF385C] text-[#222222] shadow-md' : 'text-[#222222]/60 hover:text-[#222222]'}`}
                      >
                        Firebase Storage
                      </button>
                      <button
                        type="button"
                        onClick={() => saveUploadMethod('imgbb')}
                        className={`px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all cursor-pointer ${uploadMethod === 'imgbb' ? 'bg-[#FF385C] text-[#222222] shadow-md' : 'text-[#222222]/60 hover:text-[#222222]'}`}
                      >
                        ImgBB API
                      </button>
                    </div>
                  </div>

                  {uploadMethod === 'base64' && (
                    <div className="flex items-start gap-2.5 text-[10px] text-[#222222]/50 bg-green-500/5 border border-green-500/10 p-3 rounded-xl">
                      <div className="w-2 h-2 rounded-full bg-green-500 mt-1 animate-pulse flex-shrink-0" />
                      <p>
                        Using <strong>Base64 (Local Database Storage)</strong>. Images will be automatically compressed, resized (max 1000px), and saved directly inside the property document in your database. Requires zero setup!
                      </p>
                    </div>
                  )}

                  {uploadMethod === 'imgbb' && (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <label className="block text-[10px] font-bold text-[#222222]/50 uppercase tracking-widest">ImgBB API Key</label>
                        <a 
                          href="https://api.imgbb.com/" 
                          target="_blank" 
                          rel="noopener noreferrer" 
                          className="text-[9px] text-[#FF385C] hover:underline font-bold uppercase tracking-wider flex items-center gap-0.5"
                        >
                          Get Free Key ↗
                        </a>
                      </div>
                      <input 
                        type="password"
                        placeholder="Paste your free ImgBB API key here" 
                        value={imgbbApiKey} 
                        onChange={(e) => saveImgbbApiKey(e.target.value)} 
                        className="w-full bg-white/5 border border-gray-200 rounded-xl px-4 py-2.5 text-xs text-[#222222] focus:outline-none focus:border-[#FF385C]" 
                      />
                      <p className="text-[9px] text-[#222222]/30">Your key will be securely saved in your browser's local storage for future resort uploads.</p>
                    </div>
                  )}

                  {uploadMethod === 'firebase' && (
                    <div className="flex items-start gap-2.5 text-[10px] text-[#222222]/50 bg-[#FF385C]/5 border border-[#FF385C]/10 p-3 rounded-xl">
                      <div className="w-2 h-2 rounded-full bg-orange-400 mt-1 animate-pulse flex-shrink-0" />
                      <p>
                        Using Firebase Storage. Uploaded images will be stored inside your <strong>staysearch.firebasestorage.app</strong> bucket automatically.
                      </p>
                    </div>
                  )}

                  {uploadError && (
                    <div className="space-y-3 bg-red-500/10 border border-red-500/20 p-4 rounded-xl text-xs text-red-400">
                      <div className="flex items-start gap-2.5">
                        <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5 text-red-400" />
                        <div>
                          <p className="font-bold text-[#222222] mb-1">Upload Issue Detected</p>
                          <p className="leading-relaxed">{uploadError}</p>
                        </div>
                      </div>
                      
                      {uploadError.includes("Firebase Storage") && (
                        <div className="mt-3 pt-3 border-t border-red-500/10 text-[11px] text-[#222222]/70 space-y-2">
                          <p className="font-bold text-[#FF385C]">💡 Easy Resolution (No Configuration Required):</p>
                          <p>
                            Firebase Storage blocks uploads from localhost ports by default unless CORS rules are set up. To bypass this instantly without configuring Google Cloud, switch your uploader to <strong>ImgBB API</strong> above.
                          </p>
                          <p className="font-medium">
                            1. Go to <a href="https://api.imgbb.com/" target="_blank" rel="noopener noreferrer" className="text-[#FF385C] underline font-bold hover:text-orange-300">api.imgbb.com</a> and sign up for a free account.
                            <br />
                            2. Create a free API Key and copy it.
                            <br />
                            3. Select <strong>ImgBB API</strong> above and paste the key.
                          </p>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-4">
                    {formData.images.map((imgUrl, index) => (
                      <div key={index} className="bg-white/5 border border-gray-200 rounded-2xl p-4 space-y-3">
                        <div className="flex items-center justify-between">
                          <label className="block text-[10px] font-bold text-[#222222]/70 uppercase tracking-widest">
                            Resort Image {index + 1}
                          </label>
                          {imgUrl.trim() && (
                            <span className="text-[8px] bg-green-500/15 text-green-600 border border-green-500/20 px-1.5 py-0.5 rounded font-bold uppercase tracking-wider flex items-center gap-0.5">
                              <Check className="w-2.5 h-2.5" /> Added
                            </span>
                          )}
                        </div>

                        {/* File Upload Trigger */}
                        <div className="flex items-center gap-3">
                          <div className="relative flex-grow">
                            <input 
                              type="text"
                              placeholder={`Or paste Image ${index + 1} URL`} 
                              value={imgUrl} 
                              onChange={(e) => {
                                const newImgs = [...formData.images];
                                newImgs[index] = e.target.value;
                                setFormData({...formData, images: newImgs});
                              }} 
                              className="w-full bg-white/5 border border-gray-200 rounded-xl pl-4 pr-10 py-3 text-xs text-[#222222] focus:outline-none focus:border-[#FF385C] transition-colors" 
                            />
                            {imgUrl.trim() && (
                              <button
                                type="button"
                                onClick={() => {
                                  const newImgs = [...formData.images];
                                  newImgs[index] = '';
                                  setFormData({...formData, images: newImgs});
                                }}
                                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#222222]/40 hover:text-[#222222] transition-colors cursor-pointer"
                              >
                                <XIcon className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>

                          <label className={`flex-shrink-0 flex items-center justify-center p-3 rounded-xl border border-gray-200 cursor-pointer transition-all ${uploadingIndex === index ? 'bg-white/5 border-dashed pointer-events-none' : 'bg-white hover:bg-gray-50 hover:border-white/20'}`}>
                            <input 
                              type="file" 
                              accept="image/*"
                              onChange={(e) => handleFileUpload(e, index)}
                              className="hidden" 
                              disabled={uploadingIndex !== null}
                            />
                            {uploadingIndex === index ? (
                              <RefreshCw className="w-4 h-4 text-[#FF385C] animate-spin" />
                            ) : (
                              <Upload className="w-4 h-4 text-[#222222]/60 hover:text-[#222222]" />
                            )}
                          </label>
                        </div>

                        {/* Progress bar if uploading */}
                        {uploadingIndex === index && (
                          <div className="space-y-1">
                            <div className="flex items-center justify-between text-[9px] font-bold text-[#222222]/40 uppercase tracking-wider">
                              <span>Uploading file...</span>
                              <span>{uploadProgress[index]}%</span>
                            </div>
                            <div className="w-full bg-white/5 rounded-full h-1 overflow-hidden">
                              <div 
                                className="bg-[#FF385C] h-full transition-all duration-300" 
                                style={{ width: `${uploadProgress[index]}%` }}
                              />
                            </div>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>

                  {/* Thumbnail Previews */}
                  <div className="bg-[#fafafa]/50 border border-gray-200 p-5 rounded-2xl flex flex-col justify-between">
                    <div>
                      <p className="text-[10px] font-bold text-[#222222]/50 uppercase tracking-widest mb-3 flex items-center gap-1.5">
                        <Eye className="w-3.5 h-3.5 text-[#FF385C]" /> Live Previews
                      </p>
                      
                      <div className="grid grid-cols-2 gap-3">
                        {formData.images.map((imgUrl, idx) => (
                          <div key={idx} className="relative aspect-video rounded-lg overflow-hidden border border-gray-200 bg-black/40 flex items-center justify-center">
                            {imgUrl.trim() ? (
                              <img 
                                src={imgUrl.trim()} 
                                alt={`Preview ${idx + 1}`} 
                                className="w-full h-full object-cover"
                                onError={(e) => {
                                  // Fallback text on load error
                                  (e.target as HTMLElement).style.display = 'none';
                                }}
                              />
                            ) : null}
                            <span className="text-[9px] text-[#222222]/40 absolute font-extrabold uppercase bg-black/60 px-1.5 py-0.5 rounded bottom-1.5 left-1.5">
                              Image {idx + 1}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                    
                    <p className="text-[10px] text-[#222222]/30 italic mt-4">If an image fails to load or appears black, double-check that the URL starts with HTTP/HTTPS and leads directly to an image file.</p>
                  </div>
                </div>
              </div>

              {/* Submit Buttons */}
              <div className="flex gap-4 pt-6 border-t border-gray-100">
                <button 
                  type="button" 
                  onClick={() => setIsModalOpen(false)} 
                  className="flex-1 bg-white/5 border border-gray-200 hover:bg-white/10 text-[#222222] py-3.5 rounded-xl font-bold uppercase tracking-widest text-[10px] transition-colors cursor-pointer" 
                  disabled={isUploading}
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  disabled={isUploading} 
                  className="flex-1 bg-[#FF385C] hover:bg-[#E61E4D] text-white py-3.5 rounded-xl font-bold uppercase tracking-widest text-xs transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer shadow-lg shadow-[#FF385C]/20"
                >
                  {isUploading ? 'Uploading & Syncing...' : 'Publish Listing'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
