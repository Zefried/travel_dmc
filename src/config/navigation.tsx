import React from "react";
import {
  Home,
  Users,
  Clock,
  Plus,
  Camera,
  List,
  Hotel,
  Building2,
  MapPin,
  Globe,
  Calendar,
  Car,
} from "lucide-react";
import type { Role } from "../Context/AuthContext";

// Panels
import AdminPanel from "../Pages/Panels/AdminPanel";
import VehiclePanelDB from "../Pages/Panels/VehiclePanelDB";
import InventoryPage from "../Pages/Admin/Inventory/InventoryPage";
import PropertyAnalyticsPage from "../Pages/Admin/Inventory/PropertyAnalyticsPage";
import AddInventoryPage from "../Pages/Admin/Inventory/AddInventoryPage";

// Admin - Proposals
import CreateProposalPage from "../Pages/Admin/Proposals/CreateProposalPage";
import SavedProposalsPage from "../Pages/Admin/Proposals/SavedProposalsPage";
import ProposalDetailPage from "../Pages/Admin/Proposals/ProposalDetailPage";
import ProposalCheckoutPage from "../Pages/Admin/Proposals/ProposalCheckoutPage";
import PaymentFollowupsPage from "../Pages/Admin/Proposals/PaymentFollowupsPage";
import BookingsPage from "../Pages/Admin/Proposals/BookingsPage";

// Admin - Team
import AddTeam from "../Pages/Admin/Team/Add/AddTeam";
import ViewTeam from "../Pages/Admin/Team/View/ViewTeam";

// Admin - Locations
import LocationsPage from "../Pages/Admin/Locations/LocationsPage";

// Admin - Property Details
import PropertyDetails from "../Pages/Admin/Property/View/PropertyDetails";

// Admin - Vehicles
import VehicleInventoryPage from "../Pages/Admin/VehicleInventory/VehicleInventoryPage";
import AddVehiclePage from "../Pages/Admin/VehicleInventory/AddVehiclePage";
import RequestVehicleBooking from "../Pages/Admin/Vehicle/RequestBooking/RequestVehicleBooking";
import RequestBookingStatus from "../Pages/Admin/Vehicle/RequestBookingStatus/RequestBookingStatus";

// Admin - Activities & Transfers
import ActivityInventoryPage from "../Pages/Admin/ActivityInventory/ActivityInventoryPage";
import AddActivityWizardPage from "../Pages/Admin/ActivityInventory/AddActivityWizardPage";

// Images
import ManageImagesPage from "../Pages/Admin/HandleImages/ManageImagesPage";

// Hotel Admin
import HotelMarkBusy from "../Pages/HotelAdmin/MarkBusy/HotelMarkBusy";
import HotelViewBusy from "../Pages/HotelAdmin/ViewBusy/HotelViewBusy";

// Vehicle Admin
import MarkBusy from "../Pages/VehicleAdmin/MarkBusy/MarkBusy";
import ViewBusy from "../Pages/VehicleAdmin/ViewBusy/ViewBusy";
import BookingRequests from "../Pages/VehicleAdmin/BookingRequest/BookingRequests";

export interface NavigationChild {
  name: string;
  path: string;
  icon: React.ElementType;
  element?: React.ReactNode;
  allowedRoles: Role[];
  showInSidebar?: boolean;
}

export interface NavigationItem {
  name: string;
  path?: string;
  icon: React.ElementType;
  element?: React.ReactNode;
  allowedRoles: Role[];
  showInSidebar?: boolean;
  children?: NavigationChild[];
}

export interface FlattenedRoute {
  path: string;
  element: React.ReactNode;
  allowedRoles: Role[];
  name: string;
}

/**
 * Single source of truth for:
 * 1. React Router route configuration under /dashboard
 * 2. Sidebar navigation items per role
 * 3. Navbar page titles
 */
export const navigationConfig: NavigationItem[] = [
  // ========================
  // Admin Top-Level
  // ========================
  {
    name: "Home",
    icon: Home,
    path: "/dashboard/admin",
    element: <AdminPanel />,
    allowedRoles: ["admin"],
    showInSidebar: true,
  },
  {
    name: "Home",
    icon: Home,
    path: "/dashboard",
    allowedRoles: ["agent", "user", "hotel_admin", "vehicle_admin"],
    showInSidebar: true,
  },
  {
    name: "Proposals",
    icon: Calendar,
    allowedRoles: ["admin", "subadmin", "agent", "user"],
    showInSidebar: true,
    children: [
      {
        name: "Create Proposal",
        icon: Plus,
        path: "/dashboard/proposals/create",
        element: <CreateProposalPage />,
        allowedRoles: ["admin", "subadmin", "agent", "user"],
      },
      {
        name: "Saved Proposals",
        icon: List,
        path: "/dashboard/proposals",
        element: <SavedProposalsPage />,
        allowedRoles: ["admin", "subadmin", "agent", "user"],
      },
    ],
  },
  {
    name: "Proposal Details",
    icon: Calendar,
    path: "/dashboard/proposals/:id",
    element: <ProposalDetailPage />,
    allowedRoles: ["admin", "subadmin", "agent", "user"],
    showInSidebar: false,
  },
  {
    name: "Book Proposal",
    icon: Calendar,
    path: "/dashboard/proposals/:id/book",
    element: <ProposalCheckoutPage />,
    allowedRoles: ["admin", "subadmin", "agent", "user"],
    showInSidebar: false,
  },
  {
    name: "Payment Follow-ups",
    icon: Clock,
    path: "/dashboard/payment-followups",
    element: <PaymentFollowupsPage />,
    allowedRoles: ["admin"],
    showInSidebar: true,
  },
  {
    name: "Bookings",
    icon: Calendar,
    path: "/dashboard/bookings",
    element: <BookingsPage />,
    allowedRoles: ["admin", "hotel_admin", "agent", "user"],
    showInSidebar: true,
  },
  {
    name: "Inventory",
    icon: Hotel,
    allowedRoles: ["admin"],
    showInSidebar: true,
    children: [
      {
        name: "View",
        icon: List,
        path: "/dashboard/inventory",
        element: <InventoryPage />,
        allowedRoles: ["admin"],
      },
      {
        name: "Add",
        icon: Plus,
        path: "/dashboard/inventory/add",
        element: <AddInventoryPage />,
        allowedRoles: ["admin"],
      },
    ],
  },
  {
    name: "Room Analytics",
    icon: Hotel,
    path: "/dashboard/inventory/analytics/:id",
    element: <PropertyAnalyticsPage />,
    allowedRoles: ["admin", "hotel_admin"],
    showInSidebar: false,
  },
  {
    name: "Team",
    icon: Users,
    allowedRoles: ["admin"],
    showInSidebar: true,
    children: [
      {
        name: "Add Team",
        icon: Users,
        path: "/dashboard/add-team",
        element: <AddTeam />,
        allowedRoles: ["admin"],
      },
      {
        name: "View Team",
        icon: Users,
        path: "/dashboard/view-team",
        element: <ViewTeam />,
        allowedRoles: ["admin"],
      },
    ],
  },
  {
    name: "Locations",
    icon: MapPin,
    path: "/dashboard/locations",
    element: <LocationsPage />,
    allowedRoles: ["admin"],
    showInSidebar: true,
  },
  {
    name: "Property Details",
    icon: Hotel,
    path: "/dashboard/properties/details/:id",
    element: <PropertyDetails />,
    allowedRoles: ["admin"],
    showInSidebar: false,
  },
  {
    name: "Vehicles",
    icon: Car,
    allowedRoles: ["admin"],
    showInSidebar: true,
    children: [
      {
        name: "View",
        icon: List,
        path: "/dashboard/vehicles",
        element: <VehicleInventoryPage />,
        allowedRoles: ["admin"],
      },
      {
        name: "Add",
        icon: Plus,
        path: "/dashboard/vehicles/add",
        element: <AddVehiclePage />,
        allowedRoles: ["admin"],
      },
      {
        name: "Request Booking",
        icon: Plus,
        path: "/dashboard/request-vehicle-booking",
        element: <RequestVehicleBooking />,
        allowedRoles: ["admin"],
      },
      {
        name: "Booking Status",
        icon: List,
        path: "/dashboard/vehicle-booking-status",
        element: <RequestBookingStatus />,
        allowedRoles: ["admin"],
      },
    ],
  },
  {
    name: "Activities",
    icon: Calendar,
    allowedRoles: ["admin"],
    showInSidebar: true,
    children: [
      {
        name: "View",
        icon: List,
        path: "/dashboard/activities",
        element: <ActivityInventoryPage />,
        allowedRoles: ["admin"],
      },
      {
        name: "Add",
        icon: Plus,
        path: "/dashboard/activities/add",
        element: <AddActivityWizardPage />,
        allowedRoles: ["admin"],
      },
    ],
  },
  {
    name: "Manage Images",
    icon: Camera,
    path: "/dashboard/images",
    element: <ManageImagesPage />,
    allowedRoles: ["admin", "hotel_admin"],
    showInSidebar: true,
  },

  // ========================
  // Vehicle Admin
  // ========================
  {
    name: "Vehicle Management",
    icon: Car,
    allowedRoles: ["vehicle_admin"],
    showInSidebar: true,
    children: [
      {
        name: "Dashboard",
        icon: Home,
        path: "/dashboard/vehicle-admin",
        element: <VehiclePanelDB />,
        allowedRoles: ["vehicle_admin"],
      },
      {
        name: "Mark Busy",
        icon: Clock,
        path: "/dashboard/mark-busy",
        element: <MarkBusy />,
        allowedRoles: ["admin", "vehicle_admin"],
      },
      {
        name: "View Busy",
        icon: List,
        path: "/dashboard/view-busy",
        element: <ViewBusy />,
        allowedRoles: ["vehicle_admin"],
      },
      {
        name: "Booking Requests",
        icon: List,
        path: "/dashboard/booking-requests",
        element: <BookingRequests />,
        allowedRoles: ["vehicle_admin"],
      },
    ],
  },

  // ========================
  // Hotel Admin
  // ========================
  {
    name: "Inventory Management",
    icon: Hotel,
    allowedRoles: ["hotel_admin"],
    showInSidebar: true,
    children: [
      {
        name: "Mark Room Busy",
        icon: Clock,
        path: "/dashboard/hotel-admin/mark-busy",
        element: <HotelMarkBusy />,
        allowedRoles: ["hotel_admin"],
      },
      {
        name: "View Busy Rooms",
        icon: List,
        path: "/dashboard/hotel-admin/view-busy",
        element: <HotelViewBusy />,
        allowedRoles: ["hotel_admin"],
      },
    ],
  },
];

/**
 * Extracts all leaf routes with an element to register under /dashboard in React Router.
 */
export const getFlattenedRoutes = (): FlattenedRoute[] => {
  const routes: FlattenedRoute[] = [];

  for (const item of navigationConfig) {
    if (item.children) {
      for (const child of item.children) {
        if (child.path && child.element) {
          const relativePath = child.path.replace(/^\/dashboard\/?/, "");
          routes.push({
            path: relativePath,
            element: child.element,
            allowedRoles: child.allowedRoles,
            name: child.name,
          });
        }
      }
    } else if (item.path && item.element) {
      const relativePath = item.path.replace(/^\/dashboard\/?/, "");
      routes.push({
        path: relativePath,
        element: item.element,
        allowedRoles: item.allowedRoles,
        name: item.name,
      });
    }
  }

  return routes;
};

/**
 * Filters the navigation hierarchy for the sidebar according to the user's role.
 */
export const getSidebarNavigation = (role?: Role) => {
  if (!role) return [];

  return navigationConfig
    .filter((item) => item.showInSidebar !== false && item.allowedRoles.includes(role))
    .map((item) => {
      if (!item.children) {
        return {
          name: item.name,
          icon: item.icon,
          path: item.path,
        };
      }

      const visibleChildren = item.children
        .filter((child) => child.showInSidebar !== false)
        .map((child) => ({
          name: child.name,
          icon: child.icon,
          path: child.path,
        }));

      if (visibleChildren.length === 0 && !item.path) {
        return null;
      }

      return {
        name: item.name,
        icon: item.icon,
        path: item.path,
        children: visibleChildren.length > 0 ? visibleChildren : undefined,
      };
    })
    .filter(Boolean) as {
      name: string;
      icon: React.ElementType;
      path?: string;
      children?: { name: string; path?: string; icon?: React.ElementType }[];
    }[];
};

const matchesPath = (pattern: string, pathname: string): boolean => {
  const normPattern = pattern.toLowerCase();
  const normPath = pathname.toLowerCase();
  if (normPattern === normPath) return true;
  if (!normPattern.includes(":")) return false;

  const regexStr = "^" + normPattern.replace(/:[^/]+/g, "[^/]+") + "$";
  return new RegExp(regexStr).test(normPath);
};

/**
 * Resolves the display title for any given route pathname (including parameterized paths).
 */
export const getPageTitle = (pathname: string): string => {
  if (pathname === "/dashboard" || pathname === "/dashboard/") {
    return "Dashboard";
  }

  for (const item of navigationConfig) {
    if (item.path && matchesPath(item.path, pathname)) return item.name;
    if (item.children) {
      for (const child of item.children) {
        if (child.path && matchesPath(child.path, pathname)) return child.name;
      }
    }
  }

  return "Dashboard";
};
