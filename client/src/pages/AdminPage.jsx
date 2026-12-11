import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BarChart3,
  Building2,
  CalendarDays,
  Check,
  Clock3,
  Eye,
  LayoutDashboard,
  LogOut,
  Mail,
  MapPin,
  PackageCheck,
  Phone,
  RefreshCw,
  ShieldCheck,
  Truck,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';

const navigation = [
  { id: 'overview', labelKey: 'adminOverview', icon: LayoutDashboard },
  { id: 'donors', labelKey: 'adminDonorVerification', icon: Building2 },
  { id: 'receivers', labelKey: 'adminReceiverVerification', icon: UserCheck },
  { id: 'users', labelKey: 'adminUserManagement', icon: Users },
  { id: 'donations', labelKey: 'adminFoodDonations', icon: PackageCheck },
  { id: 'pickups', labelKey: 'adminPickupMonitoring', icon: Truck },
  { id: 'analytics', labelKey: 'adminImpactAnalytics', icon: BarChart3 },
];

const cardClass = 'rounded-2xl border border-slate-200 bg-white shadow-sm';
const statusClass = {
  pending: 'bg-amber-100 text-amber-800',
  verified: 'bg-emerald-100 text-emerald-800',
  rejected: 'bg-rose-100 text-rose-800',
};

const displayDate = (value) => (value ? new Date(value).toLocaleString() : '—');

export default function AdminPage() {
  const { user, logout } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [section, setSection] = useState('overview');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [stats, setStats] = useState(null);
  const [donors, setDonors] = useState([]);
  const [donorsTotal, setDonorsTotal] = useState(0);
  const [donorPage, setDonorPage] = useState(1);
  const [receivers, setReceivers] = useState([]);
  const [receiversTotal, setReceiversTotal] = useState(0);
  const [receiverPage, setReceiverPage] = useState(1);
  const [users, setUsers] = useState([]);
  const [usersLoading, setUsersLoading] = useState(false);
  const [usersTotal, setUsersTotal] = useState(0);
  const [usersPage, setUsersPage] = useState(1);
  const [listings, setListings] = useState([]);
  const [listingsLoading, setListingsLoading] = useState(false);
  const [listingsTotal, setListingsTotal] = useState(0);
  const [listingsPage, setListingsPage] = useState(1);
  const [listingStatusFilter, setListingStatusFilter] = useState('all');
  const [listingSearch, setListingSearch] = useState('');
  const [pickups, setPickups] = useState([]);
  const [pickupsLoading, setPickupsLoading] = useState(false);
  const [pickupsTotal, setPickupsTotal] = useState(0);
  const [pickupsPage, setPickupsPage] = useState(1);
  const [pickupStatusFilter, setPickupStatusFilter] = useState('all');
  const [requests, setRequests] = useState([]);
  const [requestsLoading, setRequestsLoading] = useState(false);
  const [requestsTotal, setRequestsTotal] = useState(0);
  const [requestsPage, setRequestsPage] = useState(1);
  const [requestStatusFilter, setRequestStatusFilter] = useState('all');
  const [monitorView, setMonitorView] = useState('requests');
  const [roleFilter, setRoleFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [detailUser, setDetailUser] = useState(null);
  const [reviewTarget, setReviewTarget] = useState(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [savingReview, setSavingReview] = useState(false);

  const loadAdminData = useCallback(async () => {
    setLoading(true);
    try {
      const [
        statsResponse,
        donorsResponse,
        receiversResponse,
      ] = await Promise.all([
        api.get('/admin/dashboard/stats'),
        api.get('/admin/users', { params: { page: donorPage, limit: 50, role: 'donor', verificationStatus: 'pending' } }),
        api.get('/admin/users', { params: { page: receiverPage, limit: 50, role: 'receiver', verificationStatus: 'pending' } }),
      ]);
      setStats(statsResponse.data);
      setDonors(donorsResponse.data.users || []);
      setDonorsTotal(donorsResponse.data.total || 0);
      setReceivers(receiversResponse.data.users || []);
      setReceiversTotal(receiversResponse.data.total || 0);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not load admin dashboard data');
    } finally {
      setLoading(false);
    }
  }, [donorPage, receiverPage]);

  useEffect(() => {
    loadAdminData();
  }, [loadAdminData]);

  const loadUsers = useCallback(async () => {
    setUsersLoading(true);
    try {
      const { data } = await api.get('/admin/users', {
        params: {
          page: usersPage,
          limit: 50,
          ...(roleFilter !== 'all' ? { role: roleFilter } : {}),
          ...(statusFilter !== 'all' ? { verificationStatus: statusFilter } : {}),
          ...(search.trim() ? { q: search.trim() } : {}),
        },
      });
      setUsers(data.users || []);
      setUsersTotal(data.total || 0);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not load accounts');
    } finally {
      setUsersLoading(false);
    }
  }, [usersPage, roleFilter, statusFilter, search]);

  useEffect(() => {
    const timer = setTimeout(loadUsers, 250);
    return () => clearTimeout(timer);
  }, [loadUsers]);

  const loadListings = useCallback(async () => {
    setListingsLoading(true);
    try {
      const { data } = await api.get('/admin/food', {
        params: {
          page: listingsPage,
          limit: 50,
          ...(listingStatusFilter !== 'all' ? { status: listingStatusFilter } : {}),
          ...(listingSearch.trim() ? { q: listingSearch.trim() } : {}),
        },
      });
      setListings(data.listings || []);
      setListingsTotal(data.total || 0);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not load food donations');
    } finally {
      setListingsLoading(false);
    }
  }, [listingsPage, listingStatusFilter, listingSearch]);

  useEffect(() => {
    const timer = setTimeout(loadListings, 250);
    return () => clearTimeout(timer);
  }, [loadListings]);

  const loadPickups = useCallback(async () => {
    setPickupsLoading(true);
    try {
      const { data } = await api.get('/admin/pickups', {
        params: {
          page: pickupsPage,
          limit: 50,
          ...(pickupStatusFilter !== 'all' ? { status: pickupStatusFilter } : {}),
        },
      });
      setPickups(data.pickups || []);
      setPickupsTotal(data.total || 0);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not load pickups');
    } finally {
      setPickupsLoading(false);
    }
  }, [pickupsPage, pickupStatusFilter]);

  useEffect(() => {
    loadPickups();
  }, [loadPickups]);

  const loadRequests = useCallback(async () => {
    setRequestsLoading(true);
    try {
      const { data } = await api.get('/admin/requests', {
        params: {
          page: requestsPage,
          limit: 50,
          ...(requestStatusFilter !== 'all' ? { status: requestStatusFilter } : {}),
        },
      });
      setRequests(data.requests || []);
      setRequestsTotal(data.total || 0);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not load pickup requests');
    } finally {
      setRequestsLoading(false);
    }
  }, [requestsPage, requestStatusFilter]);

  useEffect(() => {
    loadRequests();
  }, [loadRequests]);

  const refreshAll = async () => {
    setError('');
    await Promise.all([loadAdminData(), loadUsers(), loadListings(), loadRequests(), loadPickups()]);
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const openReview = (account, action) => {
    setRejectionReason('');
    setReviewTarget({ account, action });
  };

  const submitReview = async () => {
    if (!reviewTarget) return;
    if (reviewTarget.action === 'reject' && !rejectionReason.trim()) {
      setError('Enter a reason before rejecting this account.');
      return;
    }
    setSavingReview(true);
    setError('');
    try {
      await api.patch(`/admin/users/${reviewTarget.account._id}/verification`, {
        action: reviewTarget.action,
        ...(reviewTarget.action === 'reject' ? { rejectionReason: rejectionReason.trim() } : {}),
      });
      setNotice(
        `${reviewTarget.account.organizationName || reviewTarget.account.name} ${
          reviewTarget.action === 'approve' ? 'approved' : 'rejected'
        } successfully.`
      );
      setReviewTarget(null);
      await loadAdminData();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not update verification');
    } finally {
      setSavingReview(false);
    }
  };

  const listingStatusData = Object.entries(stats?.listings || {}).map(([status, count]) => ({ status, count }));
  const impactData = [
    { label: 'Meals saved', value: stats?.impact?.mealsSaved || 0 },
    { label: 'Food rescued (kg)', value: stats?.impact?.kgRescued || 0 },
    { label: 'CO₂ avoided (kg)', value: stats?.impact?.co2Saved || 0 },
  ];
  const donorVerificationData = Object.entries(stats?.donorVerification || {}).map(([status, count]) => ({
    status,
    count,
  }));
  const summaryMetrics = [
    [t('adminTotalUsers'), stats?.totalUsers],
    [t('adminTotalDonors'), stats?.totalDonors],
    [t('adminVerifiedDonors'), stats?.verifiedDonors],
    [t('adminPendingDonors'), stats?.pendingDonors],
    [t('adminTotalReceivers'), stats?.totalReceivers],
    [t('adminVerifiedReceivers'), stats?.verifiedReceivers],
    [t('adminPendingReceivers'), stats?.pendingReceivers],
    [t('adminTotalDonations'), stats?.totalFoodDonations],
    [t('adminActiveDonations'), stats?.activeDonations],
    [t('adminCompletedPickups'), stats?.pickupsCompleted],
    [t('adminMealsSaved'), stats?.impact?.mealsSaved],
    [t('adminFoodRescued'), stats?.impact?.kgRescued],
    [t('adminCo2Avoided'), stats?.impact?.co2Saved],
  ];
  const accountSections = {
    donors: { title: t('adminDonorVerification'), rows: donors },
    receivers: { title: t('adminReceiverVerification'), rows: receivers },
  };
  const activeSection = navigation.find((item) => item.id === section);
  const activeSectionLabel = t(activeSection?.labelKey || 'adminOverview');

  const renderVerificationTable = (accounts, role) => {
    const page = role === 'donor' ? donorPage : receiverPage;
    const total = role === 'donor' ? donorsTotal : receiversTotal;
    const setPage = role === 'donor' ? setDonorPage : setReceiverPage;
    return <div className={`${cardClass} overflow-hidden`}>
      <div className="flex items-center justify-between gap-3 border-b border-slate-100 p-4 sm:p-5">
        <div>
          <h2 className="font-bold text-slate-900">Pending {role} accounts</h2>
          <p className="mt-1 text-xs text-slate-500">{accounts.length} awaiting review</p>
        </div>
        <span className="rounded-full bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-800">
          {accounts.length} pending
        </span>
      </div>
      {accounts.length === 0 ? (
        <p className="p-6 text-sm text-slate-500">{total ? 'No accounts on this page.' : `No pending ${role} accounts.`}</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[850px] text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Organization / owner</th>
                <th className="px-4 py-3">Email / phone</th>
                <th className="px-4 py-3">Address</th>
                <th className="px-4 py-3">Registration date</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {accounts.map((account) => (
                <tr key={account._id}>
                  <td className="px-4 py-3.5">
                    <p className="font-semibold text-slate-900">{account.organizationName || account.name}</p>
                    <p className="text-xs text-slate-500">{account.name}</p>
                  </td>
                  <td className="px-4 py-3.5 text-xs text-slate-600">
                    <p>{account.email}</p>
                    <p>{account.phone || 'No phone provided'}</p>
                  </td>
                  <td className="max-w-52 px-4 py-3.5 text-xs text-slate-600">{account.address || 'No address provided'}</td>
                  <td className="whitespace-nowrap px-4 py-3.5 text-xs text-slate-600">{displayDate(account.createdAt)}</td>
                  <td className="px-4 py-3.5">
                    <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold uppercase ${statusClass[account.verificationStatus] || statusClass.pending}`}>
                      {account.verificationStatus}
                    </span>
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="flex justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => setDetailUser(account)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        <Eye className="h-3.5 w-3.5" /> Details
                      </button>
                      <button
                        type="button"
                        onClick={() => openReview(account, 'approve')}
                        className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                      >
                        <Check className="h-3.5 w-3.5" /> Approve
                      </button>
                      <button
                        type="button"
                        onClick={() => openReview(account, 'reject')}
                        className="inline-flex items-center gap-1 rounded-lg bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                      >
                        <X className="h-3.5 w-3.5" /> Reject
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <div className="flex items-center justify-between border-t border-slate-100 p-3 text-xs">
        <button type="button" disabled={page <= 1 || loading} onClick={() => setPage((current) => current - 1)} className="rounded-lg border border-slate-200 px-3 py-1.5 disabled:opacity-40">Previous</button>
        <span className="text-slate-500">Page {page} of {Math.max(1, Math.ceil(total / 50))} · {total} pending</span>
        <button type="button" disabled={page >= Math.ceil(total / 50) || loading} onClick={() => setPage((current) => current + 1)} className="rounded-lg border border-slate-200 px-3 py-1.5 disabled:opacity-40">Next</button>
      </div>
    </div>;
  };

  const renderUserTable = () => (
    <div className={`${cardClass} overflow-hidden`}>
      <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
        <div>
          <h2 className="font-bold text-slate-900">Registered accounts</h2>
          <p className="mt-1 text-xs text-slate-500">Account roles are managed through trusted provisioning only.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <select value={roleFilter} onChange={(event) => { setUsersPage(1); setRoleFilter(event.target.value); }} className="rounded-lg border border-slate-200 px-3 py-2 text-xs">
            <option value="all">All roles</option>
            <option value="donor">Donors</option>
            <option value="receiver">Receivers</option>
            <option value="admin">Admins</option>
          </select>
          <select value={statusFilter} onChange={(event) => { setUsersPage(1); setStatusFilter(event.target.value); }} className="rounded-lg border border-slate-200 px-3 py-2 text-xs">
            <option value="all">All statuses</option>
            <option value="pending">Pending</option>
            <option value="verified">Verified</option>
            <option value="rejected">Rejected</option>
          </select>
          <input
            value={search}
            onChange={(event) => { setUsersPage(1); setSearch(event.target.value); }}
            placeholder="Search accounts"
            className="min-w-40 rounded-lg border border-slate-200 px-3 py-2 text-xs"
          />
        </div>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[700px] text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500">
            <tr><th className="px-4 py-3">Organization / owner</th><th className="px-4 py-3">Email</th><th className="px-4 py-3">Role</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Registered</th><th className="px-4 py-3" /></tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {users.map((account) => (
              <tr key={account._id}>
                <td className="px-4 py-3"><p className="font-semibold text-slate-900">{account.organizationName || account.name}</p><p className="text-xs text-slate-500">{account.name}</p></td>
                <td className="px-4 py-3 text-slate-600">{account.email}</td>
                <td className="px-4 py-3 capitalize text-slate-600">{account.role}</td>
                <td className="px-4 py-3"><span className={`rounded-full px-2.5 py-1 text-[10px] font-bold uppercase ${statusClass[account.verificationStatus] || statusClass.pending}`}>{account.verificationStatus}</span></td>
                <td className="whitespace-nowrap px-4 py-3 text-xs text-slate-500">{displayDate(account.createdAt)}</td>
                <td className="px-4 py-3 text-right"><button type="button" onClick={() => setDetailUser(account)} className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50" aria-label={`View ${account.name}`}><Eye className="h-4 w-4" /></button></td>
              </tr>
            ))}
            {!usersLoading && !users.length && <tr><td className="px-4 py-8 text-center text-sm text-slate-500" colSpan="6">No accounts match these filters.</td></tr>}
            {usersLoading && <tr><td className="px-4 py-8 text-center text-sm text-slate-500" colSpan="6">Loading accounts…</td></tr>}
          </tbody>
        </table>
      </div>
      <div className="flex items-center justify-between border-t border-slate-100 p-3 text-xs">
        <button type="button" disabled={usersPage <= 1 || usersLoading} onClick={() => setUsersPage((page) => page - 1)} className="rounded-lg border border-slate-200 px-3 py-1.5 disabled:opacity-40">Previous</button>
        <span className="text-slate-500">Page {usersPage} of {Math.max(1, Math.ceil(usersTotal / 50))} · {usersTotal} accounts</span>
        <button type="button" disabled={usersPage >= Math.ceil(usersTotal / 50) || usersLoading} onClick={() => setUsersPage((page) => page + 1)} className="rounded-lg border border-slate-200 px-3 py-1.5 disabled:opacity-40">Next</button>
      </div>
    </div>
  );

  const renderListings = () => (
    <div className={`${cardClass} overflow-hidden`}>
      <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
        <div><h2 className="font-bold text-slate-900">Food donations</h2><p className="mt-1 text-xs text-slate-500">{listingsTotal} total donations</p></div>
        <div className="flex flex-wrap gap-2">
          <select value={listingStatusFilter} onChange={(event) => { setListingsPage(1); setListingStatusFilter(event.target.value); }} className="rounded-lg border border-slate-200 px-3 py-2 text-xs">
            <option value="all">All statuses</option><option value="available">Available</option><option value="requested">Requested</option><option value="accepted">Accepted</option><option value="picked">Picked up</option><option value="expired">Expired</option>
          </select>
          <input value={listingSearch} onChange={(event) => { setListingsPage(1); setListingSearch(event.target.value); }} placeholder="Search food or location" className="min-w-40 rounded-lg border border-slate-200 px-3 py-2 text-xs" />
        </div>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[850px] text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr><th className="px-4 py-3">Food</th><th className="px-4 py-3">Donor details</th><th className="px-4 py-3">Quantity</th><th className="px-4 py-3">Location</th><th className="px-4 py-3">Safe until</th><th className="px-4 py-3">Status</th></tr></thead>
          <tbody className="divide-y divide-slate-100">
            {listings.map((listing) => {
              const isExpired = listing.status === 'expired' || new Date(listing.expiresAt) <= new Date();
              return <tr key={listing._id}><td className="px-4 py-3 font-semibold text-slate-900">{listing.foodName}</td><td className="px-4 py-3 text-xs text-slate-600"><p>{listing.donorId?.organizationName || listing.donorId?.name || 'Unknown donor'}</p><p>{listing.donorId?.name} · {listing.donorId?.email}</p><p>{listing.donorId?.phone}</p></td><td className="px-4 py-3">{listing.quantity} meals</td><td className="max-w-56 px-4 py-3 text-xs text-slate-500">{listing.address || 'Location unavailable'}</td><td className="whitespace-nowrap px-4 py-3 text-xs text-slate-500">{displayDate(listing.expiresAt)}</td><td className="px-4 py-3 capitalize">{isExpired ? 'Expired' : listing.status}</td></tr>;
            })}
            {!listingsLoading && !listings.length && <tr><td className="px-4 py-8 text-center text-sm text-slate-500" colSpan="6">No donations found.</td></tr>}
            {listingsLoading && <tr><td className="px-4 py-8 text-center text-sm text-slate-500" colSpan="6">Loading donations…</td></tr>}
          </tbody>
        </table>
      </div>
      <div className="flex items-center justify-between border-t border-slate-100 p-3 text-xs">
        <button type="button" disabled={listingsPage <= 1 || listingsLoading} onClick={() => setListingsPage((page) => page - 1)} className="rounded-lg border border-slate-200 px-3 py-1.5 disabled:opacity-40">Previous</button>
        <span className="text-slate-500">Page {listingsPage} of {Math.max(1, Math.ceil(listingsTotal / 50))}</span>
        <button type="button" disabled={listingsPage >= Math.ceil(listingsTotal / 50) || listingsLoading} onClick={() => setListingsPage((page) => page + 1)} className="rounded-lg border border-slate-200 px-3 py-1.5 disabled:opacity-40">Next</button>
      </div>
    </div>
  );

  const renderPickups = () => (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><h2 className="text-lg font-bold text-slate-900">Pickup monitoring</h2><p className="text-sm text-slate-500">Track incoming requests, accepted requests and completed handoffs.</p></div>
        <div className="flex gap-2">
          <button type="button" onClick={() => setMonitorView('requests')} className={`rounded-lg px-3 py-2 text-xs font-semibold ${monitorView === 'requests' ? 'bg-emerald-600 text-white' : 'border border-slate-200 bg-white text-slate-600'}`}>Pickup requests</button>
          <button type="button" onClick={() => setMonitorView('pickups')} className={`rounded-lg px-3 py-2 text-xs font-semibold ${monitorView === 'pickups' ? 'bg-emerald-600 text-white' : 'border border-slate-200 bg-white text-slate-600'}`}>Pickups</button>
        </div>
      </div>
      {monitorView === 'requests' ? (
        <div className={`${cardClass} overflow-hidden`}>
          <div className="border-b border-slate-100 p-4"><select value={requestStatusFilter} onChange={(event) => { setRequestsPage(1); setRequestStatusFilter(event.target.value); }} className="rounded-lg border border-slate-200 px-3 py-2 text-xs"><option value="all">All requests</option><option value="pending">Incoming</option><option value="accepted">Accepted</option><option value="rejected">Rejected</option><option value="expired">Expired food requests</option></select><span className="ml-3 text-xs text-slate-500">{requestsTotal} requests</span></div>
          <div className="overflow-x-auto"><table className="w-full min-w-[850px] text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr><th className="px-4 py-3">Food / expiry</th><th className="px-4 py-3">Donor</th><th className="px-4 py-3">Receiver</th><th className="px-4 py-3">Request date</th><th className="px-4 py-3">Status</th></tr></thead><tbody className="divide-y divide-slate-100">
            {requests.map((request) => <tr key={request._id}><td className="px-4 py-3"><p className="font-semibold text-slate-900">{request.listing?.foodName || 'Deleted listing'}</p><p className="text-xs text-slate-500">Safe until {displayDate(request.listing?.expiresAt)}{request.isExpired ? ' · Expired' : ''}</p></td><td className="px-4 py-3 text-xs text-slate-600"><p>{request.donor?.organizationName || request.donor?.name || 'Unknown donor'}</p><p>{request.donor?.email}</p></td><td className="px-4 py-3 text-xs text-slate-600"><p>{request.receiver?.organizationName || request.receiver?.name || 'Unknown receiver'}</p><p>{request.receiver?.email}</p></td><td className="whitespace-nowrap px-4 py-3 text-xs text-slate-500">{displayDate(request.createdAt)}</td><td className="px-4 py-3 capitalize">{request.isExpired ? 'Expired' : request.status}</td></tr>)}
            {!requestsLoading && !requests.length && <tr><td className="px-4 py-8 text-center text-sm text-slate-500" colSpan="5">No matching requests found.</td></tr>}
            {requestsLoading && <tr><td className="px-4 py-8 text-center text-sm text-slate-500" colSpan="5">Loading requests…</td></tr>}
          </tbody></table></div>
          <div className="flex items-center justify-between border-t border-slate-100 p-3 text-xs"><button type="button" disabled={requestsPage <= 1 || requestsLoading} onClick={() => setRequestsPage((page) => page - 1)} className="rounded-lg border border-slate-200 px-3 py-1.5 disabled:opacity-40">Previous</button><span className="text-slate-500">Page {requestsPage} of {Math.max(1, Math.ceil(requestsTotal / 50))}</span><button type="button" disabled={requestsPage >= Math.ceil(requestsTotal / 50) || requestsLoading} onClick={() => setRequestsPage((page) => page + 1)} className="rounded-lg border border-slate-200 px-3 py-1.5 disabled:opacity-40">Next</button></div>
        </div>
      ) : (
        <div className={`${cardClass} overflow-hidden`}>
          <div className="border-b border-slate-100 p-4"><select value={pickupStatusFilter} onChange={(event) => { setPickupsPage(1); setPickupStatusFilter(event.target.value); }} className="rounded-lg border border-slate-200 px-3 py-2 text-xs"><option value="all">All pickups</option><option value="accepted">Accepted</option><option value="confirmed">Completed</option><option value="cancelled">Cancelled</option></select><span className="ml-3 text-xs text-slate-500">{pickupsTotal} pickups</span></div>
          <div className="overflow-x-auto"><table className="w-full min-w-[700px] text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr><th className="px-4 py-3">Donation</th><th className="px-4 py-3">Donor</th><th className="px-4 py-3">Receiver</th><th className="px-4 py-3">Created</th><th className="px-4 py-3">Confirmed</th><th className="px-4 py-3">Status</th></tr></thead><tbody className="divide-y divide-slate-100">
            {pickups.map((pickup) => <tr key={pickup._id}><td className="px-4 py-3 font-semibold text-slate-900">{pickup.listingId?.foodName || 'Deleted listing'}</td><td className="px-4 py-3 text-slate-600">{pickup.donorId?.organizationName || pickup.donorId?.name || 'Unknown'}</td><td className="px-4 py-3 text-slate-600">{pickup.receiverId?.organizationName || pickup.receiverId?.name || 'Unknown'}</td><td className="whitespace-nowrap px-4 py-3 text-xs text-slate-500">{displayDate(pickup.createdAt)}</td><td className="whitespace-nowrap px-4 py-3 text-xs text-slate-500">{displayDate(pickup.confirmedAt)}</td><td className="px-4 py-3 capitalize">{pickup.status}</td></tr>)}
            {!pickupsLoading && !pickups.length && <tr><td className="px-4 py-8 text-center text-sm text-slate-500" colSpan="6">No pickups found.</td></tr>}
            {pickupsLoading && <tr><td className="px-4 py-8 text-center text-sm text-slate-500" colSpan="6">Loading pickups…</td></tr>}
          </tbody></table></div>
          <div className="flex items-center justify-between border-t border-slate-100 p-3 text-xs"><button type="button" disabled={pickupsPage <= 1 || pickupsLoading} onClick={() => setPickupsPage((page) => page - 1)} className="rounded-lg border border-slate-200 px-3 py-1.5 disabled:opacity-40">Previous</button><span className="text-slate-500">Page {pickupsPage} of {Math.max(1, Math.ceil(pickupsTotal / 50))}</span><button type="button" disabled={pickupsPage >= Math.ceil(pickupsTotal / 50) || pickupsLoading} onClick={() => setPickupsPage((page) => page + 1)} className="rounded-lg border border-slate-200 px-3 py-1.5 disabled:opacity-40">Next</button></div>
        </div>
      )}
    </div>
  );

  const renderOverview = () => (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
        {summaryMetrics.map(([label, value]) => (
          <div key={label} className={`${cardClass} p-4 sm:p-5`}>
            <p className="text-2xl font-bold text-slate-900">{Number(value || 0).toLocaleString()}</p>
            <p className="mt-1 text-xs text-slate-500">{label}</p>
          </div>
        ))}
      </div>
      <div className="grid gap-5 xl:grid-cols-2">
        <section className={`${cardClass} p-5`}>
          <div className="mb-3 flex items-center justify-between"><div><h2 className="font-bold text-slate-900">Review queue</h2><p className="text-xs text-slate-500">Donor approvals are prioritized</p></div><button type="button" onClick={() => setSection('donors')} className="text-xs font-semibold text-emerald-700 hover:underline">Review donors</button></div>
          {donors.slice(0, 5).map((account) => <div key={account._id} className="flex items-center justify-between border-t border-slate-100 py-3"><div><p className="text-sm font-semibold text-slate-800">{account.organizationName || account.name}</p><p className="text-xs text-slate-500">{account.name} · {account.email}</p></div><span className="rounded-full bg-amber-100 px-2 py-1 text-[10px] font-bold uppercase text-amber-800">Pending</span></div>)}
          {!donors.length && <p className="border-t border-slate-100 py-4 text-sm text-slate-500">No donors are awaiting review.</p>}
        </section>
        <section className={`${cardClass} p-5`}>
          <h2 className="mb-1 font-bold text-slate-900">Donation activity</h2><p className="mb-3 text-xs text-slate-500">Current listings by status</p>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={listingStatusData}><CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" /><XAxis dataKey="status" tick={{ fontSize: 10 }} /><YAxis allowDecimals={false} tick={{ fontSize: 10 }} /><Tooltip /><Bar dataKey="count" name="Donations" fill="#059669" radius={[6, 6, 0, 0]} /></BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {impactData.map(({ label, value }) => <div key={label} className={`${cardClass} p-4`}><p className="text-xl font-bold text-slate-900">{Number(value).toLocaleString()}</p><p className="text-xs text-slate-500">{label}</p></div>)}
      </div>
    </div>
  );

  const renderAnalytics = () => (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {impactData.map(({ label, value }) => <div key={label} className={`${cardClass} p-5`}><p className="text-2xl font-bold text-emerald-700">{Number(value).toLocaleString()}</p><p className="mt-1 text-sm text-slate-500">{label}</p></div>)}
      </div>
      <div className="grid gap-5 xl:grid-cols-2">
        <section className={`${cardClass} p-5`}><h2 className="font-bold text-slate-900">Donations over time</h2><p className="mb-4 text-xs text-slate-500">Daily donations created over the last 30 days</p><div className="h-72"><ResponsiveContainer width="100%" height="100%"><LineChart data={stats?.donationsOverTime || []}><CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" /><XAxis dataKey="_id" tick={{ fontSize: 9 }} /><YAxis allowDecimals={false} tick={{ fontSize: 10 }} /><Tooltip /><Line type="monotone" dataKey="count" name="Donations" stroke="#059669" strokeWidth={2} dot={false} /></LineChart></ResponsiveContainer></div></section>
        <section className={`${cardClass} p-5`}><h2 className="font-bold text-slate-900">User registrations</h2><p className="mb-4 text-xs text-slate-500">Daily registrations over the last 30 days</p><div className="h-72"><ResponsiveContainer width="100%" height="100%"><LineChart data={stats?.userRegistrations || []}><CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" /><XAxis dataKey="_id" tick={{ fontSize: 9 }} /><YAxis allowDecimals={false} tick={{ fontSize: 10 }} /><Tooltip /><Line type="monotone" dataKey="count" name="Users" stroke="#0ea5e9" strokeWidth={2} dot={false} /></LineChart></ResponsiveContainer></div></section>
        <section className={`${cardClass} p-5`}><h2 className="font-bold text-slate-900">Donor verification status</h2><p className="mb-4 text-xs text-slate-500">Verified, pending and rejected donors</p><div className="h-72"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={donorVerificationData} dataKey="count" nameKey="status" outerRadius={95} label={({ name, value }) => `${name}: ${value}`}>{donorVerificationData.map((entry, index) => <Cell key={entry.status} fill={['#059669', '#f59e0b', '#e11d48'][index % 3]} />)}</Pie><Tooltip /></PieChart></ResponsiveContainer></div></section>
        <section className={`${cardClass} p-5`}><h2 className="font-bold text-slate-900">Food rescue impact</h2><p className="mb-4 text-xs text-slate-500">Actual impact records by day over the last 30 days</p><div className="h-72"><ResponsiveContainer width="100%" height="100%"><LineChart data={stats?.impactOverTime || []}><CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" /><XAxis dataKey="_id" tick={{ fontSize: 9 }} /><YAxis tick={{ fontSize: 10 }} /><Tooltip /><Line type="monotone" dataKey="mealsSaved" name="Meals saved" stroke="#059669" strokeWidth={2} dot={false} /><Line type="monotone" dataKey="kgRescued" name="Food rescued (kg)" stroke="#0ea5e9" strokeWidth={2} dot={false} /><Line type="monotone" dataKey="co2Saved" name="CO₂ avoided (kg)" stroke="#8b5cf6" strokeWidth={2} dot={false} /></LineChart></ResponsiveContainer></div></section>
      </div>
    </div>
  );

  const renderContent = () => {
    if (loading && !stats) return <div className="py-16 text-center text-sm text-slate-500">Loading FoodBridge admin data…</div>;
    if (section === 'overview') return renderOverview();
    if (section === 'donors' || section === 'receivers') {
      const { title, rows } = accountSections[section];
      return <div className="space-y-4"><div><h2 className="text-lg font-bold text-slate-900">{title}</h2><p className="text-sm text-slate-500">Review organization details and record a verification decision.</p></div>{renderVerificationTable(rows, section === 'donors' ? 'donor' : 'receiver')}</div>;
    }
    if (section === 'users') return renderUserTable();
    if (section === 'donations') return renderListings();
    if (section === 'pickups') return renderPickups();
    return renderAnalytics();
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-slate-50">
      <div className="mx-auto flex max-w-[1600px] flex-col md:flex-row">
        <aside className="border-b border-slate-200 bg-white md:min-h-[calc(100vh-4rem)] md:w-64 md:shrink-0 md:border-b-0 md:border-r">
          <div className="hidden px-5 pb-5 pt-7 md:block">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700"><ShieldCheck className="h-6 w-6" /></div>
            <p className="mt-3 font-bold text-slate-900">FoodBridge Admin</p>
            <p className="mt-1 truncate text-xs text-slate-500">{user?.name}</p>
          </div>
          <nav aria-label="Admin navigation" className="flex gap-1 overflow-x-auto p-2 md:flex-col md:px-3">
            {navigation.map(({ id, labelKey, icon: Icon }) => (
              <button key={id} type="button" onClick={() => setSection(id)} className={`flex shrink-0 items-center gap-3 rounded-xl px-3 py-2.5 text-left text-xs font-semibold transition md:w-full md:text-sm ${section === id ? 'bg-emerald-50 text-emerald-800' : 'text-slate-600 hover:bg-slate-50'}`}>
                <Icon className="h-4 w-4 shrink-0" />
                <span>{t(labelKey)}</span>
                {id === 'donors' && (stats?.pendingDonors || 0) > 0 && <span className="ml-auto rounded-full bg-amber-100 px-2 py-0.5 text-[10px] text-amber-800">{stats.pendingDonors}</span>}
              </button>
            ))}
            <button type="button" onClick={handleLogout} className="flex shrink-0 items-center gap-3 rounded-xl px-3 py-2.5 text-left text-xs font-semibold text-rose-600 hover:bg-rose-50 md:mt-4 md:w-full md:text-sm">
              <LogOut className="h-4 w-4" /><span>{t('adminLogout')}</span>
            </button>
          </nav>
        </aside>

        <main className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">
          <header className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">Administration</p>
              <h1 className="mt-1 text-2xl font-bold text-slate-900">{activeSectionLabel}</h1>
              <p className="mt-1 text-sm text-slate-500">Welcome back, {user?.name || 'Administrator'}.</p>
            </div>
            <button type="button" disabled={loading} onClick={refreshAll} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-50 disabled:opacity-50">
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} /> {t('adminRefresh')}
            </button>
          </header>

          {error && <div role="alert" className="mb-5 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{error}</div>}
          {notice && <div role="status" className="mb-5 flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">{notice}<button type="button" onClick={() => setNotice('')} className="font-semibold hover:underline">Dismiss</button></div>}
          {loading && stats && <p className="mb-3 text-xs text-slate-500">Refreshing dashboard data…</p>}
          {renderContent()}
        </main>
      </div>

      {detailUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setDetailUser(null); }}>
          <section role="dialog" aria-modal="true" aria-labelledby="account-details-title" className="w-full max-w-lg rounded-2xl bg-white p-5 shadow-xl sm:p-6">
            <div className="flex items-start justify-between gap-3"><div><p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">Account details</p><h2 id="account-details-title" className="mt-1 text-xl font-bold text-slate-900">{detailUser.organizationName || detailUser.name}</h2></div><button type="button" onClick={() => setDetailUser(null)} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100" aria-label="Close details"><X className="h-5 w-5" /></button></div>
            <div className="mt-5 space-y-3 text-sm">
              <p className="flex items-center gap-2 text-slate-700"><UserCheck className="h-4 w-4 text-slate-400" /> Owner: {detailUser.name}</p>
              <p className="flex items-center gap-2 text-slate-700"><Mail className="h-4 w-4 text-slate-400" /> {detailUser.email}</p>
              <p className="flex items-center gap-2 text-slate-700"><Phone className="h-4 w-4 text-slate-400" /> {detailUser.phone || 'No phone provided'}</p>
              <p className="flex items-center gap-2 text-slate-700"><MapPin className="h-4 w-4 text-slate-400" /> {detailUser.address || 'No address provided'}</p>
              <p className="flex items-center gap-2 text-slate-700"><CalendarDays className="h-4 w-4 text-slate-400" /> Registered: {displayDate(detailUser.createdAt)}</p>
              <p><span className={`rounded-full px-2.5 py-1 text-[10px] font-bold uppercase ${statusClass[detailUser.verificationStatus] || statusClass.pending}`}>{detailUser.verificationStatus || 'pending'}</span></p>
              {detailUser.rejectionReason && <p className="rounded-lg bg-rose-50 p-3 text-rose-800">Rejection reason: {detailUser.rejectionReason}</p>}
            </div>
          </section>
        </div>
      )}

      {reviewTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <section role="dialog" aria-modal="true" aria-labelledby="review-title" className="w-full max-w-md rounded-2xl bg-white p-5 shadow-xl sm:p-6">
            <div className="flex items-start justify-between gap-3"><div><p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">Confirm decision</p><h2 id="review-title" className="mt-1 text-xl font-bold text-slate-900">{reviewTarget.action === 'approve' ? 'Approve account?' : 'Reject account?'}</h2></div><button type="button" onClick={() => setReviewTarget(null)} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100" aria-label="Close confirmation"><X className="h-5 w-5" /></button></div>
            <p className="mt-3 text-sm text-slate-600">{reviewTarget.account.organizationName || reviewTarget.account.name} ({reviewTarget.account.email})</p>
            {reviewTarget.action === 'approve' ? (
              <p className="mt-3 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">Approving grants access to verified {reviewTarget.account.role} features.</p>
            ) : (
              <label className="mt-4 block text-sm font-medium text-slate-700">Reason for rejection
                <textarea value={rejectionReason} onChange={(event) => setRejectionReason(event.target.value)} maxLength={500} required rows={4} className="mt-1.5 w-full rounded-xl border border-slate-300 p-3 text-sm outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100" placeholder="Explain what needs to be corrected before this account can be approved." />
                <span className="mt-1 block text-right text-xs text-slate-400">{rejectionReason.length}/500</span>
              </label>
            )}
            <div className="mt-5 flex justify-end gap-2">
              <button type="button" onClick={() => setReviewTarget(null)} className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50">Cancel</button>
              <button type="button" disabled={savingReview || (reviewTarget.action === 'reject' && !rejectionReason.trim())} onClick={submitReview} className={`rounded-xl px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50 ${reviewTarget.action === 'approve' ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-rose-600 hover:bg-rose-700'}`}>
                {savingReview ? 'Saving…' : reviewTarget.action === 'approve' ? 'Confirm approval' : 'Confirm rejection'}
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
