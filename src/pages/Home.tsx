import React from 'react';
import Hero from './HomeSections/Hero';
import TrustSection from './HomeSections/TrustSection';
import FeaturedStays from './HomeSections/FeaturedStays';
import Destinations from './HomeSections/Destinations';
import WhatsAppCTA from './HomeSections/WhatsAppCTA';
import SEO from '../components/SEO';

export default function Home() {
  const homeSchema = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    "name": "Featured Weekend Getaways & Destinations in Maharashtra",
    "description": "Top weekend destinations and verified resort stays near Mumbai and Pune on StaySearch.",
    "itemListElement": [
      {
        "@type": "ListItem",
        "position": 1,
        "name": "Palghar & Kelva Beach Resorts",
        "url": "https://staysearch.in/search?dest=Palghar"
      },
      {
        "@type": "ListItem",
        "position": 2,
        "name": "Lonavala & Khandala Villas",
        "url": "https://staysearch.in/search?dest=Lonavala"
      },
      {
        "@type": "ListItem",
        "position": 3,
        "name": "Alibaug Beachfront Stays",
        "url": "https://staysearch.in/search?dest=Alibaug"
      },
      {
        "@type": "ListItem",
        "position": 4,
        "name": "Mahabaleshwar Strawberry Valley Stays",
        "url": "https://staysearch.in/search?dest=Mahabaleshwar"
      },
      {
        "@type": "ListItem",
        "position": 5,
        "name": "Igatpuri Mountain Resorts",
        "url": "https://staysearch.in/search?dest=Igatpuri"
      },
      {
        "@type": "ListItem",
        "position": 6,
        "name": "Dahanu Chikoo Farmstays",
        "url": "https://staysearch.in/search?dest=Dahanu"
      }
    ]
  };

  return (
    <div className="flex flex-col w-full">
      <SEO
        title="StaySearch - Book Premium Resorts, Rooms & Stays in Maharashtra"
        description="Discover and book the best resorts, private pool villas, beachfront cottages, pure veg stays, and weekend getaways across Maharashtra (Palghar, Kelva, Lonavala, Alibaug, Wada). Direct verified booking with StaySearch."
        keywords="Maharashtra resorts, book rooms Maharashtra, premium stays, beach resorts Palghar, Lonavala villas, hotel booking Maharashtra, budget villas Maharashtra, resort staycation near Mumbai, resorts near Pune, weekend getaways Maharashtra, staysearch"
        canonical="https://staysearch.in/"
        schema={homeSchema}
      />
      {/* 1. Hero - Instant clarity: book resorts in Maharashtra */}
      <Hero />
      {/* 2. Trust Section - Stats + verification badges */}
      <TrustSection />
      {/* 3. Featured Stays - Showcase actual properties */}
      <FeaturedStays />
      {/* 4. Trending Destinations - Internal links to key Maharashtra regions */}
      <Destinations />
      {/* 5. WhatsApp CTA - Floating inquiry button */}
      <WhatsAppCTA />
    </div>
  );
}
