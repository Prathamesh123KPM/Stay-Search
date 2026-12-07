import React from 'react';

export default function PageLoader() {
  return (
    <div className="min-h-[70vh] flex flex-col items-center justify-center px-4 py-16">
      {/* Top sleek loading bar animation */}
      <div className="fixed top-0 left-0 right-0 h-1 bg-gradient-to-r from-[#FF385C] via-rose-400 to-[#FF385C] animate-pulse z-50 shadow-sm" />
      
      {/* Centered pulsing brand loader */}
      <div className="flex flex-col items-center gap-4">
        <div className="relative flex items-center justify-center">
          <div className="w-16 h-16 rounded-2xl bg-rose-50 border border-rose-100 flex items-center justify-center animate-pulse shadow-sm">
            <img 
              src="/logostay.jpg" 
              alt="StaySearch" 
              className="w-10 h-10 rounded-xl object-contain"
            />
          </div>
          <div className="absolute -inset-2 rounded-3xl border-2 border-[#FF385C]/20 border-t-[#FF385C] animate-spin" />
        </div>
        
        <div className="text-center space-y-1">
          <p className="text-sm font-bold text-gray-800 tracking-tight">StaySearch</p>
          <p className="text-xs text-gray-400 font-medium animate-pulse">Loading stays & verified insights...</p>
        </div>
      </div>
    </div>
  );
}
