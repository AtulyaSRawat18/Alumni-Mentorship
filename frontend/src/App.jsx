import { Navigate, Route, Routes } from 'react-router-dom';
import ProtectedRoute from './components/ProtectedRoute';
import AppLayout from './layouts/AppLayout';
import AuthLayout from './layouts/AuthLayout';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import DashboardPage from './pages/DashboardPage';
import MentorsPage from './pages/MentorsPage';
import MentorProfilePage from './pages/MentorProfilePage';
import BookingsPage from './pages/BookingsPage';
import BookingDetailPage from './pages/BookingDetailPage';
import ForumPage from './pages/ForumPage';
import ForumDetailPage from './pages/ForumDetailPage';
import ProfilePage from './pages/ProfilePage';
import { NotFoundPage, UnauthorizedPage } from './pages/ErrorPages';

export default function App() { return <Routes>
  <Route element={<AuthLayout />}><Route path="/login" element={<LoginPage />} /><Route path="/register" element={<RegisterPage />} /></Route>
  <Route element={<ProtectedRoute><AppLayout /></ProtectedRoute>}>
    <Route index element={<Navigate to="/dashboard" replace />} />
    <Route path="/dashboard" element={<DashboardPage />} />
    <Route path="/mentors" element={<ProtectedRoute roles={['Student']}><MentorsPage /></ProtectedRoute>} />
    <Route path="/mentors/:id" element={<MentorProfilePage />} />
    <Route path="/bookings" element={<BookingsPage />} />
    <Route path="/bookings/:id" element={<BookingDetailPage />} />
    <Route path="/forum" element={<ForumPage />} />
    <Route path="/forum/:id" element={<ForumDetailPage />} />
    <Route path="/profile" element={<ProfilePage />} />
    <Route path="/unauthorized" element={<UnauthorizedPage />} />
    <Route path="*" element={<NotFoundPage />} />
  </Route>
  <Route path="*" element={<NotFoundPage />} />
  </Routes>; }
