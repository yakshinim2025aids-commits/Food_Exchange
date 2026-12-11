import { createContext, useContext, useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import { Bell, X } from 'lucide-react';
import { useAuth } from './AuthContext';

const SocketContext = createContext(null);

export function SocketProvider({ children }) {
  const { token, user, refreshUser } = useAuth();
  const [socket, setSocket] = useState(null);
  const [toasts, setToasts] = useState([]);

  const pushToast = (title, message, tone = 'emerald') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [{ id, title, message, tone }, ...prev].slice(0, 4));
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 6000);
  };

  useEffect(() => {
    if (!token) {
      setSocket(null);
      return undefined;
    }

    const s = io(import.meta.env.VITE_SOCKET_URL || '/', {
      auth: { token },
      transports: ['websocket', 'polling'],
    });
    setSocket(s);
    s.once('connect_error', (error) => {
      pushToast('Live updates unavailable', error.message || 'Socket authentication failed', 'amber');
    });

    s.on('food:created', ({ listing }) => {
      if (user?.role === 'receiver') {
        pushToast(
          'New Surplus Nearby',
          `${listing.foodName || listing.title} (${listing.quantity || listing.servings} meals) posted!`
        );
      }
    });

    s.on('request:new', ({ request }) => {
      pushToast(
        'Pickup Requested',
        `${request.receiverId?.organizationName || 'A verified receiver'} requested ${request.listingId?.foodName}.`,
        'amber'
      );
    });

    s.on('request:accepted', ({ request }) => {
      pushToast(
        'Pickup Approved!',
        `Your request for ${request.listingId?.foodName} was accepted. Open Pickups to view your OTP.`,
        'emerald'
      );
    });

    s.on('pickup:collected', ({ impact }) => {
      pushToast(
        'Rescue Confirmed!',
        `${impact?.mealsSaved || 0} meals saved (${impact?.co2Saved || 0} kg CO₂ avoided).`,
        'emerald'
      );
      refreshUser();
    });

    s.on('account:verificationUpdated', ({ isVerified, verificationStatus, rejectionReason }) => {
      const currentStatus = verificationStatus || (isVerified ? 'verified' : 'pending');
      pushToast(
        'Verification Update',
        currentStatus === 'rejected'
          ? `Your account was rejected: ${rejectionReason || 'Please contact FoodBridge support.'}`
          : `Your account status is now: ${currentStatus}`,
        currentStatus === 'verified' ? 'emerald' : 'amber'
      );
      refreshUser();
    });

    return () => {
      s.disconnect();
    };
  }, [token, user?.role, refreshUser]);

  return (
    <SocketContext.Provider value={{ socket, pushToast }}>
      {children}
      {toasts.length > 0 && (
        <div className="fixed bottom-4 right-4 z-50 space-y-2 max-w-sm w-full px-2 sm:px-0">
          {toasts.map((t) => (
            <div
              key={t.id}
              className="bg-white rounded-xl border border-slate-200 shadow-lg p-3.5 flex items-start gap-3"
            >
              <div
                className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                  t.tone === 'amber'
                    ? 'bg-amber-100 text-amber-700'
                    : 'bg-emerald-100 text-emerald-700'
                }`}
              >
                <Bell className="w-4 h-4" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-slate-900">{t.title}</p>
                <p className="text-xs text-slate-600 mt-0.5">{t.message}</p>
              </div>
              <button
                onClick={() => setToasts((prev) => prev.filter((x) => x.id !== t.id))}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}
    </SocketContext.Provider>
  );
}

export function useSocket() {
  return useContext(SocketContext);
}
