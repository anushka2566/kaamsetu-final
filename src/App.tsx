import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes, Navigate } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import { ThemeProvider } from "@/contexts/ThemeContext";
import { RequestProvider } from "@/contexts/RequestContext";
import { LanguageProvider } from "@/contexts/LanguageContext";

import Landing from "./pages/Landing";
import Signup from "./pages/auth/Signup";
import Signin from "./pages/auth/Signin";
import ForgotPassword from "./pages/auth/ForgotPassword";
import ResetPassword from "./pages/auth/ResetPassword";
import WorkerDashboard from "./pages/worker/WorkerDashboard";
import WorkerProfile from "./pages/worker/WorkerProfile";
import WorkerRequests from "./pages/worker/WorkerRequests";
import WorkerMessages from "./pages/worker/WorkerMessages";
import WorkerHistory from "./pages/worker/WorkerHistory";
import WorkerContacts from "./pages/worker/WorkerContacts";
import CustomerDashboard from "./pages/customer/CustomerDashboard";
import VisitWorkerProfile from "./pages/customer/VisitWorkerProfile";
import CustomerMessages from "./pages/customer/CustomerMessages";
import CustomerHistory from "./pages/customer/CustomerHistory";
import CustomerContacts from "./pages/customer/CustomerContacts";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

function ProtectedRoute({ children, role }: { children: React.ReactNode; role?: "worker" | "customer" }) {
  const { isAuthenticated, user, loading } = useAuth();
  if (loading) return <div className="min-h-screen flex items-center justify-center bg-background"><p className="text-muted-foreground">Loading...</p></div>;
  if (!isAuthenticated) return <Navigate to="/" replace />;
  if (role && user?.role !== role) return <Navigate to="/" replace />;
  return <>{children}</>;
}

const AppRoutes = () => (
  <Routes>
    <Route path="/" element={<Landing />} />
    <Route path="/auth/signup" element={<Signup />} />
    <Route path="/auth/signin" element={<Signin />} />
    <Route path="/auth/forgot-password" element={<ForgotPassword />} />
    <Route path="/reset-password" element={<ResetPassword />} />

    {/* Worker routes */}
    <Route path="/worker/dashboard" element={<ProtectedRoute role="worker"><WorkerDashboard /></ProtectedRoute>} />
    <Route path="/worker/profile" element={<ProtectedRoute role="worker"><WorkerProfile /></ProtectedRoute>} />
    <Route path="/worker/requests" element={<ProtectedRoute role="worker"><WorkerRequests /></ProtectedRoute>} />
    <Route path="/worker/messages" element={<ProtectedRoute role="worker"><WorkerMessages /></ProtectedRoute>} />
    <Route path="/worker/history" element={<ProtectedRoute role="worker"><WorkerHistory /></ProtectedRoute>} />
    <Route path="/worker/contacts" element={<ProtectedRoute role="worker"><WorkerContacts /></ProtectedRoute>} />

    {/* Customer routes */}
    <Route path="/customer/dashboard" element={<ProtectedRoute role="customer"><CustomerDashboard /></ProtectedRoute>} />
    <Route path="/customer/worker/:workerId" element={<ProtectedRoute role="customer"><VisitWorkerProfile /></ProtectedRoute>} />
    <Route path="/customer/messages" element={<ProtectedRoute role="customer"><CustomerMessages /></ProtectedRoute>} />
    <Route path="/customer/history" element={<ProtectedRoute role="customer"><CustomerHistory /></ProtectedRoute>} />
    <Route path="/customer/contacts" element={<ProtectedRoute role="customer"><CustomerContacts /></ProtectedRoute>} />

    <Route path="*" element={<NotFound />} />
  </Routes>
);

const App = () => (
  <QueryClientProvider client={queryClient}>
    <ThemeProvider>
      <LanguageProvider>
        <BrowserRouter>
          <AuthProvider>
            <RequestProvider>
              <TooltipProvider>
              <Toaster />
              <Sonner />
              <AppRoutes />
              </TooltipProvider>
            </RequestProvider>
          </AuthProvider>
        </BrowserRouter>
      </LanguageProvider>
    </ThemeProvider>
  </QueryClientProvider>
);

export default App;
