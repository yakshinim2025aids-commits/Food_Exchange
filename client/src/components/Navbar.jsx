import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Leaf, MapPin, PackageCheck, BarChart3, ShieldCheck, LogOut, Menu, X, QrCode } from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const { language, setLanguage, t } = useLanguage();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const verificationStatus = user?.role === 'admin'
    ? 'verified'
    : user?.verificationStatus || (user?.isVerified ? 'verified' : 'pending');

  const navLinkClass = ({ isActive }) =>
    `inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition ${
      isActive ? 'bg-emerald-50 text-emerald-700' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
    }`;

  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2 font-bold text-lg text-slate-900">
          <span className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center shadow-sm">
            <Leaf className="w-5 h-5" />
          </span>
          <span>FoodBridge</span>
        </Link>

        <nav className="hidden md:flex items-center gap-1">
          <NavLink to="/" className={navLinkClass}>
            {t('home')}
          </NavLink>
          <NavLink to="/receiver" className={navLinkClass}>
            <MapPin className="w-4 h-4" />
            {t('liveMap')}
          </NavLink>
          <NavLink to="/impact" className={navLinkClass}>
            <BarChart3 className="w-4 h-4" />
            {t('impact')}
          </NavLink>
          {user?.role === 'donor' && (
            <NavLink to="/donor" className={navLinkClass}>
              <PackageCheck className="w-4 h-4" />
              {t('donorDashboard')}
            </NavLink>
          )}
          {user && (
            <NavLink to="/pickups" className={navLinkClass}>
              <QrCode className="w-4 h-4" />
              {t('pickups')}
            </NavLink>
          )}
          {user?.role === 'admin' && (
            <NavLink to="/admin" className={navLinkClass}>
              <ShieldCheck className="w-4 h-4" />
              {t('admin')}
            </NavLink>
          )}
        </nav>

        <div className="hidden md:flex items-center gap-3">
          {user ? (
            <>
              <div className="text-right">
                <p className="text-sm font-semibold text-slate-800 leading-tight">
                  {user.organizationName || user.name}
                </p>
                <div className="flex items-center justify-end gap-1.5 text-xs text-slate-500">
                  <span className="capitalize">{user.role}</span>
                  {user.role !== 'admin' && (
                    <span
                      className={`px-1.5 py-0.5 rounded-full text-[10px] font-semibold uppercase ${
                        verificationStatus === 'verified'
                          ? 'bg-emerald-100 text-emerald-700'
                          : verificationStatus === 'rejected'
                            ? 'bg-rose-100 text-rose-700'
                            : 'bg-amber-100 text-amber-700'
                      }`}
                    >
                      {verificationStatus}
                    </span>
                  )}
                </div>
              </div>
              <button
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium text-slate-600 hover:bg-slate-100"
              >
                <LogOut className="w-4 h-4" />
                {t('logout')}
              </button>
            </>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                to="/login"
                className="px-4 py-2 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-100"
              >
                {t('signIn')}
              </Link>
              <Link
                to="/register"
                className="px-4 py-2 rounded-lg text-sm font-medium bg-emerald-600 text-white hover:bg-emerald-700 shadow-sm"
              >
                {t('joinExchange')}
              </Link>
            </div>
          )}
          <button
            type="button"
            onClick={() => setLanguage(language === 'en' ? 'ta' : 'en')}
            className="px-3 py-2 rounded-lg text-xs font-semibold text-emerald-700 border border-emerald-200 hover:bg-emerald-50"
            aria-label={language === 'en' ? 'தமிழுக்கு மாற்று' : 'Switch to English'}
          >
            {language === 'en' ? t('tamil') : t('english')}
          </button>
        </div>

        <button
          className="md:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100"
          onClick={() => setOpen((v) => !v)}
          aria-label="Toggle menu"
        >
          {open ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {open && (
        <div className="md:hidden border-t border-slate-200 bg-white px-4 py-3 space-y-1">
          <NavLink to="/" className={navLinkClass} onClick={() => setOpen(false)}>
            {t('home')}
          </NavLink>
          <NavLink to="/receiver" className={navLinkClass} onClick={() => setOpen(false)}>
            {t('liveMap')}
          </NavLink>
          <NavLink to="/impact" className={navLinkClass} onClick={() => setOpen(false)}>
            {t('impact')}
          </NavLink>
          {user?.role === 'donor' && (
            <NavLink to="/donor" className={navLinkClass} onClick={() => setOpen(false)}>
              {t('donorDashboard')}
            </NavLink>
          )}
          {user && (
            <NavLink to="/pickups" className={navLinkClass} onClick={() => setOpen(false)}>
              {t('pickups')}
            </NavLink>
          )}
          {user?.role === 'admin' && (
            <NavLink to="/admin" className={navLinkClass} onClick={() => setOpen(false)}>
                {t('admin')}
            </NavLink>
          )}
            <button
              type="button"
              onClick={() => setLanguage(language === 'en' ? 'ta' : 'en')}
              className="w-full text-left px-3 py-2 rounded-lg text-sm font-medium text-emerald-700"
            >
              {language === 'en' ? t('tamil') : t('english')}
            </button>
          <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
            {user ? (
              <button onClick={handleLogout} className="text-sm font-medium text-rose-600 py-1">
                {t('logout')} ({user.name})
              </button>
            ) : (
              <div className="flex gap-2">
                <Link to="/login" className="text-sm font-medium text-slate-700 px-3 py-1.5" onClick={() => setOpen(false)}>
                  {t('signIn')}
                </Link>
                <Link
                  to="/register"
                  className="text-sm font-medium bg-emerald-600 text-white px-3 py-1.5 rounded-lg"
                  onClick={() => setOpen(false)}
                >
                  {t('joinExchange')}
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
