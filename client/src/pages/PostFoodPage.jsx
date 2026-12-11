import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Upload, Clock, Sparkles } from 'lucide-react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import LocationPickerMap from '../components/LocationPickerMap';
import { useLanguage } from '../context/LanguageContext';

const toLocalDatetimeInput = (hoursAhead) => {
  const date = new Date(Date.now() + hoursAhead * 3600 * 1000);
  const offsetMs = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offsetMs).toISOString().slice(0, 16);
};

export default function PostFoodPage() {
  const { user } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    title: '',
    description: '',
    dietaryType: 'veg',
    servings: 25,
    safeUntil: toLocalDatetimeInput(4),
    packaging: 'Food-grade covered containers',
    address: user?.address || '',
    coordinates: user?.location?.coordinates?.length === 2 ? user.location.coordinates : [77.5946, 12.9716],
  });

  const [imageFile, setImageFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [aiResult, setAiResult] = useState(null);
  const [checkingAi, setCheckingAi] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleImageChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImageFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    setAiResult(null);
  };

  const runSafetyCheck = async () => {
    if (!imageFile) return;
    setCheckingAi(true);
    setError('');
    try {
      const fd = new FormData();
      fd.append('image', imageFile);
      fd.append('title', form.title || 'Surplus food');
      fd.append('category', form.dietaryType);
      const { data } = await api.post('/ai/food-safety-check', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setAiResult(data.assessment);
    } catch (err) {
      setError(err.response?.data?.message || 'Safety check unavailable right now');
    } finally {
      setCheckingAi(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append('foodName', form.title);
      fd.append('description', form.description);
      fd.append('foodType', form.dietaryType);
      fd.append('quantity', String(form.servings));
      fd.append('packaging', form.packaging);
      fd.append('expiresAt', new Date(form.safeUntil).toISOString());
      fd.append('address', form.address);
      fd.append('lng', String(form.coordinates[0]));
      fd.append('lat', String(form.coordinates[1]));
      if (imageFile) fd.append('photo', imageFile);
      if (aiResult) fd.append('safetyCheck', JSON.stringify(aiResult));

      await api.post('/listings', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      navigate('/donor');
    } catch (err) {
      setError(err.response?.data?.message || 'Could not post surplus food');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8 space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{t('postFood')}</h1>
          <p className="text-sm text-slate-500 mt-1">
            Broadcast edible surplus to verified NGOs and shelters nearby in real time.
          </p>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-slate-700 mb-1">{t('foodTitle')}</label>
              <input
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                placeholder="e.g. Fresh Veg Pulao & Dal Fry Trays"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">{t('foodType')}</label>
              <select
                value={form.dietaryType}
                onChange={(e) => setForm({ ...form, dietaryType: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
              >
                <option value="veg">{t('vegetarian')}</option>
                <option value="non-veg">{t('nonVegetarian')}</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">{t('estimatedMeals')}</label>
              <input
                type="number"
                min="1"
                required
                value={form.servings}
                onChange={(e) => setForm({ ...form, servings: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">{t('descriptionStorage')}</label>
            <textarea
              rows={2}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              placeholder="Kept covered in stainless trays at 65°C, untouched batch..."
            />
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-sm font-medium text-slate-700 flex items-center gap-1">
                  <Clock className="w-4 h-4 text-emerald-600" />
                  {t('safeUntil')}
                </label>
                <div className="flex gap-1.5">
                  {[2, 4, 8].map((h) => (
                    <button
                      key={h}
                      type="button"
                      onClick={() => setForm((p) => ({ ...p, safeUntil: toLocalDatetimeInput(h) }))}
                      className="px-2 py-0.5 rounded bg-slate-100 hover:bg-emerald-50 hover:text-emerald-700 text-xs font-medium"
                    >
                      +{h}h
                    </button>
                  ))}
                </div>
              </div>
              <input
                type="datetime-local"
                required
                value={form.safeUntil}
                onChange={(e) => setForm({ ...form, safeUntil: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">{t('packaging')}</label>
              <input
                value={form.packaging}
                onChange={(e) => setForm({ ...form, packaging: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                placeholder="Food-grade covered containers"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="block text-sm font-medium text-slate-700">{t('foodPhoto')}</label>
            <div className="flex flex-wrap items-center gap-4">
              <label className="cursor-pointer inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-dashed border-slate-300 hover:border-emerald-500 hover:bg-emerald-50/40 text-sm text-slate-700 transition">
                <Upload className="w-4 h-4 text-emerald-600" />
                <span>{imageFile ? imageFile.name : 'Upload food photo (JPG/PNG/WebP)'}</span>
                <input type="file" accept="image/*" className="hidden" onChange={handleImageChange} />
              </label>

              {imageFile && (
                <button
                  type="button"
                  onClick={runSafetyCheck}
                  disabled={checkingAi}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-indigo-50 text-indigo-700 border border-indigo-200 hover:bg-indigo-100 text-sm font-semibold transition disabled:opacity-60"
                >
                  <Sparkles className="w-4 h-4" />
                  {checkingAi ? t('analyzingPhoto') : t('safetyCheck')}
                </button>
              )}
            </div>

            {previewUrl && (
              <img
                src={previewUrl}
                alt="Preview"
                className="h-44 w-full sm:w-72 object-cover rounded-xl border border-slate-200"
              />
            )}

            {aiResult && (
              <div
                className={`p-3.5 rounded-xl border text-sm ${
                  aiResult.status === 'pass'
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                    : aiResult.status === 'caution'
                    ? 'bg-amber-50 border-amber-200 text-amber-800'
                    : 'bg-rose-50 border-rose-200 text-rose-800'
                }`}
              >
                <p className="font-semibold">
                  AI Visual Check: {aiResult.status?.toUpperCase()}
                </p>
                <p className="mt-0.5 text-xs">{aiResult.summary}</p>
                {aiResult.storageTip && (
                  <p className="mt-1 text-xs opacity-90">Tip: {aiResult.storageTip}</p>
                )}
              </div>
            )}
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Pickup Address</label>
              <input
                required
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                placeholder="Street, landmark"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-slate-700">
              Pickup Pin ({form.coordinates[1]}, {form.coordinates[0]})
            </label>
            <LocationPickerMap
              coordinates={form.coordinates}
              onChange={(coords) => setForm((prev) => ({ ...prev, coordinates: coords }))}
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 rounded-xl bg-emerald-600 text-white font-semibold hover:bg-emerald-700 disabled:opacity-60 transition"
          >
            {submitting ? t('publishing') : t('publishListing')}
          </button>
        </form>
      </div>
    </div>
  );
}
