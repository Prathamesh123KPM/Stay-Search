import React from 'react';
import { Mail, MessageSquare, Phone, MapPin, ChevronDown } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import SEO from '../components/SEO';
import { getStaySearchWhatsAppUrl } from '../config';

export default function Support() {
  const [openFaq, setOpenFaq] = React.useState<number | null>(0);

  const faqs = [
    {
      q: "How do I verify the quality of a property?",
      a: "Properties on StaySearch undergo verification checks for host identity, listed amenities (such as swimming pool, AC, WiFi), location accuracy, and host authenticity. Look for the 'Verified Stay' badge on listings that have completed our verification process."
    },
    {
      q: "What is your cancellation policy?",
      a: "Cancellation policies vary depending on the property owner's terms. Most stays offer flexible cancellation up to 48 hours or 7 days prior to check-in. Specific cancellation rules and refund percentages are clearly listed on each property details page."
    },
    {
      q: "Can I book corporate events or destination weddings?",
      a: "Yes! StaySearch partners with venue owners offering banquet halls, wedding lawns, and open grounds for corporate retreats, day outings, and destination weddings. You can contact property owners directly via WhatsApp or call to customize event packages."
    },
    {
      q: "How do I list my property on StaySearch?",
      a: "Property owners can click 'Become a Host' in the menu or visit the Host Dashboard. You can upload stay details, photos, pricing, key amenities (such as Pure Veg status), and contact numbers. Our team will review and publish your listing within 24 hours."
    },
    {
      q: "Are 100% Pure Vegetarian stays available?",
      a: "Yes! StaySearch features dedicated 100% Pure Veg properties (such as Suvidha Villa, Sukoon Glamping, Pearl Villa). Look for the green '🌱 Pure Veg' sticker badge on property cards to find pure vegetarian resorts and villas."
    }
  ];

  const contactSchema = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "ContactPage",
        "name": "StaySearch Contact Support",
        "description": "Get in touch with StaySearch support for assistance with resort bookings, custom packages, and partner listings.",
        "url": "https://staysearch.in/support",
        "mainEntity": {
          "@type": "Organization",
          "name": "StaySearch",
          "telephone": "+919987091858",
          "email": "hello@staysearch.com",
          "address": {
            "@type": "PostalAddress",
            "addressLocality": "Palghar City",
            "addressRegion": "Maharashtra",
            "postalCode": "401404",
            "addressCountry": "IN"
          }
        }
      },
      {
        "@type": "FAQPage",
        "mainEntity": faqs.map(faq => ({
          "@type": "Question",
          "name": faq.q,
          "acceptedAnswer": {
            "@type": "Answer",
            "text": faq.a
          }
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
            "name": "Contact & Support",
            "item": "https://staysearch.in/support"
          }
        ]
      }
    ]
  };

  return (
    <div className="pt-24 min-h-screen relative overflow-hidden pb-16 bg-[#fafafa]">
      <SEO
        title="Contact & Support | StaySearch Guest & Partner Help"
        description="Need help with your resort booking or listing your property? Contact StaySearch customer care. We are here to support guests and resort owners."
        keywords="contact StaySearch, customer care StaySearch, support StaySearch, hotel booking support, list property inquiry, staysearch help"
        canonical="https://staysearch.in/support"
        schema={contactSchema}
      />
      <div className="absolute top-0 right-0 w-[500px] h-[500px] hidden" />
      <div className="absolute bottom-0 left-0 w-[600px] h-[600px] hidden" />
      
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="text-center mb-16 mt-8">
          <div className="inline-flex items-center gap-2 py-1 px-4 bg-rose-50 border border-rose-100 rounded-full mb-6">
             <span className="w-2 h-2 rounded-full bg-[#FF385C]"></span>
             <span className="text-[10px] font-bold uppercase tracking-widest text-[#222222]/70">Help Center</span>
          </div>
          <h1 className="text-4xl md:text-6xl font-bold tracking-tight text-[#222222] mb-6">How can we help?</h1>
          <p className="text-[#222222]/60 text-lg">
            Whether you need help with a booking, have a question about a property, or want to list your stay, we're here.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-16">
          <a href="tel:+919987091858" className="block bg-white p-8 rounded-[2rem] border border-gray-200 shadow-sm group hover:bg-white/10 transition-colors cursor-pointer">
             <div className="w-14 h-14 bg-gray-100 rounded-2xl flex items-center justify-center mb-6 border border-gray-200 group-hover:bg-[#FF385C] transition-colors">
               <Phone className="w-6 h-6 text-[#222222]" />
             </div>
             <h3 className="text-xl font-bold text-[#222222] mb-3">Call Us</h3>
             <p className="text-[#222222]/60 text-sm mb-6">Available from 9 AM to 9 PM, all days of the week.</p>
             <p className="text-xl font-bold text-[#FF385C]">+91 99870 91858</p>
          </a>
          
          <a href={getStaySearchWhatsAppUrl('Hi StaySearch! I need assistance with bookings')} target="_blank" rel="noopener noreferrer" className="block bg-white p-8 rounded-[2rem] border border-gray-200 shadow-sm group hover:bg-white/10 transition-colors cursor-pointer">
             <div className="w-14 h-14 bg-gray-100 rounded-2xl flex items-center justify-center mb-6 border border-gray-200 group-hover:bg-green-500 transition-colors">
               <MessageSquare className="w-6 h-6 text-[#222222]" />
             </div>
             <h3 className="text-xl font-bold text-[#222222] mb-3">WhatsApp Support</h3>
             <p className="text-[#222222]/60 text-sm mb-6">Instant messaging for quick queries and bookings.</p>
             <p className="text-sm font-bold uppercase tracking-widest text-green-600">Message Us &rarr;</p>
          </a>
          
          <div className="bg-white p-8 rounded-[2rem] border border-gray-200 shadow-sm group hover:bg-white/10 transition-colors cursor-pointer">
             <div className="w-14 h-14 bg-gray-100 rounded-2xl flex items-center justify-center mb-6 border border-gray-200 group-hover:bg-blue-500 transition-colors">
               <Mail className="w-6 h-6 text-[#222222]" />
             </div>
             <h3 className="text-xl font-bold text-[#222222] mb-3">Email Us</h3>
             <p className="text-[#222222]/60 text-sm mb-6">Drop us a line and we'll get back to you within 24 hours.</p>
             <p className="text-lg font-bold text-[#222222]/90">hello@staysearch.com</p>
          </div>
          
          <div className="bg-white p-8 rounded-[2rem] border border-gray-200 shadow-sm group hover:bg-white/10 transition-colors">
             <div className="w-14 h-14 bg-gray-100 rounded-2xl flex items-center justify-center mb-6 border border-gray-200">
               <MapPin className="w-6 h-6 text-[#222222]" />
             </div>
             <h3 className="text-xl font-bold text-[#222222] mb-3">Office Location</h3>
             <p className="text-[#222222]/60 text-sm leading-relaxed">
               Palghar City, Maharashtra 401404
             </p>
          </div>
        </div>

        <div className="bg-white rounded-[2rem] border border-gray-200 p-8 shadow-sm text-center">
            <h2 className="text-2xl font-bold text-[#222222] mb-4">Frequently Asked Questions</h2>
            <p className="text-[#222222]/60 mb-8">Can't find the answer you're looking for? Reach out to our customer support team.</p>
            <div className="flex flex-col gap-3 text-left">
                {faqs.map((faq, i) => {
                  const isOpen = openFaq === i;
                  return (
                    <div 
                      key={i} 
                      onClick={() => setOpenFaq(isOpen ? null : i)}
                      className={`p-5 rounded-2xl border transition-all duration-300 cursor-pointer ${
                        isOpen ? 'bg-white border-[#FF385C]/30 shadow-md ring-1 ring-[#FF385C]/10' : 'bg-gray-50 hover:bg-gray-100/60 border-gray-200'
                      }`}
                    >
                       <div className="flex items-center justify-between gap-4">
                         <p className="text-[#222222] font-bold text-sm sm:text-base">{faq.q}</p>
                         <motion.div
                           animate={{ rotate: isOpen ? 180 : 0 }}
                           transition={{ duration: 0.2, ease: "easeInOut" }}
                           className="w-7 h-7 rounded-full bg-rose-50 flex items-center justify-center text-[#FF385C] shrink-0"
                         >
                           <ChevronDown className="w-4 h-4" />
                         </motion.div>
                       </div>
                       
                       <AnimatePresence initial={false}>
                         {isOpen && (
                           <motion.div
                             initial={{ opacity: 0, height: 0 }}
                             animate={{ opacity: 1, height: 'auto' }}
                             exit={{ opacity: 0, height: 0 }}
                             transition={{ duration: 0.25, ease: [0.04, 0.62, 0.23, 0.98] }}
                             className="overflow-hidden"
                           >
                             <p className="text-gray-600 text-xs sm:text-sm mt-3 pt-3 border-t border-gray-100 leading-relaxed">
                               {faq.a}
                             </p>
                           </motion.div>
                         )}
                       </AnimatePresence>
                    </div>
                  );
                })}
            </div>
        </div>
      </div>
    </div>
  );
}
