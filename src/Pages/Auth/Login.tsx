import {useState, useEffect, useContext } from "react";
import { Eye, EyeOff, Mail, Lock, User, Phone, ArrowLeft } from "lucide-react";
import "./Styles/Login.css";
import api from "../../api/axios";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { AuthContext } from "../../Context/AuthContext";

interface LoginPayload {
  email: string;
  phone: string;
  password: string;
}

interface LoginResponse {
  status: boolean;
  data: {
    user: any;
    token: string;
  };
  code: number;
}

interface ApiError {
  response?: {
    data?: {
      message?: string;
    };
  };
  message?: string;
}


export const Login = () => {
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    
    const auth = useContext(AuthContext);
    if (!auth) {
      throw new Error("AuthContext not found");
    }

    const { login } = auth;

    useEffect(() => {
      if (auth?.isAuthenticated && location.pathname === "/login") {
        navigate(auth.user?.role === "user" ? "/home" : "/dashboard");
      }
    }, [auth?.isAuthenticated, auth?.user?.role, navigate, location]);

    const [mode, setMode] = useState<"login" | "register">(
      searchParams.get("mode") === "register" ? "register" : "login"
    );
    const [registerRole, setRegisterRole] = useState<"user" | "agent">(
      searchParams.get("role") === "agent" ? "agent" : "user"
    );
    const [showPassword, setShowPassword] = useState<boolean>(false);

    useEffect(() => {
      setMode(searchParams.get("mode") === "register" ? "register" : "login");
      setRegisterRole(searchParams.get("role") === "agent" ? "agent" : "user");
    }, [searchParams]);

    const [name, setName] = useState<string>("");
    const [phone, setPhone] = useState<string>("");
    const [email, setEmail] = useState<string>("");
    const [password, setPassword] = useState<string>("");

    const [loading, setLoading] = useState<boolean>(false);
    const [error, setError] = useState<string>("");

    const handleSubmit = async (e: React.SyntheticEvent<HTMLFormElement>) => {
        e.preventDefault();

        if (mode === "register") {
          if (!name.trim() || !email.trim() || !password) {
            setError("Name, valid email, and password (min 8 chars) are required");
            return;
          }
          if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim())) {
            setError("Please enter a valid email address (e.g. agent@domain.com)");
            return;
          }
          setLoading(true);
          setError("");
          try {
            const res = await api.post<LoginResponse>("/register", {
              name: name.trim(),
              email: email.trim(),
              phone: phone.trim() || null,
              password,
              role: registerRole,
            });
            if (res.data.status) {
              login(res.data.data.token, res.data.data.user);
              navigate(res.data.data.user?.role === "user" ? "/home" : "/dashboard");
            }
          } catch (err: unknown) {
            const eObj = err as ApiError;
            setError(eObj?.response?.data?.message || eObj?.message || "Registration failed");
          } finally {
            setLoading(false);
          }
          return;
        }

        if (!email || !password) {
          setError("Please enter both email/phone and password");
          return;
        }

        setLoading(true);
        setError("");

        try {
          const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
          const payload: Partial<LoginPayload> = {
            password,
          };
          
          if (isEmail) {
            payload.email = email;
          } else {
            payload.phone = email;
          }

          const res = await api.post<LoginResponse>("/login", payload);
        
          if (res.data.status) {
            login(res.data.data.token, res.data.data.user);
            navigate(res.data.data.user?.role === "user" ? "/home" : "/dashboard");
          }

        } catch (err: unknown) {
            const error = err as ApiError;

            const message =
            error?.response?.data?.message ||
            error?.message ||
            "Login failed";

          setError(message);
        } finally {
          setLoading(false);
        }
    };

    return (
      <div className="lg-page">
        <Link to="/home" className="lg-back-link">
          <ArrowLeft size={14} />
          <span>Back to Asian Holidays</span>
        </Link>

        <div className="lg-login-card">
            <div className="lg-login-header">
              <Link to="/home" className="lg-brand-row">
                <span className="lg-brand-badge">AH</span>
                <span className="lg-brand-name">Asian Holidays</span>
              </Link>

              {mode === "register" && (
                <div>
                  <span className="lg-role-pill">
                    {registerRole === "agent" ? "Travel Agent Account" : "Traveler Account"}
                  </span>
                </div>
              )}

              <h1 className="lg-title">
                {mode === "register"
                  ? registerRole === "agent"
                    ? "Register as Agent"
                    : "Create your account"
                  : "Welcome back"}
              </h1>
              <p className="lg-subtitle">
                {mode === "register"
                  ? registerRole === "agent"
                    ? "Build custom trip proposals with partner markup"
                    : "Plan custom trips and manage your bookings easily"
                  : "Sign in to continue to Asian Holidays"}
              </p>
            </div>

            <form className="lg-login-body" onSubmit={handleSubmit}>
              {mode === "register" && (
                <>
                  <div className="lg-form-group">
                    <label>Full Name</label>
                    <div className="lg-input-wrapper">
                      <User className="lg-icon lg-left" />
                      <input type="text" placeholder="Enter your name" value={name} onChange={(e) => { setName(e.target.value); setError(""); }} />
                    </div>
                  </div>
                  <div className="lg-form-group">
                    <label>Phone (Optional)</label>
                    <div className="lg-input-wrapper">
                      <Phone className="lg-icon lg-left" />
                      <input type="text" placeholder="Enter phone number" value={phone} onChange={(e) => { setPhone(e.target.value); setError(""); }} />
                    </div>
                  </div>
                </>
              )}
              <div className="lg-form-group">
                  <label>{mode === "register" ? "Email Address *" : "Email Address / Phone"}</label>
                  <div className="lg-input-wrapper">
                  <Mail className="lg-icon lg-left" />
                  <input
                      type="text"
                      placeholder="Enter email or phone"
                      value={email}
                      onChange={(e) => {
                      setEmail(e.target.value);
                      setError("");
                      }}
                  />
                  </div>
              </div>

              <div className="lg-form-group">
                  <label>Password</label>
                  <div className="lg-input-wrapper">
                  <Lock className="lg-icon lg-left" />
                  <input
                      type={showPassword ? "text" : "password"}
                      placeholder="Enter your password"
                      value={password}
                      onChange={(e) => {
                      setPassword(e.target.value);
                      setError(""); 
                      }}
                  />

                  <button
                      type="button"
                      className="lg-icon-btn"
                      onClick={() => setShowPassword(!showPassword)}
                  >
                      {showPassword ? <EyeOff /> : <Eye />}
                  </button>
                  </div>
              </div>

              {error && <p className="lg-error-text">{error}</p>}

              <button className="lg-login-btn" type="submit" disabled={loading}>
                  {loading
                    ? mode === "register"
                      ? "Creating account..."
                      : "Signing in..."
                    : mode === "register"
                      ? registerRole === "agent"
                        ? "Create Agent Account"
                        : "Sign Up"
                      : "Sign In"}
              </button>

              <div className="lg-divider" />

              {mode === "register" ? (
                <div className="lg-switch-area">
                  <div>
                    {registerRole === "user" ? (
                      <>
                        Are you a travel agent?{" "}
                        <button
                          type="button"
                          className="lg-link-btn"
                          onClick={() => { setRegisterRole("agent"); setError(""); }}
                        >
                          Sign up as Agent →
                        </button>
                      </>
                    ) : (
                      <>
                        Booking for yourself?{" "}
                        <button
                          type="button"
                          className="lg-link-btn"
                          onClick={() => { setRegisterRole("user"); setError(""); }}
                        >
                          Sign up as Customer →
                        </button>
                      </>
                    )}
                  </div>
                  <button
                    type="button"
                    className="lg-link-btn lg-link-muted"
                    onClick={() => { setMode("login"); setError(""); }}
                  >
                    Already have an account? Sign In
                  </button>
                </div>
              ) : (
                <div className="lg-switch-area">
                  <div>
                    New to Asian Holidays?{" "}
                    <button
                      type="button"
                      className="lg-link-btn"
                      onClick={() => { setMode("register"); setRegisterRole("user"); setError(""); }}
                    >
                      Create an account
                    </button>
                  </div>
                </div>
              )}
            </form>

            <p className="lg-login-note">
              Protected &amp; encrypted sign-in
            </p>
        </div>
      </div>
    );
};