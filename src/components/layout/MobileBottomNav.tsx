import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Home, Search, User, MapPin, BookOpen } from 'lucide-react';

export default function MobileBottomNav() {
  const location = useLocation();

  const isActive = (path: string) => {
    if (path === '/') return location.pathname === '/';
    return location.pathname.startsWith(path);
  };

  return (
    <nav aria-label="Mobile navigation" className="fixed bottom-0 left-0 right-0 z-40 md:hidden bg-white/95 backdrop-blur-lg border-t border-gray-200/80 shadow-[0_-6px_24px_rgba(0,0,0,0.07)] px-2 pt-1.5 pb-[max(0.45rem,env(safe-area-inset-bottom))] flex items-center justify-around">
      <Link 
        to="/" 
        className={`flex flex-col items-center gap-0.5 px-3 py-1.5 rounded-2xl transition-all active:scale-95 ${
          isActive('/') && location.pathname === '/' ? 'text-[#FF385C] bg-rose-50/80 font-black' : 'text-gray-500 hover:text-gray-900 font-semibold'
        }`}
      >
        <Home className="w-5 h-5" />
        <span className="text-[9px] uppercase tracking-wider">Home</span>
      </Link>

      <Link 
        to="/search" 
        className={`flex flex-col items-center gap-0.5 px-3 py-1.5 rounded-2xl transition-all active:scale-95 ${
          isActive('/search') ? 'text-[#FF385C] bg-rose-50/80 font-black' : 'text-gray-500 hover:text-gray-900 font-semibold'
        }`}
      >
        <Search className="w-5 h-5" />
        <span className="text-[9px] uppercase tracking-wider">Search</span>
      </Link>

      <Link 
        to="/destinations" 
        className={`flex flex-col items-center gap-0.5 px-3 py-1.5 rounded-2xl transition-all active:scale-95 ${
          isActive('/destinations') ? 'text-[#FF385C] bg-rose-50/80 font-black' : 'text-gray-500 hover:text-gray-900 font-semibold'
        }`}
      >
        <MapPin className="w-5 h-5" />
        <span className="text-[9px] uppercase tracking-wider">Places</span>
      </Link>

      <Link 
        to="/blogs" 
        className={`flex flex-col items-center gap-0.5 px-3 py-1.5 rounded-2xl transition-all active:scale-95 relative ${
          isActive('/blogs') ? 'text-[#FF385C] bg-rose-50/80 font-black' : 'text-gray-500 hover:text-gray-900 font-semibold'
        }`}
      >
        <BookOpen className="w-5 h-5" />
        <span className="text-[9px] uppercase tracking-wider">Guides</span>
      </Link>

      <Link 
        to="/dashboard" 
        className={`flex flex-col items-center gap-0.5 px-3 py-1.5 rounded-2xl transition-all active:scale-95 ${
          isActive('/dashboard') || isActive('/auth') ? 'text-[#FF385C] bg-rose-50/80 font-black' : 'text-gray-500 hover:text-gray-900 font-semibold'
        }`}
      >
        <User className="w-5 h-5" />
        <span className="text-[9px] uppercase tracking-wider">Profile</span>
      </Link>
    </nav>
  );
}
