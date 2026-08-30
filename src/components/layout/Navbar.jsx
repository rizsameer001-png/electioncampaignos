import React from 'react';
import { useAuth } from '../../context/AuthContext.jsx';
import { DynamicLogo } from '../common/DynamicLogo.jsx';
import {
  Bell,
  LogOut,
  Menu,
  X
} from 'lucide-react';

export const Navbar = ({
  onOpenAuthModal: propOnOpenAuthModal,
  activeView,
  setActiveView,
  toggleMobileMenu,
  isMobileMenuOpen
}) => {
  const { currentUser, role, logout, platformBranding, openAuthModal: contextOpenAuthModal } = useAuth();
  const openAuthModal = propOnOpenAuthModal || contextOpenAuthModal;

  return (
    <header className="sticky top-0 z-40 bg-white border-b border-slate-200 shadow-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between min-h-[4.5rem] py-2 sm:py-2.5">
          {/* Brand & Dynamic Logo (Left Side) */}
          <div className="flex items-center space-x-3">
            <button
              onClick={toggleMobileMenu}
              className="lg:hidden p-2 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100"
              aria-label="Toggle Navigation"
            >
              {isMobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
            <div
              onClick={() => setActiveView(role === 'public' ? 'public-landing' : 'dashboard')}
              className="cursor-pointer group hover:opacity-95 transition-opacity"
            >
              <DynamicLogo
                logoIcon={platformBranding?.logoIcon}
                logoUrl={platformBranding?.logoUrl}
                navbarLogoUrl={platformBranding?.navbarLogoUrl}
                brandName={platformBranding?.brandName}
                tagline={platformBranding?.tagline}
                showBrandName={platformBranding?.showNavBrandName !== false}
                showTagline={platformBranding?.showNavTagline !== false}
                size="nav"
              />
            </div>
          </div>

          {/* Right Action Menu */}
          <div className="flex items-center space-x-2 sm:space-x-3">
            {!currentUser ? (
              <div className="flex items-center space-x-2">
                <button
                  onClick={() => openAuthModal && openAuthModal('candidate-signin')}
                  className="px-3 py-1.5 text-xs font-black text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-xs transition-colors flex items-center space-x-1 cursor-pointer"
                  style={{ fontWeight: 800 }}
                >
                  <span>SignIn / SignUp</span>
                </button>
                <button
                  onClick={() => openAuthModal && openAuthModal('system')}
                  className="hidden md:inline-flex px-2.5 py-1.5 text-[11px] font-black text-slate-900 hover:text-purple-700 border border-slate-300 hover:border-purple-300 rounded-lg transition-colors cursor-pointer"
                  style={{ fontWeight: 800 }}
                >
                  System Login
                </button>
              </div>
            ) : (
              <div className="flex items-center space-x-2 pl-2 border-l border-slate-200">
                <div className="w-8 h-8 rounded-full bg-slate-200 overflow-hidden border border-slate-300">
                  {currentUser.profilePhotoUrl ? (
                    <img src={currentUser.profilePhotoUrl} alt={currentUser.name} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full bg-blue-100 text-blue-800 font-bold flex items-center justify-center text-xs">
                      {currentUser.name.charAt(0)}
                    </div>
                  )}
                </div>
                <div className="hidden lg:block text-left">
                  <p className="text-xs font-semibold text-slate-900 truncate max-w-[120px]">
                    {currentUser.name}
                  </p>
                  <p className="text-[10px] text-slate-500 truncate max-w-[120px]">
                    {currentUser.constituencyName || currentUser.role}
                  </p>
                </div>
                <button
                  onClick={logout}
                  className="p-1.5 text-slate-400 hover:text-red-600 rounded-lg hover:bg-slate-100 transition-colors"
                  title="Logout"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};
