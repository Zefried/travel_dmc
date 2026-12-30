import { useContext, type ReactNode } from "react";
import { Link, NavLink } from "react-router-dom";
import { Compass, Home, Phone, FileText, MessageCircle, LogIn, UserPlus, LayoutDashboard } from "lucide-react";
import { AuthContext } from "../../../Context/AuthContext";
import { BRAND_NAME, buildWhatsAppUrl } from "../data/packages";
import "../styles/m3.css";

interface M3ShellProps {
  children: ReactNode;
  stickyBar?: ReactNode;
}

export const M3Shell = ({ children, stickyBar }: M3ShellProps) => {
  const auth = useContext(AuthContext);
  const quickWhatsApp = buildWhatsAppUrl(
    `Hi ${BRAND_NAME}, I would like to enquire about a Northeast India tour package.`
  );

  return (
    <div className="m3-app">
      {/* M3 Top App Bar */}
      <header className="m3-topbar">
        <div className="m3-topbar-inner">
          <Link to="/home" className="m3-brand">
            <div className="m3-brand-badge">AH</div>
            <div className="m3-brand-text">
              <span className="m3-brand-name">{BRAND_NAME}</span>
              <span className="m3-brand-tag">Northeast India Specialists</span>
            </div>
          </Link>

          <nav className="m3-desktop-nav" aria-label="Main navigation">
            <NavLink to="/home" className={({ isActive }) => `m3-nav-link ${isActive ? "active" : ""}`}>
              Packages
            </NavLink>
            <NavLink to="/contact" className={({ isActive }) => `m3-nav-link ${isActive ? "active" : ""}`}>
              Contact
            </NavLink>
            <NavLink to="/terms" className={({ isActive }) => `m3-nav-link ${isActive ? "active" : ""}`}>
              Terms
            </NavLink>
            <NavLink to="/disclaimer" className={({ isActive }) => `m3-nav-link ${isActive ? "active" : ""}`}>
              Disclaimer
            </NavLink>
          </nav>

          <div className="m3-topbar-actions" style={{ display: "flex", alignItems: "center", gap: 8 }}>
            {auth?.isAuthenticated ? (
              <Link to="/dashboard" className="m3-btn m3-btn-primary">
                <LayoutDashboard size={15} />
                <span>Dashboard</span>
              </Link>
            ) : (
              <>
                <Link to="/login" className="m3-btn m3-btn-tonal">
                  <LogIn size={15} />
                  <span>Login</span>
                </Link>
                <Link to="/login?mode=register" className="m3-btn m3-btn-primary">
                  <UserPlus size={15} />
                  <span>Sign Up</span>
                </Link>
              </>
            )}
            <a
              href={quickWhatsApp}
              target="_blank"
              rel="noopener noreferrer"
              className="m3-btn m3-btn-tonal"
            >
              <MessageCircle size={16} />
              <span>WhatsApp</span>
            </a>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="m3-main">
        {children}

        <footer className="m3-footer">
          <span>© {new Date().getFullYear()} {BRAND_NAME}. All rights reserved.</span>
          <div className="m3-footer-links">
            <Link to="/terms">Terms & Conditions</Link>
            <Link to="/disclaimer">Disclaimer</Link>
            <Link to="/contact">Contact</Link>
            <Link to="/login">Agent Login</Link>
          </div>
        </footer>
      </main>

      {/* Optional Sticky Bottom Horizontal Bar */}
      {stickyBar}

      {/* M3 Mobile Bottom Navigation */}
      <nav className="m3-bottom-nav" aria-label="Mobile navigation">
        <NavLink to="/home" className={({ isActive }) => `m3-bottom-item ${isActive ? "active" : ""}`}>
          <div className="m3-bottom-pill">
            <Home size={18} />
          </div>
          <span>Home</span>
        </NavLink>

        <NavLink to="/contact" className={({ isActive }) => `m3-bottom-item ${isActive ? "active" : ""}`}>
          <div className="m3-bottom-pill">
            <Phone size={18} />
          </div>
          <span>Contact</span>
        </NavLink>

        <NavLink to="/terms" className={({ isActive }) => `m3-bottom-item ${isActive ? "active" : ""}`}>
          <div className="m3-bottom-pill">
            <FileText size={18} />
          </div>
          <span>Terms</span>
        </NavLink>

        <NavLink to="/disclaimer" className={({ isActive }) => `m3-bottom-item ${isActive ? "active" : ""}`}>
          <div className="m3-bottom-pill">
            <Compass size={18} />
          </div>
          <span>Disclaimer</span>
        </NavLink>
      </nav>
    </div>
  );
};
