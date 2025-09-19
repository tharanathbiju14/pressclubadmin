import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';
import { useAuth } from './hooks/useAuth';
import { Layout } from './components/layout/Layout';
import { LoginPage } from './pages/LoginPage';
import { DashboardPage } from './pages/DashboardPage';
import { BookingsPage } from './pages/BookingsPage';
// import { EventsPage } from './pages/EventsPage';
// import { HallsPage } from './pages/HallsPage';
// import { AnalyticsPage } from './pages/AnalyticsPage';
// import { AuditLogsPage } from './pages/AuditLogsPage';
import { ToastContainer } from './components/ui/Toast';
import { PageLoader } from './components/ui/LoadingSpinner';

// Create a client
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5, // 5 minutes
      gcTime: 1000 * 60 * 10, // 10 minutes
    },
  },
});

// Protected Route Component
const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return <PageLoader />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
};

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <Router>
        <div className="App">
          <Routes>
            {/* Public Routes */}
            <Route path="/login" element={<LoginPage />} />

            {/* Protected Routes */}
            <Route
              path="/*"
              element={
                <ProtectedRoute>
                  <Layout>
                    <Routes>
                      <Route path="/" element={<Navigate to="/dashboard" replace />} />
                      <Route path="/dashboard" element={<DashboardPage />} />
                      <Route path="/bookings" element={<BookingsPage />} />
                      {/* <Route path="/events" element={<EventsPage />} />
                      <Route path="/halls" element={<HallsPage />} />
                      <Route path="/analytics" element={<AnalyticsPage />} />
                      <Route path="/audit-logs" element={<AuditLogsPage />} /> */}
                      <Route path="/events" element={<div className="p-6"><h1 className="text-2xl font-bold">Events Page - Coming Soon</h1></div>} />
                      <Route path="/halls" element={<div className="p-6"><h1 className="text-2xl font-bold">Halls Page - Coming Soon</h1></div>} />
                      <Route path="/analytics" element={<div className="p-6"><h1 className="text-2xl font-bold">Analytics Page - Coming Soon</h1></div>} />
                      <Route path="/audit-logs" element={<div className="p-6"><h1 className="text-2xl font-bold">Audit Logs Page - Coming Soon</h1></div>} />
                    </Routes>
                  </Layout>
                </ProtectedRoute>
              }
            />
          </Routes>

          {/* Toast Container */}
          <ToastContainer />
        </div>
      </Router>

      {/* React Query Devtools */}
      <ReactQueryDevtools initialIsOpen={false} />
    </QueryClientProvider>
  );
}

export default App;