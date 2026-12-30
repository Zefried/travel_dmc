import { createBrowserRouter, Navigate, useRouteError, Outlet } from "react-router-dom";
import { Suspense } from "react";
import { AlertCircle, RefreshCw, ArrowLeft } from "lucide-react";
import { DashboardLayout } from "../Layouts/DashboardLayout";
import { Login } from "../Pages/Auth/Login";
import { ProtectedRoute } from "./ProtectedRoutes";
import { Unauthorized } from "../Pages/Auth/Unauthorized";
import { DashboardHome } from "../Pages/Panels/DashboardHome";
import PackageBuilderPage from "../Pages/Website/PackageBuilder/PackageBuilderPage";
import HomePage from "../Pages/newWebsite/Pages/HomePage";
import TermsPage from "../Pages/newWebsite/Pages/TermsPage";
import DisclaimerPage from "../Pages/newWebsite/Pages/DisclaimerPage";
import ContactPage from "../Pages/newWebsite/Pages/ContactPage";
import { getFlattenedRoutes } from "../config/navigation";

export const RouteErrorBoundary = () => {
  const error = useRouteError() as { message?: string; statusText?: string } | null;
  console.error("Route error boundary caught:", error);

  return (
    <div className="min-h-[80vh] flex items-center justify-center p-6 bg-slate-50">
      <div className="max-w-md w-full text-center p-8 bg-white rounded-xl shadow-md border border-slate-200">
        <div className="w-12 h-12 rounded-full bg-red-50 text-red-500 flex items-center justify-center mx-auto mb-4">
          <AlertCircle size={24} />
        </div>
        <h2 className="text-lg font-semibold text-slate-900 mb-2">
          Unexpected View Error
        </h2>
        <p className="text-sm text-slate-500 mb-5 leading-relaxed">
          {error?.message || error?.statusText || "An unexpected error occurred while rendering this view."}
        </p>

        <div className="flex gap-2.5 justify-center">
          <button
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50 cursor-pointer"
            onClick={() => window.location.reload()}
          >
            <RefreshCw size={14} />
            <span>Reload View</span>
          </button>
          <a
            href="/dashboard"
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium rounded-lg bg-slate-900 text-white hover:bg-slate-800 no-underline"
          >
            <ArrowLeft size={14} />
            <span>Dashboard</span>
          </a>
        </div>
      </div>
    </div>
  );
};

const RootLayout = () => <Outlet />;

const dynamicRoutes = getFlattenedRoutes();

const router = createBrowserRouter([
  {
    element: <RootLayout />,
    errorElement: <RouteErrorBoundary />,
    children: [
      {
        path: "/",
        element: <Navigate to="/home" replace />,
      },
      {
        path: "/login",
        element: <Login />,
      },
      {
        path: "/home",
        element: <HomePage />,
      },
      {
        path: "/terms",
        element: <TermsPage />,
      },
      {
        path: "/disclaimer",
        element: <DisclaimerPage />,
      },
      {
        path: "/contact",
        element: <ContactPage />,
      },
      {
        path: "/package-builder",
        element: <PackageBuilderPage />,
      },
      {
        path: "/unauthorized",
        element: <Unauthorized />,
      },
      {
        path: "/dashboard",
        element: (
          <ProtectedRoute allowedRoles={["admin", "subadmin", "department", "agent", "user", "vehicle_admin", "hotel_admin"]}>
            <DashboardLayout />
          </ProtectedRoute>
        ),
        errorElement: <RouteErrorBoundary />,
        children: [
          {
            index: true,
            element: <DashboardHome />,
          },
          ...dynamicRoutes.map((route) => ({
            path: route.path,
            element: (
              <ProtectedRoute allowedRoles={route.allowedRoles}>
                <Suspense
                  fallback={
                    <div className="p-10 text-center text-slate-500 text-sm">
                      Loading {route.name}...
                    </div>
                  }
                >
                  {route.element}
                </Suspense>
              </ProtectedRoute>
            ),
          })),
          {
            path: "*",
            element: <Navigate to="/dashboard" replace />,
          },
        ],
      },
      {
        path: "*",
        element: <Navigate to="/home" replace />,
      },
    ],
  },
]);

export default router;
