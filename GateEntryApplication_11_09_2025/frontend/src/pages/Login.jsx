import React, { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { setUser, reset } from "../features/auth/authSlice";
import { useNavigate, Link, useLocation } from "react-router-dom";
import logo from "../assets/images/gala_logo.png";
import axios from "axios";
import bgImage from "../assets/images/background_img.png";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [gate, setGate] = useState("");
  const [csrfToken, setCsrfToken] = useState("");
  const [localError, setLocalError] = useState("");
  const [isFocused, setIsFocused] = useState({
    email: false,
    password: false,
    gate: false,
  });

  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();

  const { user, isLoading, isError, message } = useSelector(
    (state) => state.auth
  );

  useEffect(() => {
    axios
      .get(`${import.meta.env.VITE_API_URL}/api/csrf-token`, {
        withCredentials: true,
      })
      .then((res) => {
        setCsrfToken(res.data.csrfToken);
      })
      .catch((err) => {
        console.error("Failed to fetch CSRF token:", err);
        setLocalError("Could not initialize secure login.");
      });
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLocalError("");

    try {
      const res = await axios.post(
        `${import.meta.env.VITE_API_URL}/api/auth/login`,
        {
          email: email.trim(),
          password: password.trim(),
          gate: gate.trim(),
        },
        {
          withCredentials: true,
          headers: {
            "Content-Type": "application/json",
            "X-CSRF-Token": csrfToken,
          },
        }
      );

      const userInfo = res.data?.user;

      if (userInfo?.role) {
        dispatch(setUser(userInfo));

        const from = location.state?.from?.pathname;
        if (from) {
          navigate(from, { replace: true });
        } else {
          navigate(userInfo.role === "admin" ? "/dashboard" : "/dashboard", {
            replace: true,
          });
        }
      } else {
        setLocalError("Login failed: Invalid user information.");
        dispatch(reset());
      }
    } catch (err) {
      console.error("Login error:", err);
      setLocalError(err.response?.data?.message || "Login failed.");
      dispatch(reset());
    }
  };

  useEffect(() => {
    return () => {
      dispatch(reset());
    };
  }, [dispatch]);

  const handleFocus = (field) => {
    setIsFocused((prev) => ({ ...prev, [field]: true }));
  };

  const handleBlur = (field) => {
    setIsFocused((prev) => ({ ...prev, [field]: false }));
  };

  return (
    <section
      className="min-h-screen flex items-center justify-center p-4 bg-cover bg-center bg-no-repeat relative overflow-hidden"
      style={{ backgroundImage: `url(${bgImage})` }}
    >
      {/* Enhanced glossy overlay with gradient and light effects */}
      <div className="absolute inset-0 bg-gradient-to-br from-blue-600/20 via-purple-500/15 to-indigo-700/25"></div>

      {/* Light effect elements */}
      <div className="absolute top-0 left-0 w-72 h-72 bg-blue-400/10 rounded-full filter blur-3xl -translate-x-1/2 -translate-y-1/2"></div>
      <div className="absolute bottom-0 right-0 w-96 h-96 bg-purple-400/10 rounded-full filter blur-3xl translate-x-1/3 translate-y-1/3"></div>
      <div className="absolute top-1/2 left-1/2 w-64 h-64 bg-indigo-400/10 rounded-full filter blur-3xl -translate-x-1/2 -translate-y-1/2"></div>

      {/* Shiny particles effect */}
      <div className="absolute inset-0 overflow-hidden">
        {[...Array(15)].map((_, i) => (
          <div
            key={i}
            className="absolute bg-white/30 rounded-full animate-pulse"
            style={{
              width: `${Math.random() * 10 + 2}px`,
              height: `${Math.random() * 10 + 2}px`,
              top: `${Math.random() * 100}%`,
              left: `${Math.random() * 100}%`,
              animationDelay: `${Math.random() * 2}s`,
              animationDuration: `${Math.random() * 3 + 2}s`,
            }}
          ></div>
        ))}
      </div>

      <div className="w-full max-w-md bg-white/95 p-8 rounded-2xl shadow-2xl z-10 transform transition-all duration-300 hover:shadow-2xl backdrop-blur-sm border border-white/30 relative">
        {/* Subtle shine effect on card */}
        <div className="absolute -inset-1 bg-gradient-to-r from-blue-400/10 to-purple-400/10 rounded-2xl blur-sm opacity-50"></div>

        <div className="flex justify-center mb-6 relative">
          <div className="relative">
            <img
              src={logo}
              alt="Logo"
              className="h-16 transition-transform duration-300 hover:scale-110 z-10 relative"
            />
            <div className="absolute -inset-2 bg-blue-200/40 rounded-full blur opacity-70"></div>
            {/* Logo shine effect */}
            <div className="absolute inset-0 bg-gradient-to-br from-white/30 to-transparent rounded-full opacity-50"></div>
          </div>
        </div>

        <h1 className="text-3xl font-bold text-center mb-2 bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent relative">
          Welcome Back
          {/* Text shine effect */}
          <span className="absolute -inset-1 bg-white/20 blur rounded-full"></span>
        </h1>
        <p className="text-center text-gray-600 mb-8 relative z-10">
          Sign in to access your account
        </p>

        {(isError || localError) && (
          <div className="bg-red-50 border-l-4 border-red-500 text-red-700 p-4 rounded-lg mb-6 flex items-start relative z-10 shadow-md">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-5 w-5 mr-2 mt-0.5 flex-shrink-0"
              viewBox="0 0 20 20"
              fill="currentColor"
            >
              <path
                fillRule="evenodd"
                d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
                clipRule="evenodd"
              />
            </svg>
            <span>{message || localError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5 relative z-10">
          <div className="relative">
            <label
              className={`absolute left-4 transition-all duration-300 ${
                isFocused.email || email
                  ? "top-0 text-xs text-blue-600 bg-white px-1 z-10"
                  : "top-3 text-sm text-gray-500"
              }`}
            >
              Email
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              onFocus={() => handleFocus("email")}
              onBlur={() => handleBlur("email")}
              className="w-full p-4 pt-5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-300 bg-white/90"
              autoComplete="email"
            />
            {/* Input shine effect */}
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent opacity-0 hover:opacity-100 transition-opacity duration-300 rounded-xl pointer-events-none"></div>
          </div>

          <div className="relative">
            <label
              className={`absolute left-4 transition-all duration-300 ${
                isFocused.password || password
                  ? "top-0 text-xs text-blue-600 bg-white px-1 z-10"
                  : "top-3 text-sm text-gray-500"
              }`}
            >
              Password
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              onFocus={() => handleFocus("password")}
              onBlur={() => handleBlur("password")}
              className="w-full p-4 pt-5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-300 bg-white/90"
              autoComplete="current-password"
            />
            {/* Input shine effect */}
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent opacity-0 hover:opacity-100 transition-opacity duration-300 rounded-xl pointer-events-none"></div>
          </div>

          <div className="relative">
            <label
              className={`absolute left-4 transition-all duration-300 ${
                isFocused.gate || gate
                  ? "top-0 text-xs text-blue-600 bg-white px-1 z-10"
                  : "top-3 text-sm text-gray-500"
              }`}
            >
              Gate
            </label>
            <select
              required
              value={gate}
              onChange={(e) => setGate(e.target.value)}
              onFocus={() => handleFocus("gate")}
              onBlur={() => handleBlur("gate")}
              className="w-full p-4 pt-5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent appearance-none transition-all duration-300 bg-white/90"
            >
              <option value=""></option>
              <option value="CSS">CSS</option>
              <option value="DSS">DSS</option>
              <option value="SFS">SFS</option>
            </select>
            <div className="absolute inset-y-0 right-0 flex items-center px-2 pointer-events-none">
              <svg
                className="h-5 w-5 text-gray-500"
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 20 20"
                fill="currentColor"
              >
                <path
                  fillRule="evenodd"
                  d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z"
                  clipRule="evenodd"
                />
              </svg>
            </div>
            {/* Input shine effect */}
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent opacity-0 hover:opacity-100 transition-opacity duration-300 rounded-xl pointer-events-none"></div>
          </div>

          <div className="flex items-center justify-between pt-2">
            <div className="flex items-center">
              <input
                id="remember-me"
                name="remember-me"
                type="checkbox"
                className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
              />
              <label
                htmlFor="remember-me"
                className="ml-2 block text-sm text-gray-700"
              >
                Remember me
              </label>
            </div>
            <Link
              to="/forgot-password"
              className="text-sm font-medium text-blue-600 hover:text-blue-500 transition-colors duration-300"
            >
              Forgot password?
            </Link>
          </div>

          <button
            type="submit"
            disabled={isLoading || !csrfToken}
            className={`w-full py-3 px-4 rounded-xl text-white font-medium shadow-md transition-all duration-300 relative overflow-hidden ${
              isLoading || !csrfToken
                ? "bg-gray-400 cursor-not-allowed"
                : "bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 hover:shadow-lg transform hover:-translate-y-0.5"
            }`}
          >
            {/* Button shine effect */}
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/30 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-700"></div>
            <div className="flex items-center justify-center relative">
              {isLoading && (
                <svg
                  className="animate-spin -ml-1 mr-2 h-5 w-5 text-white"
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                >
                  <circle
                    className="opacity-25"
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    strokeWidth="4"
                  ></circle>
                  <path
                    className="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                  ></path>
                </svg>
              )}
              {isLoading ? "Signing in..." : "Sign In"}
            </div>
          </button>

          <div className="relative my-6">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-gray-300"></div>
            </div>
            <div className="relative flex justify-center text-sm">
              <span className="px-2 bg-white/95 text-gray-500">
                New to our platform?
              </span>
            </div>
          </div>

          <div className="text-center">
            <Link
              to="/register"
              className="inline-flex items-center font-medium text-blue-600 hover:text-blue-500 transition-colors duration-300 group"
            >
              Create an account
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-4 w-4 ml-1 transform group-hover:translate-x-1 transition-transform"
                viewBox="0 0 20 20"
                fill="currentColor"
              >
                <path
                  fillRule="evenodd"
                  d="M10.293 5.293a1 1 0 011.414 0l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414-1.414L12.586 11H5a1 1 0 110-2h7.586l-2.293-2.293a1 1 0 010-1.414z"
                  clipRule="evenodd"
                />
              </svg>
            </Link>
          </div>
        </form>
      </div>
    </section>
  );
}
