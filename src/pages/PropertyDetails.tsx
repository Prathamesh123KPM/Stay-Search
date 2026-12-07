import React, { useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { MapPin, Star, ShieldCheck, Check, Calendar, Users, Coffee, Wifi, Wind, Car, Share, Heart, Phone, Globe, Instagram, ChevronLeft, ChevronRight, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useUser } from '../context/UserContext';
import { bookingService } from '../services/bookingService';
import { paymentService } from '../services/paymentService';
import { propertyService, Property, isPureVegProperty } from '../services/propertyService';
import { analyticsService } from '../services/analyticsService';
import { cleanLocation } from '../lib/location';
import { formatRating, handleImageError, optimizeImageUrl } from '../lib/utils';
import SEO from '../components/SEO';

export default function PropertyDetails() {
  const { id } = useParams();

  const [property, setProperty] = useState<Property | null>(() => {
    if (!id) return null;
    const localProps = propertyService.getLocalPropertiesSync();
    return localProps.find(p => p.id === id || p.title.toLowerCase().replace(/\s+/g, '-') === id) || null;
  });
  const [loading, setLoading] = useState(() => {
    if (!id) return true;
    const localProps = propertyService.getLocalPropertiesSync();
    const found = localProps.find(p => p.id === id || p.title.toLowerCase().replace(/\s+/g, '-') === id);
    return !found;
  });

  React.useEffect(() => {
    const fetchProperty = async () => {
      if (!id) return;
      try {
        const data = await propertyService.getPropertyById(id);
        setProperty(data);
      } catch (err) {
        console.error("Failed to load property", err);
      } finally {
        setLoading(false);
      }
    };
    fetchProperty();
  }, [id]);

  // Track unique visitor and page view once property is resolved
  React.useEffect(() => {
    if (property && (property.id || id)) {
      analyticsService.trackPropertyVisit(property.id || String(id), property.title);
    }
  }, [property?.id, id]);

  const { user } = useAuth();
  const { toggleFavorite, isFavorite } = useUser();
  const navigate = useNavigate();
  const propertyId = String(id || '1');
  const canonicalId = property?.id || propertyId;
  const isFav = isFavorite(canonicalId);

  const displayImages = property?.images && property.images.length > 0 
    ? property.images 
    : [
        'https://images.unsplash.com/photo-1520250497591-112f2f40a3f4?q=80&w=800&auto=format&fit=crop',
        'https://images.unsplash.com/photo-1497366216548-37526070297c?q=80&w=800&auto=format&fit=crop',
        'https://images.unsplash.com/photo-1584132967334-10e028b03046?q=80&w=800&auto=format&fit=crop',
        'https://images.unsplash.com/photo-1566073771259-6a8506099945?q=80&w=800&auto=format&fit=crop'
      ];

  // Compress Unsplash/CDN property images cleanly while preserving uploaded asset URLs
  const galleryImages = displayImages.map((img) => optimizeImageUrl(img, 800, 70));

  const today = new Date().toISOString().split('T')[0];
  const [checkIn, setCheckIn] = useState('');
  const [checkOut, setCheckOut] = useState('');
  const [guests, setGuests] = useState(1);
  const [dateError, setDateError] = useState('');
  const [shareCopied, setShareCopied] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);

  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [showAllAmenities, setShowAllAmenities] = useState(false);
  const isProgrammaticScroll = React.useRef(false);

  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    if (isProgrammaticScroll.current) return;
    const container = e.currentTarget;
    const index = Math.round(container.scrollLeft / container.clientWidth);
    setActiveImageIndex(index);
  };

  const scrollToSlide = (index: number) => {
    const container = document.getElementById('mobile-image-slider');
    if (container) {
      isProgrammaticScroll.current = true;
      setActiveImageIndex(index);
      
      // Temporarily disable scroll snap to prevent Safari programmatic scroll bugs
      container.style.scrollSnapType = 'none';
      
      container.scrollTo({
        left: container.clientWidth * index
      });
      
      setTimeout(() => {
        container.style.scrollSnapType = 'x mandatory';
        isProgrammaticScroll.current = false;
      }, 150);
    }
  };

  const handleWhatsAppBooking = () => {
    if (!checkIn || !checkOut) {
      setDateError("Please select check-in and check-out dates first.");
      document.getElementById('inquiry-widget')?.scrollIntoView({ block: 'center' });
      return;
    }
    if (checkOut < checkIn) {
      setDateError("Check-out date must be after check-in date.");
      return;
    }
    setDateError('');
    
    if (!property) return;
    analyticsService.trackPropertyClick(property.id || propertyId, property.title, 'whatsapp_inquiry');
    const message = `Hello! I found your resort *${property.title}* on *StaySearch* and would like to inquire about a stay.\n\n*Booking Details:*\n- Check-in: ${checkIn}\n- Check-out: ${checkOut}\n- Guests: ${guests}\n\nPlease confirm availability! (Lead via StaySearch)`;
    
    const getWhatsAppNumber = (num?: string) => {
      if (!num) return "919987091858";
      const cleaned = num.replace(/[^0-9]/g, '');
      if (cleaned.length === 10) return "91" + cleaned;
      return cleaned;
    };
    
    const ownerPhoneNumber = getWhatsAppNumber(property?.contactNumber); 
    
    const whatsappUrl = `https://wa.me/${ownerPhoneNumber}?text=${encodeURIComponent(message)}`;
    window.open(whatsappUrl, '_blank');
  };

  const handleShare = async () => {
    const shareUrl = window.location.href;
    const shareTitle = property?.title ? `${property.title} | StaySearch` : 'StaySearch';
    try {
      if (navigator.share) {
        await navigator.share({
          title: shareTitle,
          text: `Check out ${property?.title || 'this stay'} on StaySearch`,
          url: shareUrl
        });
        return;
      }
    } catch {
      // User dismissed or Web Share unsupported; fall back to clipboard copy
    }
    try {
      await navigator.clipboard.writeText(shareUrl);
      setShareCopied(true);
      setTimeout(() => setShareCopied(false), 2500);
    } catch {
      // Ignore clipboard permission errors
    }
  };

  const handleSave = () => {
    if (!property) return;
    toggleFavorite({
      id: canonicalId,
      name: property.title,
      location: property.location,
      price: property.price,
      image: property.images?.[0] || 'https://images.unsplash.com/photo-1520250497591-112f2f40a3f4?q=80&w=800&auto=format&fit=crop',
      type: property.type || 'Resort',
      rating: property.rating
    });
  };


  // Determine breadcrumb destination dynamically
  const getBreadcrumbLocation = () => {
    if (!property || !property.location) return { label: 'Stays', query: '' };
    
    const loc = cleanLocation(property.location).toLowerCase();
    
    // List of known destinations to prioritize
    const knownDestinations = [
      { key: 'kelva beach', label: 'Kelva Beach' },
      { key: 'kelva', label: 'Kelva Beach' },
      { key: 'kelwa beach', label: 'Kelva Beach' },
      { key: 'kelwa', label: 'Kelva Beach' },
      { key: 'boisar', label: 'Boisar' },
      { key: 'palghar', label: 'Palghar' },
      { key: 'lonavala', label: 'Lonavala' },
      { key: 'khandala', label: 'Lonavala' },
      { key: 'alibaug', label: 'Alibaug' },
      { key: 'mahabaleshwar', label: 'Mahabaleshwar' },
      { key: 'igatpuri', label: 'Igatpuri' },
      { key: 'dahanu', label: 'Dahanu' },
      { key: 'karjat', label: 'Karjat' },
      { key: 'wada', label: 'Wada' },
      { key: 'saphale', label: 'Saphale' },
      { key: 'bordi', label: 'Bordi' }
    ];

    for (const dest of knownDestinations) {
      if (loc.includes(dest.key)) {
        return { label: dest.label, query: dest.label };
      }
    }

    // If no known destination matches, try to extract a clean name
    const parts = cleanLocation(property.location).split(',').map(p => p.trim());
    if (parts.length > 0) {
      let mainLoc = parts[parts.length - 1];
      // If the last part is too broad, grab the second-to-last
      if ((mainLoc.toLowerCase() === 'maharashtra' || mainLoc.toLowerCase() === 'india') && parts.length > 1) {
        mainLoc = parts[parts.length - 2];
      }
      return { label: mainLoc, query: mainLoc };
    }
    
    const cleaned = cleanLocation(property.location);
    return { label: cleaned, query: cleaned };
  };

  const { label: breadcrumbLabel, query: breadcrumbQuery } = getBreadcrumbLocation();

  const seoTitle = property 
    ? `${property.title} in ${property.location} | StaySearch` 
    : loading 
      ? "Loading Property... | StaySearch" 
      : "Property Not Found | StaySearch";

  const seoDescription = property
    ? `Book ${property.title} in ${property.location}. ${property.description.slice(0, 150)}... Features: ${property.amenities.join(', ')}. Price starts at ₹${property.price}/night.`
    : "Discover premium resorts, villas, and stays in Maharashtra on StaySearch.";

  const seoKeywords = property
    ? `${property.title}, resort in ${property.location}, stays in ${property.location}, book ${property.title}, staysearch ${property.location}, ${property.type || 'resort'} booking, amenities ${property.amenities.slice(0, 5).join(', ')}`
    : "Maharashtra resorts, premium stays, book resorts";

  const seoImage = property?.images?.[0] || 'https://images.unsplash.com/photo-1520250497591-112f2f40a3f4?q=80&w=800&auto=format&fit=crop';

  const propertyUrl = `https://staysearch.in/property/${id}`;

  const hotelSchema = property ? {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "LodgingBusiness",
        "@id": propertyUrl,
        "name": property.title,
        "url": propertyUrl,
        "description": property.description,
        "image": property.images || [],
        "telephone": property.contactNumber || "+919987091858",
        "priceRange": `₹${property.price} per night`,
        "offers": {
          "@type": "Offer",
          "price": property.price,
          "priceCurrency": "INR",
          "availability": "https://schema.org/InStock",
          "url": propertyUrl
        },
        ...(property.rating ? {
          "aggregateRating": {
            "@type": "AggregateRating",
            "ratingValue": property.rating,
            "bestRating": 5
          }
        } : {}),
        "address": {
          "@type": "PostalAddress",
          "addressLocality": property.location,
          "addressRegion": "Maharashtra",
          "addressCountry": "IN"
        },
        "amenityFeature": (property.amenities || []).map(amenity => ({
          "@type": "LocationFeatureSpecification",
          "name": amenity,
          "value": true
        }))
      },
      {
        "@type": "BreadcrumbList",
        "itemListElement": [
          {
            "@type": "ListItem",
            "position": 1,
            "name": "Home",
            "item": "https://staysearch.in/"
          },
          {
            "@type": "ListItem",
            "position": 2,
            "name": `Stays in ${breadcrumbLabel}`,
            "item": `https://staysearch.in/search?dest=${encodeURIComponent(breadcrumbQuery)}`
          },
          {
            "@type": "ListItem",
            "position": 3,
            "name": property.title,
            "item": propertyUrl
          }
        ]
      }
    ]
  } : undefined;

  return (
    <div className="pt-20 md:pt-28 min-h-screen relative overflow-x-clip pb-24 md:pb-16 bg-gray-50">
      <SEO
        title={seoTitle}
        description={seoDescription}
        keywords={seoKeywords}
        canonical={propertyUrl}
        ogType="hotel"
        ogImage={seoImage}
        schema={hotelSchema}
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">

        {loading ? (
          <div className="flex justify-center items-center py-40">
            <div className="text-gray-500 text-xl font-bold uppercase tracking-widest">Loading property...</div>
          </div>
        ) : !property ? (
          <div className="flex flex-col justify-center items-center py-40 space-y-6">
            <div className="text-gray-500 text-xl font-bold uppercase tracking-widest">Property Not Found</div>
            <Link to="/search" className="bg-[#FF385C] hover:bg-[#E61E4D] px-6 py-3 rounded-full text-white font-bold uppercase tracking-widest text-xs transition-colors shadow-lg">Back to Stays</Link>
          </div>
        ) : (
          <>
            {/* Breadcrumb & Actions */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6 py-4 px-6 bg-white rounded-2xl border border-gray-200 mt-6 shadow-sm">
              <div className="flex flex-wrap items-center gap-2 text-[10px] sm:text-xs font-bold uppercase tracking-widest text-gray-500">
                <Link to="/" className="hover:text-[#FF385C] transition-colors">Home</Link>
                <span>/</span>
                <Link to={`/search?dest=${encodeURIComponent(breadcrumbQuery)}`} className="hover:text-[#FF385C] transition-colors">{breadcrumbLabel}</Link>
                <span>/</span>
                <span className="text-[#222222] truncate max-w-[150px] sm:max-w-none">{property.title}</span>
              </div>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between md:justify-end gap-4 w-full md:w-auto border-t border-gray-100 pt-3 md:pt-0 md:border-t-0">
                <Link to="/search" className="flex items-center justify-center gap-2 text-[#FF385C] hover:text-[#E61E4D] transition-colors text-[10px] sm:text-xs font-bold uppercase tracking-wider bg-rose-50 px-4 py-2 rounded-full border border-rose-200 w-full sm:w-auto text-center">
                  Explore More Stays
                </Link>
                <div className="flex items-center justify-center gap-6 w-full sm:w-auto">
                  <button
                    type="button"
                    onClick={handleShare}
                    className={`flex items-center gap-2 transition-colors text-[10px] sm:text-xs font-bold uppercase tracking-wider cursor-pointer ${shareCopied ? 'text-emerald-600' : 'text-gray-600 hover:text-[#222222]'}`}
                  >
                    {shareCopied ? <Check className="w-4 h-4" /> : <Share className="w-4 h-4" />}
                    {shareCopied ? 'Link Copied' : 'Share'}
                  </button>
                  <button type="button" onClick={handleSave} className={`flex items-center gap-2 text-[10px] sm:text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer ${isFav ? 'text-red-500' : 'text-gray-600 hover:text-red-400'}`}>
                    <Heart className={`w-4 h-4 ${isFav ? 'fill-red-500' : ''}`} /> {isFav ? 'Saved' : 'Save'}
                  </button>
                </div>
              </div>
            </div>

            {/* Title Section */}
            <div className="mb-8">
              <div className="flex flex-wrap items-center gap-2 sm:gap-3 mb-4">
                {property.isVerified === true && (
                  <span className="bg-green-500/10 text-green-700 px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider flex items-center gap-1 border border-green-500/20">
                    <ShieldCheck className="w-3 h-3" /> Verified Stay
                  </span>
                )}
                {isPureVegProperty(property) && (
                  <span className="bg-emerald-600 text-white px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider flex items-center gap-1 border border-emerald-500 shadow-sm">
                    🌱 100% Pure Veg
                  </span>
                )}
                <span className="bg-rose-50 text-[#FF385C] px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider border border-[#FF385C]/20">
                  {property.type || 'Resort'}
                </span>
                {property.isFeatured && (
                  <span className="bg-amber-500/10 text-amber-700 px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider border border-amber-500/20">
                    ★ Premium Choice
                  </span>
                )}
              </div>
              <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight text-[#222222] mb-4 leading-tight">{property.title}</h1>
              <div className="flex flex-wrap items-center gap-3 sm:gap-4 text-xs sm:text-sm font-bold text-gray-700">
                {formatRating(property.rating) ? (
                  <>
                    <div className="flex items-center gap-1">
                      <Star className="w-4 h-4 text-amber-500 fill-amber-500" />
                      <span>{formatRating(property.rating)}</span>
                    </div>
                    <div className="hidden sm:block w-1 h-1 rounded-full bg-emerald-950/20" />
                  </>
                ) : null}
                <button
                  type="button"
                  onClick={() => document.getElementById('location-map')?.scrollIntoView({ block: 'center' })}
                  className="flex items-center gap-1 cursor-pointer hover:text-[#222222] transition-colors"
                >
                  <MapPin className="w-4 h-4 text-[#FF385C]" />
                  <span className="underline">{property.location}</span>
                </button>
              </div>
            </div>

            {/* Mobile Image Slider */}
            <div className="md:hidden relative w-full mb-8">
              <div 
                id="mobile-image-slider"
                onScroll={handleScroll}
                className="flex overflow-x-auto snap-x snap-mandatory scrollbar-none aspect-[16/10] rounded-3xl"
                style={{
                  msOverflowStyle: 'none',
                  scrollbarWidth: 'none',
                }}
              >
                {galleryImages.map((img, idx) => (
                  <div
                    key={idx}
                    onClick={() => setLightboxIndex(idx)}
                    className="min-w-full h-full snap-start relative flex-shrink-0 rounded-3xl overflow-hidden border border-gray-200 shadow-md cursor-pointer"
                  >
                    <img src={img} alt={`${property.title} - ${idx + 1}`} decoding="async" onError={handleImageError} className="w-full h-full object-cover" />
                    <div className="absolute inset-0 bg-gradient-to-t from-emerald-950/40 via-transparent to-transparent pointer-events-none" />
                  </div>
                ))}
              </div>
              
              {/* Photo counter badge on mobile */}
              <div className="absolute top-3 right-3 z-20 bg-black/60 backdrop-blur-md text-white text-[10px] font-bold px-2.5 py-1 rounded-full border border-white/15">
                {activeImageIndex + 1} / {galleryImages.length}
              </div>
              
              {/* Dot Indicators */}
              {galleryImages.length > 1 && (
                <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-2 z-20 bg-white/80 backdrop-blur-md px-3 py-1.5 rounded-full border border-gray-200 shadow-sm">
                  {galleryImages.map((_, idx) => (
                    <button
                      key={idx}
                      onClick={() => scrollToSlide(idx)}
                      className={`h-1.5 rounded-full transition-all duration-300 ${activeImageIndex === idx ? 'bg-[#FF385C] w-3' : 'bg-emerald-950/25 w-1.5'}`}
                      aria-label={`Go to slide ${idx + 1}`}
                    />
                  ))}
                </div>
              )}
  
              {/* Arrow Buttons */}
              {galleryImages.length > 1 && (
                <>
                  <button
                    onClick={() => scrollToSlide(Math.max(0, activeImageIndex - 1))}
                    disabled={activeImageIndex === 0}
                    className={`absolute left-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/90 backdrop-blur-md border border-gray-200 flex items-center justify-center text-[#222222] transition-opacity ${activeImageIndex === 0 ? 'opacity-0 pointer-events-none' : 'opacity-100'}`}
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => scrollToSlide(Math.min(galleryImages.length - 1, activeImageIndex + 1))}
                    disabled={activeImageIndex === galleryImages.length - 1}
                    className={`absolute right-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/90 backdrop-blur-md border border-gray-200 flex items-center justify-center text-[#222222] transition-opacity ${activeImageIndex === galleryImages.length - 1 ? 'opacity-0 pointer-events-none' : 'opacity-100'}`}
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </>
              )}
            </div>

            {/* Mobile Thumbnail Strip - Shows all 5 images at once */}
            {galleryImages.length > 1 && (
              <div className="flex md:hidden gap-2 overflow-x-auto py-2 px-1 scrollbar-none mt-2 justify-center shrink-0">
                {galleryImages.map((img, idx) => (
                  <button
                    key={idx}
                    onClick={() => scrollToSlide(idx)}
                    className={`w-14 h-11 rounded-lg overflow-hidden flex-shrink-0 border-2 transition-all cursor-pointer ${
                      activeImageIndex === idx ? 'border-[#FF385C] scale-105 shadow-sm' : 'border-gray-250/60 opacity-60'
                    }`}
                  >
                    <img src={optimizeImageUrl(img, 240, 60)} loading="lazy" decoding="async" onError={handleImageError} className="w-full h-full object-cover" alt={`Thumbnail ${idx + 1}`} />
                  </button>
                ))}
              </div>
            )}
 
            {/* Desktop Image Gallery */}
            <div className="hidden md:block mb-12">
              {galleryImages.length === 1 && (
                <div onClick={() => setLightboxIndex(0)} className="h-[58vh] rounded-3xl overflow-hidden border border-gray-200 shadow-md relative group cursor-pointer">
                  <img src={galleryImages[0]} alt="Main" decoding="async" onError={handleImageError} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" />
                  <div className="absolute inset-0 bg-gradient-to-t from-emerald-950/30 to-transparent pointer-events-none" />
                </div>
              )}
              {galleryImages.length === 2 && (
                <div className="grid grid-cols-2 gap-4 h-[58vh]">
                  <div onClick={() => setLightboxIndex(0)} className="rounded-3xl overflow-hidden border border-gray-200 shadow-md relative group cursor-pointer">
                    <img src={galleryImages[0]} alt="Main" decoding="async" onError={handleImageError} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" />
                    <div className="absolute inset-0 bg-gradient-to-t from-emerald-950/30 to-transparent pointer-events-none" />
                  </div>
                  <div onClick={() => setLightboxIndex(1)} className="rounded-3xl overflow-hidden border border-gray-200 shadow-md relative group cursor-pointer">
                    <img src={galleryImages[1]} alt="Gallery 1" decoding="async" onError={handleImageError} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" />
                  </div>
                </div>
              )}
              {galleryImages.length === 3 && (
                <div className="grid grid-cols-3 gap-4 h-[58vh]">
                  <div onClick={() => setLightboxIndex(0)} className="col-span-2 rounded-3xl overflow-hidden border border-gray-200 shadow-md relative group cursor-pointer">
                    <img src={galleryImages[0]} alt="Main" decoding="async" onError={handleImageError} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" />
                    <div className="absolute inset-0 bg-gradient-to-t from-emerald-950/30 to-transparent pointer-events-none" />
                  </div>
                  <div className="grid grid-rows-2 gap-4">
                    <div onClick={() => setLightboxIndex(1)} className="rounded-3xl overflow-hidden border border-gray-200 shadow-md relative group cursor-pointer">
                      <img src={galleryImages[1]} alt="Gallery 1" decoding="async" onError={handleImageError} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" />
                    </div>
                    <div onClick={() => setLightboxIndex(2)} className="rounded-3xl overflow-hidden border border-gray-200 shadow-md relative group cursor-pointer">
                      <img src={galleryImages[2]} alt="Gallery 2" decoding="async" onError={handleImageError} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" />
                    </div>
                  </div>
                </div>
              )}
              {galleryImages.length >= 4 && (
                <div className="grid grid-cols-4 gap-4 h-[58vh] relative">
                  <div onClick={() => setLightboxIndex(0)} className="col-span-2 row-span-2 rounded-3xl overflow-hidden relative group border border-gray-200 shadow-md cursor-pointer">
                    <img src={galleryImages[0]} alt="Main" decoding="async" onError={handleImageError} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" />
                    <div className="absolute inset-0 bg-gradient-to-t from-emerald-950/30 to-transparent pointer-events-none" />
                  </div>
                  <div onClick={() => setLightboxIndex(1)} className="rounded-3xl overflow-hidden relative group border border-gray-200 shadow-md cursor-pointer">
                    <img src={galleryImages[1]} alt="Gallery 1" decoding="async" onError={handleImageError} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" />
                  </div>
                  <div onClick={() => setLightboxIndex(2)} className="rounded-3xl overflow-hidden relative group border border-gray-200 shadow-md cursor-pointer">
                    <img src={galleryImages[2]} alt="Gallery 2" decoding="async" onError={handleImageError} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" />
                  </div>
                  <div onClick={() => setLightboxIndex(3)} className="col-span-2 rounded-3xl overflow-hidden relative group border border-gray-200 shadow-md cursor-pointer">
                    <img src={galleryImages[3]} alt="Gallery 3" decoding="async" onError={handleImageError} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" />
                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); setLightboxIndex(0); }}
                      className="absolute bottom-4 right-4 bg-white/95 hover:bg-white text-[#222222] border border-gray-200 px-4 py-2 rounded-xl font-bold text-xs shadow-lg transition-all cursor-pointer"
                    >
                      View all {galleryImages.length} photos
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Content Breakdown */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 lg:gap-12">

              {/* Left Column - Details */}
              <div className="lg:col-span-2 space-y-12">

                {/* Description */}
                <section
                  className="bg-white p-6 sm:p-8 rounded-3xl border border-gray-200 shadow-md"
                >
                  <h2 className="text-2xl font-bold tracking-tight text-[#222222] mb-6">About this property</h2>
                  <p className="text-gray-600 leading-relaxed text-lg font-light mb-8">
                    {property.description}
                  </p>

                  {/* 4 Small Option Boxes */}
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4 pt-6 border-t border-gray-200">
                    {/* Box 1: Contact Number */}
                    <a 
                      href={`https://wa.me/${property.contactNumber ? (property.contactNumber.replace(/[^0-9]/g, '').length === 10 ? '91' + property.contactNumber.replace(/[^0-9]/g, '') : property.contactNumber.replace(/[^0-9]/g, '')) : '919987091858'}?text=${encodeURIComponent(`Hello! I found your contact on StaySearch regarding *${property.title}*.`)}`} 
                      target="_blank" 
                      rel="noopener noreferrer" 
                      onClick={() => analyticsService.trackPropertyClick(property.id || propertyId, property.title, 'contact_number')}
                      className="flex flex-col items-center justify-center p-3.5 sm:p-4 bg-gray-50/55 border border-gray-200 hover:border-[#FF385C]/40 rounded-2xl hover:bg-rose-50/40 transition-all text-center group"
                    >
                      <div className="w-10 h-10 rounded-full bg-rose-50 flex items-center justify-center mb-2 group-hover:scale-110 transition-transform">
                        <Phone className="w-5 h-5 text-[#FF385C]" />
                      </div>
                      <span className="text-[10px] font-bold text-gray-500 uppercase tracking-widest">Contact Number</span>
                      <span className="text-xs text-[#222222] mt-1 font-semibold truncate max-w-full">{property.contactNumber || 'Not Available'}</span>
                    </a>

                    {/* Box 2: Website Link */}
                    <a 
                      href={property.websiteLink ? (property.websiteLink.startsWith('http') ? property.websiteLink : `https://${property.websiteLink}`) : '#'} 
                      target="_blank" 
                      rel="noopener noreferrer" 
                      onClick={e => {
                        if (!property.websiteLink) { e.preventDefault(); return; }
                        analyticsService.trackPropertyClick(property.id || propertyId, property.title, 'website_link');
                      }}
                      className={`flex flex-col items-center justify-center p-3.5 sm:p-4 bg-gray-50/55 border border-gray-200 hover:border-[#FF385C]/40 rounded-2xl hover:bg-rose-50/40 transition-all text-center group ${!property.websiteLink ? 'opacity-50 cursor-not-allowed' : ''}`}
                    >
                      <div className="w-10 h-10 rounded-full bg-rose-50 flex items-center justify-center mb-2 group-hover:scale-110 transition-transform">
                        <Globe className="w-5 h-5 text-[#FF385C]" />
                      </div>
                      <span className="text-[10px] font-bold text-gray-500 uppercase tracking-widest">Website Link</span>
                      <span className="text-xs text-[#222222] mt-1 font-semibold truncate max-w-full">{property.websiteLink ? 'Visit Website' : 'Not Available'}</span>
                    </a>

                    {/* Box 3: GMB Profile */}
                    <a 
                      href={property.googleMyBusiness ? (property.googleMyBusiness.startsWith('http') ? property.googleMyBusiness : `https://${property.googleMyBusiness}`) : '#'} 
                      target="_blank" 
                      rel="noopener noreferrer" 
                      onClick={e => {
                        if (!property.googleMyBusiness) { e.preventDefault(); return; }
                        analyticsService.trackPropertyClick(property.id || propertyId, property.title, 'gmb_profile');
                      }}
                      className={`flex flex-col items-center justify-center p-3.5 sm:p-4 bg-gray-50/55 border border-gray-200 hover:border-[#FF385C]/40 rounded-2xl hover:bg-rose-50/40 transition-all text-center group ${!property.googleMyBusiness ? 'opacity-50 cursor-not-allowed' : ''}`}
                    >
                      <div className="w-10 h-10 rounded-full bg-rose-50 flex items-center justify-center mb-2 group-hover:scale-110 transition-transform">
                        <MapPin className="w-5 h-5 text-[#FF385C]" />
                      </div>
                      <span className="text-[10px] font-bold text-gray-500 uppercase tracking-widest">GMB Profile</span>
                      <span className="text-xs text-[#222222] mt-1 font-semibold truncate max-w-full">{property.googleMyBusiness ? 'Recent Reviews' : 'Not Available'}</span>
                    </a>

                    {/* Box 4: Instagram Profile */}
                    <a 
                      href={property.instagramProfile ? (property.instagramProfile.startsWith('http') ? property.instagramProfile : `https://instagram.com/${property.instagramProfile.replace('@', '')}`) : '#'} 
                      target="_blank" 
                      rel="noopener noreferrer" 
                      onClick={e => {
                        if (!property.instagramProfile) { e.preventDefault(); return; }
                        analyticsService.trackPropertyClick(property.id || propertyId, property.title, 'instagram_profile');
                      }}
                      className={`flex flex-col items-center justify-center p-3.5 sm:p-4 bg-gray-50/55 border border-gray-200 hover:border-[#FF385C]/40 rounded-2xl hover:bg-rose-50/40 transition-all text-center group ${!property.instagramProfile ? 'opacity-50 cursor-not-allowed' : ''}`}
                    >
                      <div className="w-10 h-10 rounded-full bg-rose-50 flex items-center justify-center mb-2 group-hover:scale-110 transition-transform">
                        <Instagram className="w-5 h-5 text-[#FF385C]" />
                      </div>
                      <span className="text-[10px] font-bold text-gray-500 uppercase tracking-widest">Instagram</span>
                      <span className="text-xs text-[#222222] mt-1 font-semibold truncate max-w-full">{property.instagramProfile ? 'View Profile' : 'Not Available'}</span>
                    </a>
                  </div>
                </section>

                {/* Amenities */}
                <section
                  className="bg-white p-6 sm:p-8 rounded-3xl border border-gray-200 shadow-md"
                >
                  <h2 className="text-2xl font-bold tracking-tight text-[#222222] mb-8">What this place offers</h2>
                  <div className="grid grid-cols-1 xs:grid-cols-2 sm:grid-cols-2 gap-y-4 sm:gap-y-6 gap-x-4 sm:gap-x-8">
                    {(showAllAmenities ? (property.amenities || []) : (property.amenities || []).slice(0, 6)).map(amenity => (
                      <div key={amenity} className="flex items-center gap-3 sm:gap-4 text-gray-700 font-medium text-sm sm:text-base">
                        <div className="p-2 bg-gray-50/80 rounded-xl border border-gray-200 flex-shrink-0">
                          {/* Simplified icon selection based on amenity name */}
                          {amenity.includes('WiFi') ? <Wifi className="w-4 h-4 sm:w-5 sm:h-5 text-[#FF385C]" /> :
                            amenity.includes('Air') ? <Wind className="w-4 h-4 sm:w-5 sm:h-5 text-[#FF385C]" /> :
                              amenity.includes('Parking') ? <Car className="w-4 h-4 sm:w-5 sm:h-5 text-[#FF385C]" /> :
                                amenity.includes('Restaurant') ? <Coffee className="w-4 h-4 sm:w-5 sm:h-5 text-[#FF385C]" /> :
                                  <Check className="w-4 h-4 sm:w-5 sm:h-5 text-[#FF385C]" />}
                        </div>
                        {amenity}
                      </div>
                    ))}
                  </div>
                  {(property.amenities || []).length > 6 && (
                    <button
                      type="button"
                      onClick={() => setShowAllAmenities(!showAllAmenities)}
                      className="mt-8 border border-emerald-950/20 text-[#222222] px-6 sm:px-8 py-3.5 rounded-full font-bold uppercase tracking-widest text-xs hover:bg-gray-50 transition-colors shadow-sm w-full sm:w-auto cursor-pointer"
                    >
                      {showAllAmenities ? 'Show fewer amenities' : `Show all ${(property.amenities || []).length} amenities`}
                    </button>
                  )}
                </section>

                {/* Resort Policy & Specifications */}
                <section
                  className="bg-white p-6 sm:p-8 rounded-3xl border border-gray-200 shadow-md"
                >
                  <h2 className="text-2xl font-bold tracking-tight text-[#222222] mb-6">Resort Policy & Specifications</h2>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-6 mb-8 border-b border-gray-200 pb-6">
                    <div>
                      <p className="text-gray-400 text-[10px] font-bold uppercase tracking-widest mb-1">Max Capacity</p>
                      <p className="text-[#222222] font-bold text-base sm:text-lg">{property.maxGuests || 4} Guests</p>
                    </div>
                    <div>
                      <p className="text-gray-400 text-[10px] font-bold uppercase tracking-widest mb-1">Rooms & Baths</p>
                      <p className="text-[#222222] font-bold text-base sm:text-lg">
                        {property.bedrooms || 2} BR / {property.bathrooms || 2} BA
                      </p>
                    </div>
                    <div>
                      <p className="text-gray-400 text-[10px] font-bold uppercase tracking-widest mb-1">Timings</p>
                      <p className="text-[#222222] font-bold text-xs sm:text-sm">
                        In: {property.checkInTime || '12:00 PM'}<br/>
                        Out: {property.checkOutTime || '10:00 AM'}
                      </p>
                    </div>
                    <div>
                      <p className="text-gray-400 text-[10px] font-bold uppercase tracking-widest mb-1">Food Options</p>
                      <p className="text-[#222222] font-bold text-base sm:text-lg">
                        {property.foodType === 'Veg' ? 'Veg Only' : property.foodType === 'Non-Veg' ? 'Non-Veg Only' : 'Veg & Non-Veg'}
                      </p>
                    </div>
                  </div>

                  {property.rules && property.rules.length > 0 ? (
                    <div>
                      <h3 className="text-[#222222] font-bold text-sm uppercase tracking-wider mb-4">House Rules & Guidelines</h3>
                      <ul className="space-y-2">
                        {property.rules.map((rule, idx) => (
                          <li key={idx} className="text-gray-600 text-sm flex items-start gap-2">
                            <span className="w-1.5 h-1.5 rounded-full bg-[#FF385C] mt-2 flex-shrink-0" />
                            {rule}
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : (
                    <div>
                      <h3 className="text-[#222222] font-bold text-sm uppercase tracking-wider mb-4">House Rules & Guidelines</h3>
                      <ul className="space-y-2 text-gray-500 text-sm">
                        <li className="flex items-start gap-2">Standard check-in guidelines apply. Proper ID proof required during check-in.</li>
                        <li className="flex items-start gap-2">Couples and families are welcome. Respect local neighborhood policies.</li>
                      </ul>
                    </div>
                  )}
                </section>

                {/* Location (Map Placeholder) */}
                <section
                  id="location-map"
                  className="bg-white p-6 sm:p-8 rounded-3xl border border-gray-200 shadow-md"
                >
                  <h2 className="text-2xl font-bold tracking-tight text-[#222222] mb-6">Where you'll be</h2>
                  <div className="h-64 sm:h-96 w-full rounded-2xl overflow-hidden border border-gray-200 shadow-sm relative z-10">
                    <iframe
                      width="100%"
                      height="100%"
                      title="Google Maps"
                      loading="lazy"
                      src={property.mapsUrl && property.mapsUrl.includes('google.com/maps') && (property.mapsUrl.includes('/embed') || property.mapsUrl.includes('pb='))
                        ? property.mapsUrl
                        : `https://maps.google.com/maps?q=${encodeURIComponent(property.title + ', ' + property.location)}&t=&z=14&ie=UTF8&iwloc=&output=embed`
                      }
                      className="border-0 w-full h-full"
                    />
                  </div>
                  {property.mapsUrl && (
                    <div className="mt-4 flex justify-end">
                      <a 
                        href={property.mapsUrl} 
                        target="_blank" 
                        rel="noopener noreferrer" 
                        onClick={() => analyticsService.trackPropertyClick(property.id || propertyId, property.title, 'google_maps')}
                        className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-[#FF385C] hover:text-[#FF385C]/80 transition-colors"
                      >
                        Open in Google Maps &rarr;
                      </a>
                    </div>
                  )}
                </section>

              </div>

              {/* Right Column - Inquiry Widget */}
              <div id="inquiry-widget" className="lg:col-span-1 relative">
                <div className="sticky top-32 bg-white rounded-3xl shadow-[0_8px_30px_rgba(9,26,17,0.08)] border border-gray-200 p-6 sm:p-8">
                  <div className="mb-6">
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="text-xl font-bold text-[#222222]">Inquire Stay</h3>
                      {formatRating(property.rating) ? (
                        <div className="flex items-center gap-1 text-sm font-bold text-[#222222]">
                          <Star className="w-4 h-4 text-amber-500 fill-amber-500" />
                          {formatRating(property.rating)}
                        </div>
                      ) : null}
                    </div>
                    
                    {/* Price & Package Includes */}
                    <div className="mt-2 bg-gray-50 border border-gray-200 rounded-2xl p-4">
                      <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">Standard Pricing</p>
                      <div className="flex items-baseline gap-1.5">
                        <span className="text-2xl font-black text-[#222222]">₹{property.price}</span>
                        <span className="text-xs text-gray-500 font-bold">
                          {property.type?.toLowerCase() === 'villa' ? 'per night' : 'Per Person'}
                        </span>
                      </div>
                      
                      {/* Package Includes Info */}
                      <div className="mt-3 pt-3 border-t border-gray-100 space-y-2">
                        <p className="text-[9px] font-bold text-[#FF385C] uppercase tracking-wider mb-1">Package Includes:</p>
                        {property.type?.toLowerCase() === 'villa' ? (
                          <>
                            <div className="flex items-center gap-2 text-xs text-gray-700">
                              <span className="w-1.5 h-1.5 rounded-full bg-[#FF385C] flex-shrink-0" />
                              <span>Stay</span>
                            </div>
                            <div className="flex items-center gap-2 text-xs text-gray-700">
                              <span className="w-1.5 h-1.5 rounded-full bg-[#FF385C] flex-shrink-0" />
                              <span>Indoor/ Outdoor Activities</span>
                            </div>
                          </>
                        ) : (
                          <>
                            <div className="flex items-center gap-2 text-xs text-gray-700">
                              <span className="w-1.5 h-1.5 rounded-full bg-[#FF385C] flex-shrink-0" />
                              <span>Stay</span>
                            </div>
                            <div className="flex items-center gap-2 text-xs text-gray-700">
                              <span className="w-1.5 h-1.5 rounded-full bg-[#FF385C] flex-shrink-0" />
                              <span>All Meal Plan</span>
                            </div>
                            <div className="flex items-center gap-2 text-xs text-gray-700">
                              <span className="w-1.5 h-1.5 rounded-full bg-[#FF385C] flex-shrink-0" />
                              <span>Indoor/ Outdoor Activities</span>
                            </div>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Form elements */}
                  <div className="border border-gray-200 rounded-2xl overflow-hidden mb-5 bg-gray-50/40">
                    <div className="flex border-b border-gray-200">
                      <div className="w-1/2 p-4 border-r border-gray-200">
                        <label className="text-[10px] font-bold uppercase tracking-widest text-[#FF385C] block mb-2">Check-in</label>
                        <input
                          type="date"
                          min={today}
                          value={checkIn}
                          onChange={(e) => {
                            const val = e.target.value;
                            setCheckIn(val);
                            setDateError('');
                            if (checkOut && val > checkOut) {
                              setCheckOut('');
                            }
                          }}
                          className="w-full outline-none text-sm bg-transparent text-[#222222] focus:text-[#FF385C]"
                          style={{ colorScheme: 'light' }}
                        />
                      </div>
                      <div className="w-1/2 p-4">
                        <label className="text-[10px] font-bold uppercase tracking-widest text-[#FF385C] block mb-2">Check-out</label>
                        <input
                          type="date"
                          min={checkIn || today}
                          value={checkOut}
                          onChange={(e) => {
                            setCheckOut(e.target.value);
                            setDateError('');
                          }}
                          className="w-full outline-none text-sm bg-transparent text-[#222222] focus:text-[#FF385C]"
                          style={{ colorScheme: 'light' }}
                        />
                      </div>
                    </div>
                    <div className="p-4">
                      <label className="text-[10px] font-bold uppercase tracking-widest text-[#FF385C] block mb-2">Guests</label>
                      <select value={guests} onChange={(e) => setGuests(Number(e.target.value))} className="w-full outline-none text-sm bg-transparent text-[#222222] border-none focus:ring-0 cursor-pointer">
                        {Array.from({ length: Math.max(property.maxGuests || 10, 20) }, (_, i) => i + 1).map((num) => (
                          <option key={num} value={num} className="bg-white text-[#222222]">
                            {num} {num === 1 ? 'Guest' : 'Guests'}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {dateError && (
                    <p role="alert" className="mb-4 text-xs font-semibold text-rose-600 bg-rose-50 border border-rose-200 rounded-xl px-3.5 py-2.5">
                      {dateError}
                    </p>
                  )}

                  <div className="mb-6">
                    <button onClick={handleWhatsAppBooking} className="w-full bg-[#25D366] hover:bg-[#25D366]/90 text-white py-4 rounded-xl font-bold uppercase tracking-wider text-sm transition-all shadow-[0_0_20px_rgba(37,211,102,0.15)] hover:shadow-[0_0_30px_rgba(37,211,102,0.3)] flex items-center justify-center gap-2 border border-[#25D366]/50">
                      <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/></svg>
                      Inquire via WhatsApp
                    </button>
                  </div>

                  <p className="text-center text-xs font-medium text-gray-500 leading-relaxed">
                    Prices Are Subject To Change, So We Always Suggest Checking Directly With The Property To Confirm Rates And Book Your Stay.
                  </p>
                </div>
              </div>

            </div>
          </>
        )}
      </div>

      {/* Mobile Sticky Booking Bar */}
      {property && !loading && (
        <div className="fixed bottom-0 left-0 right-0 bg-white/95 backdrop-blur-lg border-t border-gray-200 p-4 z-50 flex items-center justify-between md:hidden shadow-[0_-10px_30px_rgba(9,26,17,0.08)]">
          <div>
            <p className="text-gray-400 text-[10px] font-bold uppercase tracking-widest">Starting from</p>
            <p className="text-[#222222] font-bold text-lg">
              ₹{property.price}{' '}
              <span className="text-xs text-gray-500 font-normal">
                {property.type?.toLowerCase() === 'villa' ? 'per night' : 'Per Person'}
              </span>
            </p>
          </div>
          <button 
            onClick={() => {
              const widget = document.getElementById('inquiry-widget');
              if (widget) {
                widget.scrollIntoView({ block: 'center' });
              }
            }}
            className="bg-[#25D366] hover:bg-[#25D366]/90 text-white px-6 py-3 rounded-xl font-bold uppercase tracking-wider text-xs transition-all shadow-[0_0_15px_rgba(37,211,102,0.15)] flex items-center gap-2"
          >
            <Phone className="w-4 h-4" /> Inquire Now
          </button>
        </div>
      )}

      {/* Fullscreen Photo Gallery Lightbox Modal */}
      {lightboxIndex !== null && (
        <div
          className="fixed inset-0 z-[100] bg-black/95 backdrop-blur-md flex flex-col items-center justify-center p-4"
          onClick={() => setLightboxIndex(null)}
        >
          <div className="w-full max-w-5xl flex items-center justify-between text-white mb-4 px-2">
            <span className="text-xs font-bold uppercase tracking-widest text-white/70">
              {property?.title} • {lightboxIndex + 1} of {galleryImages.length}
            </span>
            <button
              onClick={() => setLightboxIndex(null)}
              aria-label="Close photo viewer"
              className="p-2 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
          <div className="relative w-full max-w-5xl h-[70vh] flex items-center justify-center" onClick={e => e.stopPropagation()}>
            <img
              src={galleryImages[lightboxIndex]}
              alt={`${property?.title} photo ${lightboxIndex + 1}`}
              onError={handleImageError}
              className="max-h-full max-w-full object-contain rounded-2xl shadow-2xl"
            />
            {galleryImages.length > 1 && (
              <>
                <button
                  onClick={() => setLightboxIndex((lightboxIndex - 1 + galleryImages.length) % galleryImages.length)}
                  className="absolute left-2 sm:left-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/15 hover:bg-white/30 text-white flex items-center justify-center backdrop-blur-md transition-all cursor-pointer"
                  aria-label="Previous photo"
                >
                  <ChevronLeft className="w-6 h-6" />
                </button>
                <button
                  onClick={() => setLightboxIndex((lightboxIndex + 1) % galleryImages.length)}
                  className="absolute right-2 sm:right-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/15 hover:bg-white/30 text-white flex items-center justify-center backdrop-blur-md transition-all cursor-pointer"
                  aria-label="Next photo"
                >
                  <ChevronRight className="w-6 h-6" />
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
