import { useEffect, useState } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { Utensils, Scale, Leaf, PackageCheck, Award } from 'lucide-react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';

const COLORS = ['#059669', '#0ea5e9', '#f59e0b', '#8b5cf6', '#ec4899', '#14b8a6'];

export default function ImpactDashboardPage() {
  const { user } = useAuth();
  const { socket } = useSocket();
  const [data, setData] = useState(null);
  const [donorImpact, setDonorImpact] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const loadImpact = async () => {
      try {
        const [summary, personal] = await Promise.all([
          api.get('/impact/summary'),
          user?.role === 'donor' ? api.get(`/impact/donor/${user._id}`) : Promise.resolve(null),
        ]);
        setData(summary.data);
        setDonorImpact(personal?.data?.totals || null);
        setError('');
      } catch (err) {
        setError(err.response?.data?.message || 'Could not load impact analytics');
      } finally {
        setLoading(false);
      }
    };
    loadImpact();
    if (!socket) return undefined;
    socket.on('impact:updated', loadImpact);
    return () => socket.off('impact:updated', loadImpact);
  }, [socket, user?._id, user?.role]);

  if (loading) {
    return <div className="max-w-7xl mx-auto px-4 py-12 text-center text-slate-500">Loading impact analytics...</div>;
  }

  const totals = data?.totals || {};
  const timeseries = data?.timeseries || [];
  const byCategory = data?.byCategory || [];
  const donors = data?.leaderboard?.donors || [];
  const receivers = data?.leaderboard?.receivers || [];

  const kpis = [
    { label: 'Meals Saved', value: totals.mealsSaved ?? 0, icon: Utensils, color: 'text-emerald-600 bg-emerald-50' },
    { label: 'Food Rescued (kg)', value: totals.kgRescued ?? 0, icon: Scale, color: 'text-sky-600 bg-sky-50' },
    { label: 'CO₂ Avoided (kg)', value: totals.co2AvoidedKg ?? 0, icon: Leaf, color: 'text-teal-600 bg-teal-50' },
    { label: 'Verified Rescues', value: totals.pickupsCompleted ?? 0, icon: PackageCheck, color: 'text-amber-600 bg-amber-50' },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      {error && <div role="alert" className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">{error}</div>}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Social & Environmental Impact</h1>
          <p className="text-sm text-slate-500">
            Live cumulative metrics from QR-verified surplus food rescues ({totals.activeListings || 0} active listings •{' '}
            {totals.verifiedReceivers || 0} verified NGOs)
          </p>
        </div>
        {user?.role === 'donor' && (
          <div className="px-4 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800">
            Your Impact: {donorImpact?.mealsSaved || 0} meals • {donorImpact?.kgRescued || 0} kg •{' '}
            {donorImpact?.co2Saved || 0} kg CO₂e
          </div>
        )}
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map((k) => (
          <div key={k.label} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${k.color}`}>
              <k.icon className="w-5 h-5" />
            </div>
            <p className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-3">{k.value}</p>
            <p className="text-xs font-medium text-slate-500 mt-0.5">{k.label}</p>
          </div>
        ))}
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
          <h2 className="font-bold text-slate-900">Meals Saved & CO₂ Avoided Over Time</h2>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={timeseries}>
                <defs>
                  <linearGradient id="mealsGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#059669" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#059669" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="co2Grad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0ea5e9" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#0ea5e9" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend />
                <Area type="monotone" dataKey="mealsSaved" name="Meals Saved" stroke="#059669" fill="url(#mealsGrad)" strokeWidth={2} />
                <Area type="monotone" dataKey="co2AvoidedKg" name="CO₂ Avoided (kg)" stroke="#0ea5e9" fill="url(#co2Grad)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
          <h2 className="font-bold text-slate-900">Rescued Weight by Category (kg)</h2>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={byCategory}
                  dataKey="kgRescued"
                  nameKey="category"
                  cx="50%"
                  cy="50%"
                  innerRadius={52}
                  outerRadius={88}
                  paddingAngle={3}
                >
                  {byCategory.map((entry, idx) => (
                    <Cell key={entry.category} fill={COLORS[idx % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
        <h2 className="font-bold text-slate-900">Daily Surplus Weight Rescued (kg)</h2>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={timeseries}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="date" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip />
              <Bar dataKey="kgRescued" name="Kg Rescued" fill="#10b981" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
          <div className="flex items-center gap-2">
            <Award className="w-5 h-5 text-emerald-600" />
            <h2 className="font-bold text-slate-900">Top Food Donors</h2>
          </div>
          <div className="divide-y divide-slate-100">
            {donors.map((d, idx) => (
              <div key={d._id} className="py-2.5 flex items-center justify-between text-sm">
                <div>
                  <span className="font-bold text-slate-400 mr-2">#{idx + 1}</span>
                  <span className="font-semibold text-slate-800">{d.organizationName || d.name}</span>
                  <span className="text-xs text-slate-500 ml-2">({d.organizationType})</span>
                </div>
                <span className="font-bold text-emerald-700">{d.impactStats?.mealsSaved || 0} meals</span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
          <div className="flex items-center gap-2">
            <Award className="w-5 h-5 text-sky-600" />
            <h2 className="font-bold text-slate-900">Top Verified Receivers</h2>
          </div>
          <div className="divide-y divide-slate-100">
            {receivers.map((r, idx) => (
              <div key={r._id} className="py-2.5 flex items-center justify-between text-sm">
                <div>
                  <span className="font-bold text-slate-400 mr-2">#{idx + 1}</span>
                  <span className="font-semibold text-slate-800">{r.organizationName || r.name}</span>
                  <span className="text-xs text-slate-500 ml-2">({r.organizationType})</span>
                </div>
                <span className="font-bold text-sky-700">{r.impactStats?.mealsSaved || 0} meals</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
