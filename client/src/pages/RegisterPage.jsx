import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import LocationPickerMap from '../components/LocationPickerMap';
import { DEFAULT_CENTER } from '../utils/constants';
import { useLanguage } from '../context/LanguageContext';

export default function RegisterPage() {
  const { register } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    phone: '',
    role: 'donor',
    organizationName: '',
    address: '',
    coordinates: DEFAULT_CENTER,
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const detectLocation = () => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition((pos) => {
      setForm((prev) => ({
        ...prev,
        coordinates: [Number(pos.coords.longitude.toFixed(6)), Number(pos.coords.latitude.toFixed(6))],
      }));
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const user = await register({
        ...form,
        lng: form.coordinates[0],
        lat: form.coordinates[1],
      });
      if (user.role === 'donor') navigate('/donor');
      else navigate('/receiver');
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto px-4 py-10">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8 space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{t('joinTitle')}</h1>
          <p className="text-sm text-slate-500 mt-1">
            {t('registerHint')}
          </p>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
            {error}
          </div>
        )}

        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setForm((p) => ({ ...p, role: 'donor' }))}
            className={`p-3.5 rounded-xl border text-left transition ${
              form.role === 'donor'
                ? 'border-emerald-600 bg-emerald-50/70 ring-1 ring-emerald-600'
                : 'border-slate-200 hover:bg-slate-50'
            }`}
          >
            <p className="font-semibold text-sm text-slate-900">{t('donorRole')}</p>
            <p className="text-xs text-slate-500 mt-0.5">Restaurants, hostels, canteens, wedding halls</p>
          </button>
          <button
            type="button"
            onClick={() => setForm((p) => ({ ...p, role: 'receiver' }))}
            className={`p-3.5 rounded-xl border text-left transition ${
              form.role === 'receiver'
                ? 'border-emerald-600 bg-emerald-50/70 ring-1 ring-emerald-600'
                : 'border-slate-200 hover:bg-slate-50'
            }`}
          >
            <p className="font-semibold text-sm text-slate-900">{t('receiverRole')}</p>
            <p className="text-xs text-slate-500 mt-0.5">NGOs, shelters, volunteer teams</p>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">{t('contactName')}</label>
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                placeholder="Full name"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">{t('email')}</label>
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                placeholder="contact@org.org"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">{t('password')}</label>
              <input
                type="password"
                required
                minLength={6}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                placeholder="Min 6 characters"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">{t('phone')}</label>
              <input
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                placeholder="+91 98450 00000"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">{t('organizationName')}</label>
              <input
                required
                value={form.organizationName}
                onChange={(e) => setForm({ ...form, organizationName: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                placeholder={form.role === 'donor' ? 'Sri Murugan Wedding Hall' : 'Pollachi Karuna NGO'}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Address</label>
              <input
                required
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                placeholder="Pollachi Main Rd, Tamil Nadu"
              />
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-sm font-medium text-slate-700">
                {t('pinLocation')} ({form.coordinates[1]}, {form.coordinates[0]})
              </label>
              <button
                type="button"
                onClick={detectLocation}
                className="text-xs font-semibold text-emerald-600 hover:underline"
              >
                {t('useGps')}
              </button>
            </div>
            <LocationPickerMap
              coordinates={form.coordinates}
              onChange={(coords) => setForm((prev) => ({ ...prev, coordinates: coords }))}
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 rounded-xl bg-emerald-600 text-white font-semibold hover:bg-emerald-700 disabled:opacity-60 transition text-sm"
          >
            {submitting ? t('createAccountProgress') : t('createAccount')}
          </button>
        </form>

        <p className="text-sm text-center text-slate-600">
          Already registered?{' '}
          <Link to="/login" className="text-emerald-600 font-semibold hover:underline">
            {t('signIn')}
          </Link>
        </p>
      </div>
    </div>
  );
}
