import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { MapPin, ArrowRight, Search, Compass, X, Sparkles, BookOpen } from 'lucide-react';
import SEO from '../components/SEO';
import { DESTINATIONS_DATA, getDestinationStayCount } from '../lib/location';
import { propertyService, Property } from '../services/propertyService';
import { handleImageError, optimizeImageUrl } from '../lib/utils';

export default function Destinations() {
  const [searchQuery, setSearchQuery] = useState('');
  const [properties, setProperties] = useState<Property[]>(() => propertyService.getLocalPropertiesSync());

  useEffect(() => {
    let isMounted = true;
    propertyService.getAllProperties().then(data => {
      if (isMounted && data) {
        setProperties(data);
      }
    }).catch(err => {
      console.error('Failed to load properties for destinations', err);
    });
    return () => {
      isMounted = false;
    };
  }, []);

  const destinationsSchema = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "ItemList",
        "name": "Trending Destinations in Maharashtra",
        "description": "Top travel destinations and weekend getaways in Maharashtra featured on StaySearch.",
        "itemListElement": DESTINATIONS_DATA.map((dest, index) => {
          const count = getDestinationStayCount(properties, dest.name, dest.matchKeys);
          return {
            "@type": "ListItem",
            "position": index + 1,
            "name": dest.name,
            "description": `${dest.desc} (${count} ${count === 1 ? 'verified stay' : 'verified stays'} available)`,
            "url": `https://staysearch.in/search?dest=${encodeURIComponent(dest.name)}`
          };
        })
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
            "name": "Destinations in Maharashtra",
            "item": "https://staysearch.in/destinations"
          }
        ]
      }
    ]
  };

  const filteredDestinations = DESTINATIONS_DATA.filter(dest => 
    dest.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    dest.desc.toLowerCase().includes(searchQuery.toLowerCase()) ||
    dest.tags.some(tag => tag.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  return (
    <div className="pt-28 min-h-screen relative overflow-hidden pb-24 bg-[#fafafa] font-sans">
      <SEO
        title="Top Travel Destinations & Weekend Getaways in Maharashtra | StaySearch"
        description="Explore trending weekend getaways in Maharashtra. Find stays in Palghar, Lonavala, Alibaug, Mahabaleshwar, Igatpuri, Dahanu and book premium resorts."
        keywords="top holiday destinations Maharashtra, places to visit near Mumbai, weekend getaways Pune, Alibaug resorts, Lonavala travel, Palghar beach stays, Mahabaleshwar strawberries, Igatpuri hill station, staysearch"
        canonical="https://staysearch.in/destinations"
        schema={destinationsSchema}
      />
      <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-rose-500/5 blur-[150px] rounded-full pointer-events-none z-0" />
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        
        {/* Header */}
        <div className="text-center max-w-3xl mx-auto mb-12">
          <div className="inline-flex items-center gap-2 py-1.5 px-4 bg-rose-50 border border-rose-100 rounded-full mb-5">
            <Compass className="w-4 h-4 text-[#FF385C]" />
            <span className="text-[10px] font-black uppercase tracking-widest text-[#FF385C]">Maharashtra Escapes</span>
          </div>
          <h1 className="text-3xl md:text-5xl font-extrabold tracking-tight text-[#222222] mb-4">Trending Destinations</h1>
          <p className="text-gray-500 text-sm max-w-xl mx-auto leading-relaxed">
            From pristine Konkan beaches to misty Sahyadri valleys, find your next perfect weekend retreat.
          </p>
        </div>

        {/* Search Bar HUD */}
        <div className="max-w-md mx-auto mb-16 relative">
          <div className="relative flex items-center bg-white rounded-full border border-gray-200 shadow-sm hover:shadow-md transition-shadow py-2.5 px-5">
            <Search className="w-4 h-4 text-gray-400 shrink-0 mr-3" />
            <input 
              type="text"
              placeholder="Search destination, region or activity..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full text-xs font-medium text-gray-800 placeholder-gray-400 bg-transparent border-none outline-none focus:ring-0"
            />
            {searchQuery && (
              <button 
                onClick={() => setSearchQuery('')}
                className="p-1 hover:bg-gray-150 rounded-full text-gray-400 hover:text-gray-600 transition-colors cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Destinations Grid */}
        {filteredDestinations.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {filteredDestinations.map((dest) => {
              const stayCount = getDestinationStayCount(properties, dest.name, dest.matchKeys);
              return (
                <div key={dest.name}>
                  <Link 
                    to={`/search?dest=${dest.name}`} 
                    className="group relative h-[380px] rounded-3xl overflow-hidden block shadow-sm border border-gray-200 bg-white"
                  >
                    <img
                      src={optimizeImageUrl(dest.image, 600)}
                      alt={`${dest.name} resorts`}
                      onError={handleImageError}
                      loading="lazy"
                      decoding="async"
                      className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-transparent pointer-events-none" />
                    
                    {/* Stays Count Overlay Top-Left */}
                    <div className="absolute top-4 left-4">
                      <span className="flex items-center gap-1.5 text-[9px] font-black uppercase tracking-widest text-white bg-[#FF385C] px-3.5 py-1.5 rounded-full border border-white/10 shadow-sm">
                        <MapPin className="w-3 h-3" /> {stayCount} {stayCount === 1 ? 'Stay' : 'Stays'}
                      </span>
                    </div>

                    {/* Text Content Overlay Bottom */}
                    <div className="absolute bottom-6 left-6 right-6 text-left">
                      <p className="text-[10px] text-rose-300 font-extrabold uppercase tracking-widest mb-1.5">
                        {dest.region}
                      </p>
                      <h3 className="text-2xl font-black text-white mb-2">
                        {dest.name}
                      </h3>
                      <p className="text-white/70 text-xs font-light mb-4 line-clamp-2 leading-relaxed">
                        {dest.desc}
                      </p>

                      {/* Tags List */}
                      <div className="flex flex-wrap gap-1 mb-4">
                        {dest.tags.map(t => (
                          <span key={t} className="px-2 py-0.5 bg-white/10 backdrop-blur-xs border border-white/10 rounded-full text-[9px] font-bold text-white/95">
                            {t}
                          </span>
                        ))}
                      </div>

                      <div className="flex justify-end pt-1">
                        <span className="bg-white/15 backdrop-blur-xs p-2 rounded-full border border-white/10 text-white group-hover:bg-[#FF385C] group-hover:border-[#FF385C] group-hover:scale-115 transition-all duration-300">
                          <ArrowRight className="w-4 h-4" />
                        </span>
                      </div>
                    </div>
                  </Link>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="text-center py-16 bg-white rounded-3xl border border-gray-200 shadow-sm max-w-md mx-auto p-8">
            <Compass className="w-12 h-12 text-gray-300 mx-auto mb-4" />
            <h3 className="text-lg font-bold text-gray-900 mb-2">No Destinations Found</h3>
            <p className="text-xs text-gray-500 leading-relaxed">
              We couldn't find any destinations matching "{searchQuery}". Try searching for another name or tag.
            </p>
          </div>
        )}
        {/* Destination Travel Guides Section */}
        <div className="mt-20 pt-12 border-t border-gray-200">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-8 gap-4">
            <div>
              <div className="inline-flex items-center gap-1.5 py-1 px-3 bg-rose-50 border border-rose-100 rounded-full mb-2">
                <Sparkles className="w-3.5 h-3.5 text-[#FF385C]" />
                <span className="text-[10px] font-black uppercase tracking-widest text-[#FF385C]">Curated Travel Guides</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-[#222222]">Destination Guides &amp; Trip Itineraries</h2>
              <p className="text-gray-500 text-xs sm:text-sm mt-1">Read expert guides, resort pricing lists, and trip planners before you book.</p>
            </div>
            <Link to="/blogs" className="text-xs font-bold text-[#FF385C] hover:underline flex items-center gap-1">
              Browse all guides &rarr;
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <Link 
              to="/blogs/best-resorts-in-maharashtra-for-family-vacations" 
              className="group bg-white rounded-2xl border border-gray-200 overflow-hidden shadow-xs hover:shadow-lg transition-all flex flex-col"
            >
              <div className="h-44 overflow-hidden relative">
                <img 
                  src="https://images.unsplash.com/photo-1566073771259-6a8506099945?q=65&w=600&auto=format&fit=crop" 
                  alt="Best Resorts in Maharashtra for Family Vacations" 
                  onError={handleImageError}
                  loading="lazy"
                  decoding="async"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" 
                />
                <span className="absolute top-3 left-3 bg-[#FF385C] text-white text-[9px] font-black uppercase tracking-wider px-2.5 py-1 rounded-md">
                  Family Vacations
                </span>
              </div>
              <div className="p-5 flex-1 flex flex-col justify-between">
                <div>
                  <h3 className="font-extrabold text-sm text-[#222222] group-hover:text-[#FF385C] transition-colors line-clamp-2">
                    Best Resorts in Maharashtra for Family Vacations: Top Places to Stay &amp; Relax (2026 Guide)
                  </h3>
                  <p className="text-xs text-gray-500 mt-2 line-clamp-2 leading-relaxed">
                    Child-safe pools, pure veg &amp; Jain dining, sprawling lawns, and transparent rates across Kelva, Lonavala &amp; Alibaug.
                  </p>
                </div>
                <div className="mt-4 pt-3 border-t border-gray-100 flex items-center justify-between text-[11px] font-bold text-[#FF385C]">
                  <span>Read Guide</span>
                  <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                </div>
              </div>
            </Link>

            <Link 
              to="/blogs/best-weekend-getaways-near-mumbai-and-pune-resorts-villas" 
              className="group bg-white rounded-2xl border border-gray-200 overflow-hidden shadow-xs hover:shadow-lg transition-all flex flex-col"
            >
              <div className="h-44 overflow-hidden relative">
                <img 
                  src="https://images.unsplash.com/photo-1507525428034-b723cf961d3e?q=65&w=600&auto=format&fit=crop" 
                  alt="Best Weekend Getaways Near Mumbai and Pune" 
                  onError={handleImageError}
                  loading="lazy"
                  decoding="async"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" 
                />
                <span className="absolute top-3 left-3 bg-emerald-600 text-white text-[9px] font-black uppercase tracking-wider px-2.5 py-1 rounded-md">
                  Weekend Escapes
                </span>
              </div>
              <div className="p-5 flex-1 flex flex-col justify-between">
                <div>
                  <h3 className="font-extrabold text-sm text-[#222222] group-hover:text-[#FF385C] transition-colors line-clamp-2">
                    Best Weekend Getaways Near Mumbai &amp; Pune: Explore Beautiful Resorts &amp; Villas
                  </h3>
                  <p className="text-xs text-gray-500 mt-2 line-clamp-2 leading-relaxed">
                    Top 5 road trip corridors under 3 hours, beachfront stays, hill cabins &amp; luxury pool villas.
                  </p>
                </div>
                <div className="mt-4 pt-3 border-t border-gray-100 flex items-center justify-between text-[11px] font-bold text-[#FF385C]">
                  <span>Read Guide</span>
                  <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                </div>
              </div>
            </Link>

            <Link 
              to="/blogs/destination-wedding-venues-in-maharashtra-resorts-lawns" 
              className="group bg-white rounded-2xl border border-gray-200 overflow-hidden shadow-xs hover:shadow-lg transition-all flex flex-col"
            >
              <div className="h-44 overflow-hidden relative">
                <img 
                  src="https://images.unsplash.com/photo-1519741497674-611481863552?q=65&w=600&auto=format&fit=crop" 
                  alt="Destination Wedding Venues in Maharashtra" 
                  onError={handleImageError}
                  loading="lazy"
                  decoding="async"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" 
                />
                <span className="absolute top-3 left-3 bg-purple-600 text-white text-[9px] font-black uppercase tracking-wider px-2.5 py-1 rounded-md">
                  Wedding Venues
                </span>
              </div>
              <div className="p-5 flex-1 flex flex-col justify-between">
                <div>
                  <h3 className="font-extrabold text-sm text-[#222222] group-hover:text-[#FF385C] transition-colors line-clamp-2">
                    Best Destination Wedding Venues in Maharashtra: Resorts, Lawns &amp; Luxury Stays
                  </h3>
                  <p className="text-xs text-gray-500 mt-2 line-clamp-2 leading-relaxed">
                    Intimate resort buyouts, sprawling 2-acre lawns, pool decks &amp; direct host negotiations without agency markups.
                  </p>
                </div>
                <div className="mt-4 pt-3 border-t border-gray-100 flex items-center justify-between text-[11px] font-bold text-[#FF385C]">
                  <span>Read Guide</span>
                  <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                </div>
              </div>
            </Link>

            <Link 
              to="/blogs/palghar-tourism-places-to-visit-complete-guide" 
              className="group bg-white rounded-2xl border border-gray-200 overflow-hidden shadow-xs hover:shadow-lg transition-all flex flex-col"
            >
              <div className="h-44 overflow-hidden relative">
                <img 
                  src="https://images.unsplash.com/photo-1507525428034-b723cf961d3e?q=65&w=600&auto=format&fit=crop" 
                  alt="Palghar Tourism Places to Visit" 
                  onError={handleImageError}
                  loading="lazy"
                  decoding="async"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" 
                />
                <span className="absolute top-3 left-3 bg-emerald-700 text-white text-[9px] font-black uppercase tracking-wider px-2.5 py-1 rounded-md">
                  Palghar Tourism
                </span>
              </div>
              <div className="p-5 flex-1 flex flex-col justify-between">
                <div>
                  <h3 className="font-extrabold text-sm text-[#222222] group-hover:text-[#FF385C] transition-colors line-clamp-2">
                    Palghar Tourism: 15 Best Places to Visit, Forts &amp; Waterfalls (2026 Guide)
                  </h3>
                  <p className="text-xs text-gray-500 mt-2 line-clamp-2 leading-relaxed">
                    Explore Kelva &amp; Shirgaon beaches, sea forts, Kaldurg trek, and top verified resorts.
                  </p>
                </div>
                <div className="mt-4 pt-3 border-t border-gray-100 flex items-center justify-between text-[11px] font-bold text-[#FF385C]">
                  <span>Read Guide</span>
                  <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                </div>
              </div>
            </Link>

            <Link 
              to="/blogs/best-beaches-in-palghar-district-resorts-guide" 
              className="group bg-white rounded-2xl border border-gray-200 overflow-hidden shadow-xs hover:shadow-lg transition-all flex flex-col"
            >
              <div className="h-44 overflow-hidden relative">
                <img 
                  src="https://images.unsplash.com/photo-1519046904884-53103b34b206?q=65&w=600&auto=format&fit=crop" 
                  alt="Best Beaches in Palghar District" 
                  onError={handleImageError}
                  loading="lazy"
                  decoding="async"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" 
                />
                <span className="absolute top-3 left-3 bg-[#FF385C] text-white text-[9px] font-black uppercase tracking-wider px-2.5 py-1 rounded-md">
                  Coastal Beaches
                </span>
              </div>
              <div className="p-5 flex-1 flex flex-col justify-between">
                <div>
                  <h3 className="font-extrabold text-sm text-[#222222] group-hover:text-[#FF385C] transition-colors line-clamp-2">
                    Top 7 Pristine Beaches in Palghar District for a Peaceful Weekend
                  </h3>
                  <p className="text-xs text-gray-500 mt-2 line-clamp-2 leading-relaxed">
                    Golden sands, whispering Suru pines, water sports, and beachside pool cottages.
                  </p>
                </div>
                <div className="mt-4 pt-3 border-t border-gray-100 flex items-center justify-between text-[11px] font-bold text-[#FF385C]">
                  <span>Read Guide</span>
                  <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                </div>
              </div>
            </Link>

            <Link 
              to="/blogs/best-resorts-in-lonavala-with-swimming-pool" 
              className="group bg-white rounded-2xl border border-gray-200 overflow-hidden shadow-xs hover:shadow-lg transition-all flex flex-col"
            >
              <div className="h-44 overflow-hidden relative">
                <img 
                  src="https://images.unsplash.com/photo-1580587771525-78b9dba3b914?q=65&w=600&auto=format&fit=crop" 
                  alt="Lonavala Resorts with Swimming Pool" 
                  onError={handleImageError}
                  loading="lazy"
                  decoding="async"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" 
                />
                <span className="absolute top-3 left-3 bg-purple-700 text-white text-[9px] font-black uppercase tracking-wider px-2.5 py-1 rounded-md">
                  Hill Stations
                </span>
              </div>
              <div className="p-5 flex-1 flex flex-col justify-between">
                <div>
                  <h3 className="font-extrabold text-sm text-[#222222] group-hover:text-[#FF385C] transition-colors line-clamp-2">
                    11 Best Resorts in Lonavala &amp; Khandala with Swimming Pool (2026 Price List)
                  </h3>
                  <p className="text-xs text-gray-500 mt-2 line-clamp-2 leading-relaxed">
                    Explore luxury private pool villas, hilltop family resorts, and valley view retreats.
                  </p>
                </div>
                <div className="mt-4 pt-3 border-t border-gray-100 flex items-center justify-between text-[11px] font-bold text-[#FF385C]">
                  <span>Read Guide</span>
                  <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                </div>
              </div>
            </Link>
          </div>
        </div>

      </div>
    </div>
  );
}
