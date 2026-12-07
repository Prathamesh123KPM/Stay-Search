import React, { useState } from 'react';
import { ShieldCheck, Star, MapPin, Heart, ArrowRight, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useUser } from '../../context/UserContext';
import { propertyService, Property, isPureVegProperty } from '../../services/propertyService';
import { analyticsService } from '../../services/analyticsService';
import { formatRating, handleImageError, optimizeImageUrl } from '../../lib/utils';

export interface HomeStayCardProps {
  stay: Property;
  idx: number;
  isFavorite: (id: string) => boolean;
  toggleFavorite: (stay: any) => void;
}

export const HomeStayCard: React.FC<HomeStayCardProps> = ({ stay, idx, isFavorite, toggleFavorite }) => {
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  
  const imagesList = stay.images && stay.images.length > 0
    ? stay.images
    : ['https://images.unsplash.com/photo-1566073771259-6a8506099945?q=68&w=700&auto=format&fit=crop'];

  const handleNextImg = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setActiveImageIndex((prev) => (prev + 1) % imagesList.length);
  };

  const handlePrevImg = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setActiveImageIndex((prev) => (prev - 1 + imagesList.length) % imagesList.length);
  };

  const isGuestFavourite = stay.rating ? stay.rating >= 4.7 : false;

  const [loadAll, setLoadAll] = useState(false);

  return (
    <div
      className="group flex flex-col relative bg-white rounded-3xl border border-gray-200/90 shadow-[0_4px_20px_rgba(0,0,0,0.04)] hover:shadow-[0_14px_34px_rgba(9,26,17,0.1)] hover:border-rose-200 hover:-translate-y-1 transition-all duration-300 overflow-hidden"
      onMouseEnter={() => setLoadAll(true)}
      onTouchStart={() => setLoadAll(true)}
    >
      <Link
        to={`/property/${stay.id}`}
        onClick={() => stay.id && analyticsService.trackPropertyClick(stay.id, stay.title, 'card_click')}
        className="flex flex-col h-full"
      >
        {/* Visual Card Image Slideshow */}
        <div className="relative aspect-[16/11] w-full overflow-hidden bg-gray-100">
          {imagesList.map((imgUrl, i) => {
            if (i > 0 && !loadAll) return null;
            return (
              <img
                key={i}
                src={optimizeImageUrl(imgUrl, 600)}
                alt={`${stay.title} - ${i + 1}`}
                onError={handleImageError}
                className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-200 ${
                  activeImageIndex === i ? 'opacity-100' : 'opacity-0 pointer-events-none'
                } transition-transform duration-500 group-hover:scale-[1.03]`}
                loading={idx < 8 && i === 0 ? "eager" : "lazy"}
                fetchPriority={idx < 4 && i === 0 ? "high" : "auto"}
                decoding="async"
              />
            );
          })}
          <div className="absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-black/35 to-transparent pointer-events-none" />
          
          {/* Navigation Arrows */}
          {imagesList.length > 1 && (
            <>
              <button
                onClick={handlePrevImg}
                aria-label="Previous image"
                className="absolute left-3 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-white/95 shadow-md hover:bg-white flex items-center justify-center text-gray-800 opacity-90 md:opacity-0 md:group-hover:opacity-100 transition-opacity z-10 cursor-pointer border border-gray-100"
              >
                <span className="text-xs font-bold font-sans">←</span>
              </button>
              <button
                onClick={handleNextImg}
                aria-label="Next image"
                className="absolute right-3 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-white/95 shadow-md hover:bg-white flex items-center justify-center text-gray-800 opacity-90 md:opacity-0 md:group-hover:opacity-100 transition-opacity z-10 cursor-pointer border border-gray-100"
              >
                <span className="text-xs font-bold font-sans">→</span>
              </button>
            </>
          )}

          {/* Carousel Indicators Dots */}
          {imagesList.length > 1 && (
            <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-1.5 z-10 bg-black/25 backdrop-blur-xs px-2.5 py-1 rounded-full">
              {imagesList.map((_, i) => (
                <span 
                  key={i} 
                  className={`h-1.5 rounded-full transition-all ${
                    activeImageIndex === i ? 'bg-white w-3.5' : 'bg-white/55 w-1.5'
                  }`}
                />
              ))}
            </div>
          )}

          {/* Top-Left Badges */}
          <div className="absolute top-3 left-3 flex items-center flex-wrap gap-1.5 z-10 pr-10">
            {stay.isVerified === true && (
              <div className="bg-white/95 backdrop-blur-xs text-gray-900 border border-gray-150 text-[9px] font-black uppercase px-2.5 py-1 rounded-full shadow-sm flex items-center gap-1">
                <ShieldCheck className="w-3 h-3 text-green-600 fill-green-50" />
                Verified Stay
              </div>
            )}
            {isGuestFavourite && (
              <div className="bg-white/95 backdrop-blur-xs text-gray-900 border border-gray-100 text-[9px] font-black uppercase tracking-wider px-2.5 py-1 rounded-full shadow-sm">
                Guest favourite
              </div>
            )}
            {isPureVegProperty(stay) && (
              <div className="bg-emerald-600 text-white border border-emerald-500 text-[9px] font-black uppercase tracking-wider px-2.5 py-1 rounded-full shadow-sm">
                🌱 Pure Veg
              </div>
            )}
          </div>

          {/* Heart/Favorite Button */}
          <div className="absolute top-3 right-3 z-10">
            <button
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                toggleFavorite({
                  id: stay.id || '',
                  name: stay.title,
                  location: stay.location,
                  price: stay.price,
                  image: imagesList[0],
                  type: stay.type || 'Resort',
                  rating: stay.rating
                });
              }}
              aria-label="Save to favorites"
              className="w-8 h-8 rounded-full bg-black/30 backdrop-blur-xs border border-white/25 flex items-center justify-center transition-colors hover:bg-black/50 shadow-sm cursor-pointer"
            >
              <Heart className={`w-4 h-4 transition-colors ${isFavorite(stay.id || '') ? 'text-[#FF385C] fill-[#FF385C]' : 'text-white'}`} />
            </button>
          </div>
        </div>

        {/* Highlighted Card Body with Proper Spacing & Separation */}
        <div className="p-4 sm:p-5 flex flex-col flex-grow justify-between gap-3.5 text-left bg-white">
          <div className="space-y-2">
            {/* Row 1: Type Pill & Rating Badge */}
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center text-[10px] font-extrabold text-[#FF385C] uppercase tracking-widest bg-rose-50 border border-rose-100 px-2.5 py-0.5 rounded-full">
                {stay.type || 'Resort'}
              </span>
              {formatRating(stay.rating) ? (
                <div className="inline-flex items-center gap-1 text-xs font-extrabold text-amber-900 bg-amber-50 border border-amber-200/70 px-2.5 py-0.5 rounded-full shrink-0">
                  <Star className="w-3 h-3 text-amber-500 fill-amber-500" />
                  <span>{formatRating(stay.rating)}</span>
                </div>
              ) : null}
            </div>

            {/* Row 2: Highlighted Resort Name */}
            <h3 className="font-display font-extrabold text-lg sm:text-[17px] text-[#111827] leading-snug tracking-tight group-hover:text-[#FF385C] transition-colors line-clamp-1">
              {stay.title}
            </h3>

            {/* Row 3: Location */}
            <div className="flex items-center gap-1.5 text-gray-500 text-xs font-semibold">
              <MapPin className="w-3.5 h-3.5 text-[#FF385C] shrink-0" />
              <span className="truncate">{stay.location}</span>
            </div>
          </div>

          {/* Row 4: Separated Footer with Price & Action */}
          <div className="pt-3.5 border-t border-gray-100 flex items-center justify-between gap-2">
            <div className="flex items-baseline gap-1">
              <span className="font-black text-lg text-[#111827]">₹{stay.price.toLocaleString('en-IN')}</span>
              <span className="text-[11px] font-semibold text-gray-400">
                {stay.type?.toLowerCase() === 'villa' ? '/ night' : '/ person'}
              </span>
            </div>
            <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-gray-900 group-hover:bg-[#FF385C] text-white text-[10px] font-extrabold uppercase tracking-wider transition-colors shadow-xs shrink-0">
              View Stay <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
            </span>
          </div>
        </div>
      </Link>
    </div>
  );
}

export default function FeaturedStays() {
  const { toggleFavorite, isFavorite } = useUser();
  const [stays, setStays] = React.useState<Property[]>(() => {
    const data = propertyService.getLocalPropertiesSync();
    const featured = data.filter(p => p.isFeatured);
    const nonFeatured = data.filter(p => !p.isFeatured);
    return [...featured, ...nonFeatured].slice(0, 8);
  });
  const [loading, setLoading] = React.useState(() => {
    return propertyService.getLocalPropertiesSync().length === 0;
  });

  React.useEffect(() => {
    const fetchStays = async () => {
      try {
        const data = await propertyService.getAllProperties();
        const featured = data.filter(p => p.isFeatured);
        const nonFeatured = data.filter(p => !p.isFeatured);
        setStays([...featured, ...nonFeatured].slice(0, 8));
      } finally {
        setLoading(false);
      }
    };
    fetchStays();
  }, []);

  return (
    <section className="py-14 sm:py-20 relative z-10 bg-[#f6f8f7] border-y border-gray-200/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div
          className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8 sm:mb-10"
        >
          <div className="space-y-2">
            <div className="inline-flex items-center gap-1.5 py-1 px-3 bg-white border border-gray-200 rounded-full shadow-2xs">
              <Sparkles className="w-3 h-3 text-[#FF385C]" />
              <span className="text-[10px] font-black uppercase tracking-widest text-gray-700">Curated Collection</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-gray-900">
              Featured Resorts &amp; Premium Stays in Maharashtra
            </h2>
            <p className="text-gray-500 text-xs sm:text-sm max-w-2xl">
              Handpicked hotels, private pool villas, and coastal resorts near Mumbai &amp; Pune.
            </p>
          </div>
          <Link
            to="/search"
            className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#FF385C] bg-white hover:bg-[#FF385C] hover:text-white border border-rose-200 px-4 py-2.5 rounded-full transition-all shadow-xs shrink-0 w-fit"
          >
            Explore all stays <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {loading ? (
          <div className="flex justify-center py-20 text-gray-400 font-bold uppercase tracking-widest text-xs">Loading stays...</div>
        ) : stays.length > 0 ? (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 sm:gap-7">
              {stays.map((stay, idx) => (
                <HomeStayCard
                  key={stay.id}
                  stay={stay}
                  idx={idx}
                  isFavorite={isFavorite}
                  toggleFavorite={toggleFavorite}
                />
              ))}
            </div>
            <div className="mt-12 flex justify-center">
              <Link 
                to="/search" 
                className="bg-[#FF385C] hover:bg-[#E61E4D] text-white px-8 py-4 rounded-full font-bold uppercase tracking-widest text-xs transition-all shadow-lg hover:shadow-xl hover:scale-102 duration-300"
              >
                See All Listed Properties
              </Link>
            </div>
          </>
        ) : (
          <div className="text-center text-gray-400 py-12">No properties available.</div>
        )}
      </div>
    </section>
  );
}
