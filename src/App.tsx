import React, { Suspense, lazy } from "react";
import { BrowserRouter as Router, Routes, Route, useLocation } from "react-router-dom";
import Navbar from "./components/layout/Navbar";
import Footer from "./components/layout/Footer";
import MobileBottomNav from "./components/layout/MobileBottomNav";
import ScrollToTop from "./components/ScrollToTop";
import PageLoader from "./components/PageLoader";
import { AuthProvider } from "./context/AuthContext";
import { UserProvider } from "./context/UserContext";

// Code-split routes for instant initial page load
const Home = lazy(() => import("./pages/Home"));
const PropertyDetails = lazy(() => import("./pages/PropertyDetails"));
const SearchResults = lazy(() => import("./pages/SearchResults"));
const Dashboard = lazy(() => import("./pages/Dashboard"));
const Destinations = lazy(() => import("./pages/Destinations"));
const PremiumStays = lazy(() => import("./pages/PremiumStays"));
const CompareResorts = lazy(() => import("./pages/CompareResorts"));
const Support = lazy(() => import("./pages/Support"));
const Auth = lazy(() => import("./pages/Auth"));
const AdminDashboard = lazy(() => import("./pages/AdminDashboard"));
const Blogs = lazy(() => import("./pages/Blogs"));

function AppContent() {
  const location = useLocation();
  const showFooter = location.pathname !== "/search";
  const isPropertyPage = location.pathname.startsWith("/property/");
  const showMobileBottomNav = !isPropertyPage;

  return (
    <div className="min-h-screen flex flex-col font-sans relative overflow-x-clip bg-[#f4f7f5] pb-20 md:pb-0">
      <Navbar />
      <main className="flex-grow relative">
        <Suspense fallback={<PageLoader />}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/search" element={<SearchResults />} />
            <Route path="/property/:id" element={<PropertyDetails />} />
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/destinations" element={<Destinations />} />
            <Route path="/premium-stays" element={<PremiumStays />} />
            <Route path="/compare" element={<CompareResorts />} />
            <Route path="/support" element={<Support />} />
            <Route path="/auth" element={<Auth />} />
            <Route path="/admin" element={<AdminDashboard />} />
            <Route path="/pradeep" element={<AdminDashboard isPradeep={true} />} />
            <Route path="/blogs" element={<Blogs />} />
            <Route path="/blogs/:id" element={<Blogs />} />
          </Routes>
        </Suspense>
      </main>
      {showFooter && <Footer />}
      {showMobileBottomNav && <MobileBottomNav />}
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <UserProvider>
        <Router>
          <ScrollToTop />
          <AppContent />
        </Router>
      </UserProvider>
    </AuthProvider>
  );
}
