import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { MapPin, Clock, QrCode, BarChart3, ArrowRight, ShieldCheck, Utensils } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import api from '../api/axios';
import { useSocket } from '../context/SocketContext';
import { useLanguage } from '../context/LanguageContext';

export default function HomePage() {
  const { user } = useAuth();
  const { socket } = useSocket();
  const { t } = useLanguage();
  const [impact, setImpact] = useState(null);
  const [impactError, setImpactError] = useState('');

  useEffect(() => {
    const loadImpact = () =>
      api.get('/impact/summary')
        .then(({ data }) => {
          setImpact(data.totals);
          setImpactError('');
        })
        .catch(() => setImpactError('Live impact counters are temporarily unavailable.'));
    loadImpact();
    if (!socket) return undefined;
    socket.on('impact:updated', loadImpact);
    return () => socket.off('impact:updated', loadImpact);
  }, [socket]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-16">
      <section className="grid lg:grid-cols-2 gap-10 items-center">
        <div className="space-y-6">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            {t('heroEyebrow')}
          </div>
          <h1 className="text-4xl sm:text-5xl font-extrabold text-slate-900 tracking-tight leading-tight">
            {t('heroTitle')}{' '}
            <span className="text-emerald-600">{t('heroAccent')}</span>
          </h1>
          <p className="text-lg text-slate-600 leading-relaxed">
            {t('heroDescription')}
          </p>
          <div className="flex flex-wrap gap-3">
            <Link
              to="/map"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-emerald-600 text-white font-semibold hover:bg-emerald-700 shadow-sm transition"
            >
              <MapPin className="w-4 h-4" />
              {t('exploreMap')}
              <ArrowRight className="w-4 h-4" />
            </Link>
            {user?.role === 'donor' ? (
              <Link
                to="/post-food"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white border border-slate-300 text-slate-800 font-semibold hover:bg-slate-50 transition"
              >
                <Utensils className="w-4 h-4" />
                {t('postFood')}
              </Link>
            ) : !user ? (
              <Link
                to="/register"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white border border-slate-300 text-slate-800 font-semibold hover:bg-slate-50 transition"
              >
                {t('registerOrganization')}
              </Link>
            ) : (
              <Link
                to="/impact"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white border border-slate-300 text-slate-800 font-semibold hover:bg-slate-50 transition"
              >
                <BarChart3 className="w-4 h-4" />
                {t('impact')}
              </Link>
            )}
          </div>
        </div>

        <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 sm:p-8 space-y-6">
          <h2 className="text-lg font-bold text-slate-900">{t('howItWorks')}</h2>
          <div className="space-y-4">
            {[
              {
                icon: Clock,
                title: t('workflow1Title'),
                desc: t('workflow1Description'),
              },
              {
                icon: MapPin,
                title: t('workflow2Title'),
                desc: t('workflow2Description'),
              },
              {
                icon: QrCode,
                title: t('workflow3Title'),
                desc: t('workflow3Description'),
              },
              {
                icon: ShieldCheck,
                title: t('workflow4Title'),
                desc: t('workflow4Description'),
              },
            ].map((item) => (
              <div key={item.title} className="flex gap-4 items-start p-3 rounded-2xl bg-slate-50">
                <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                  <item.icon className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-semibold text-slate-900 text-sm">{item.title}</h3>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="grid sm:grid-cols-3 gap-4" aria-label="Community impact">
        {[
          [t('mealsSaved'), impact?.mealsSaved],
          [t('foodRescued'), impact?.kgRescued, 'kg'],
          [t('co2Avoided'), impact?.co2AvoidedKg, 'kg'],
        ].map(([label, value, unit]) => (
          <div key={label} className="rounded-2xl bg-white border border-slate-200 p-5 text-center shadow-sm">
            <p className="text-3xl font-extrabold text-emerald-700">
              {impact ? `${Number(value || 0).toLocaleString()}${unit ? ` ${unit}` : ''}` : '—'}
            </p>
            <p className="text-sm text-slate-500 mt-1">{label}</p>
          </div>
        ))}
        {impactError && <p className="sm:col-span-3 text-center text-xs text-amber-700">{impactError}</p>}
      </section>
    </div>
  );
}
