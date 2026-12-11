import { BrowserRouter, Route, Routes, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import Navbar from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';
import HomePage from './pages/HomePage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import DonorDashboardPage from './pages/DonorDashboardPage';
import PostFoodPage from './pages/PostFoodPage';
import PickupsPage from './pages/PickupsPage';
import ImpactDashboardPage from './pages/ImpactDashboardPage';
import AdminPage from './pages/AdminPage';
import LiveMapPage from './pages/LiveMapPage';
import { SocketProvider } from './context/SocketContext';
import { LanguageProvider } from './context/LanguageContext';

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <LanguageProvider>
          <div className="min-h-screen flex flex-col bg-slate-50">
            <SocketProvider>
              <Navbar />
              <main className="flex-1">
              <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/receiver" element={<LiveMapPage />} />
              <Route path="/map" element={<LiveMapPage />} />
              <Route
                path="/donor"
                element={
                  <ProtectedRoute roles={['donor']}>
                    <DonorDashboardPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/post-food"
                element={
                  <ProtectedRoute roles={['donor']}>
                    <PostFoodPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/pickups"
                element={
                  <ProtectedRoute roles={['donor', 'receiver', 'admin']}>
                    <PickupsPage />
                  </ProtectedRoute>
                }
              />
              <Route path="/impact" element={<ImpactDashboardPage />} />
              <Route
                path="/admin"
                element={
                  <ProtectedRoute roles={['admin']}>
                    <AdminPage />
                  </ProtectedRoute>
                }
              />
              <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
              </main>
            </SocketProvider>
          </div>
        </LanguageProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
