"use client";

import { useState, useEffect } from "react";

export default function StudentPortalApp() {
  // Navigation & Auth State
  const [view, setView] = useState("login"); // 'login' | 'register' | 'profile'
  const [currentUser, setCurrentUser] = useState(null);

  // Auth Form Inputs
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  // Profile Data Inputs
  const [profilePic, setProfilePic] = useState("");
  const [hobby, setHobby] = useState("");
  const [quote, setQuote] = useState("");
  const [socials, setSocials] = useState({
    facebook: "",
    instagram: "",
    tiktok: "",
    github: "",
    twitter: "",
  });

  // UI Mode for Profile (Edit vs View)
  const [isEditing, setIsEditing] = useState(false);

  // Check if user is already logged in on page load
  useEffect(() => {
    const savedSession = localStorage.getItem("currentUser");
    const users = JSON.parse(localStorage.getItem("users") || "{}");

    if (savedSession && users[savedSession]) {
      loadUserData(savedSession, users[savedSession]);
      setView("profile");
    }
  }, []);

  const loadUserData = (userKey, userData) => {
    setCurrentUser(userKey);
    setProfilePic(userData.profilePic || "");
    setHobby(userData.hobby || "");
    setQuote(userData.quote || "");
    setSocials({
      facebook: userData.socials?.facebook || "",
      instagram: userData.socials?.instagram || "",
      tiktok: userData.socials?.tiktok || "",
      github: userData.socials?.github || "",
      twitter: userData.socials?.twitter || "",
    });
  };

  // Handle Account Creation
  const handleRegister = (e) => {
    e.preventDefault();
    if (!username.trim() || !password.trim()) return;

    const existingUsers = JSON.parse(localStorage.getItem("users") || "{}");

    if (existingUsers[username]) {
      alert("Username already exists! Please choose another.");
      return;
    }

    const newUser = {
      password,
      profilePic: "",
      hobby: "",
      quote: "",
      socials: {
        facebook: "",
        instagram: "",
        tiktok: "",
        github: "",
        twitter: "",
      },
    };

    existingUsers[username] = newUser;
    localStorage.setItem("users", JSON.stringify(existingUsers));
    localStorage.setItem("currentUser", username);

    loadUserData(username, newUser);
    setIsEditing(true); // Automatically open profile setup after creating account
    setView("profile");
    setUsername("");
    setPassword("");
  };

  // Handle Login
  const handleLogin = (e) => {
    e.preventDefault();
    const existingUsers = JSON.parse(localStorage.getItem("users") || "{}");

    if (existingUsers[username] && existingUsers[username].password === password) {
      localStorage.setItem("currentUser", username);
      loadUserData(username, existingUsers[username]);
      setIsEditing(false);
      setView("profile");
      setUsername("");
      setPassword("");
    } else {
      alert("Invalid username or password!");
    }
  };

  // Handle Logout
  const handleLogout = () => {
    localStorage.removeItem("currentUser");
    setCurrentUser(null);
    setView("login");
  };

  // Handle Profile Picture File Upload (Converts image to Base64 for localStorage)
  const handleImageUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onloadend = () => {
      setProfilePic(reader.result);
    };
    reader.readAsDataURL(file);
  };

  // Save Profile Changes
  const handleSaveProfile = (e) => {
    e.preventDefault();
    const existingUsers = JSON.parse(localStorage.getItem("users") || "{}");

    if (existingUsers[currentUser]) {
      existingUsers[currentUser] = {
        ...existingUsers[currentUser],
        profilePic,
        hobby,
        quote,
        socials,
      };
      localStorage.setItem("users", JSON.stringify(existingUsers));
      setIsEditing(false);
      alert("Profile saved!");
    }
  };

  // Helper to ensure links open properly in a new tab even if user forgot "https://"
  const formatUrl = (url) => {
    if (!url) return "#";
    return url.startsWith("http://") || url.startsWith("https://")
      ? url
      : `https://${url}`;
  };

  // ==========================================
  // VIEW 1 & 2: LOGIN & REGISTER (Same Page)
  // ==========================================
  if (view === "login" || view === "register") {
    const isLogin = view === "login";

    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4">
        <div className="max-w-md w-full bg-white rounded-xl shadow-md p-8 border border-slate-100">
          <h2 className="text-2xl font-bold text-center text-slate-800 mb-2">
            {isLogin ? "Welcome Back" : "Create an Account"}
          </h2>
          <p className="text-sm text-center text-slate-500 mb-6">
            {isLogin
              ? "Please enter your account details."
              : "Sign up to build your student profile."}
          </p>

          <form
            onSubmit={isLogin ? handleLogin : handleRegister}
            className="space-y-4"
          >
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Username
              </label>
              <input
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder={
                  isLogin ? "Enter your username" : "Choose a username"
                }
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-800"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Password
              </label>
              <input
                type={showPassword ? "text" : "password"}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={
                  isLogin ? "Enter your password" : "Create a password"
                }
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-800"
              />
            </div>

            <div className="flex items-center">
              <input
                id="show-password"
                type="checkbox"
                checked={showPassword}
                onChange={(e) => setShowPassword(e.target.checked)}
                className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-slate-300 rounded"
              />
              <label
                htmlFor="show-password"
                className="ml-2 block text-sm text-slate-600"
              >
                Show Password
              </label>
            </div>

            <button
              type="submit"
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 px-4 rounded-lg transition duration-200"
            >
              {isLogin ? "Login" : "Sign Up"}
            </button>
          </form>

          {/* Toggle between Login and Create Account without leaving the page */}
          <p className="text-sm text-center text-slate-600 mt-6">
            {isLogin ? "Don't have an account? " : "Already have an account? "}
            <button
              type="button"
              onClick={() => {
                setView(isLogin ? "register" : "login");
                setUsername("");
                setPassword("");
              }}
              className="text-blue-600 hover:underline font-medium"
            >
              {isLogin ? "Create an account" : "Log in"}
            </button>
          </p>

          <p className="text-xs text-center text-slate-400 mt-4">
            Student Login Portal
          </p>
        </div>
      </div>
    );
  }

  // ==========================================
  // VIEW 3: STUDENT PROFILE DASHBOARD
  // ==========================================
  return (
    <div className="min-h-screen bg-slate-50 py-10 px-4">
      <div className="max-w-xl mx-auto bg-white rounded-2xl shadow-md border border-slate-100 overflow-hidden">
        {/* Top Banner */}
        <div className="bg-blue-600 h-28 relative">
          <button
            onClick={handleLogout}
            className="absolute top-4 right-4 bg-white/20 hover:bg-white/30 text-white text-xs font-medium px-3 py-1.5 rounded-lg backdrop-blur-sm transition"
          >
            Logout
          </button>
        </div>

        <div className="px-8 pb-8">
          {/* Profile Picture Avatar */}
          <div className="relative -mt-14 mb-4 flex justify-between items-end">
            <div className="w-28 h-28 rounded-full border-4 border-white bg-slate-200 overflow-hidden shadow-md flex items-center justify-center">
              {profilePic ? (
                <img
                  src={profilePic}
                  alt="Profile"
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="text-3xl font-bold text-slate-400">
                  {currentUser?.charAt(0).toUpperCase()}
                </span>
              )}
            </div>

            {!isEditing && (
              <button
                onClick={() => setIsEditing(true)}
                className="bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-medium px-4 py-2 rounded-lg transition"
              >
                Edit Profile
              </button>
            )}
          </div>

          <h1 className="text-2xl font-bold text-slate-800">@{currentUser}</h1>

          {isEditing ? (
            /* EDIT PROFILE FORM */
            <form onSubmit={handleSaveProfile} className="mt-6 space-y-5">
              {/* Upload Profile Picture */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Add Profile Picture
                </label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageUpload}
                  className="block w-full text-sm text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-600 hover:file:bg-blue-100"
                />
              </div>

              {/* Hobby */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  What&apos;s your hobby?
                </label>
                <input
                  type="text"
                  value={hobby}
                  onChange={(e) => setHobby(e.target.value)}
                  placeholder="e.g., Coding, Gaming, Basketball, Reading..."
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-800"
                />
              </div>

              {/* Quote */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Favorite Quote
                </label>
                <textarea
                  rows="2"
                  value={quote}
                  onChange={(e) => setQuote(e.target.value)}
                  placeholder="Write a quote that inspires you..."
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-800"
                />
              </div>

              {/* Social Media Links */}
              <div className="space-y-3 pt-2 border-t border-slate-100">
                <h3 className="text-sm font-semibold text-slate-700">
                  Add Social Media Links
                </h3>

                {[
                  { key: "facebook", label: "Facebook URL", placeholder: "https://facebook.com/yourname" },
                  { key: "instagram", label: "Instagram URL", placeholder: "https://instagram.com/yourname" },
                  { key: "tiktok", label: "TikTok URL", placeholder: "https://tiktok.com/@yourname" },
                  { key: "github", label: "GitHub URL", placeholder: "https://github.com/yourname" },
                  { key: "twitter", label: "X / Twitter URL", placeholder: "https://x.com/yourname" },
                ].map((platform) => (
                  <div key={platform.key}>
                    <label className="block text-xs font-medium text-slate-500 mb-1">
                      {platform.label}
                    </label>
                    <input
                      type="text"
                      value={socials[platform.key]}
                      onChange={(e) =>
                        setSocials({ ...socials, [platform.key]: e.target.value })
                      }
                      placeholder={platform.placeholder}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-800"
                    />
                  </div>
                ))}
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="submit"
                  className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 px-4 rounded-lg transition"
                >
                  Save Profile
                </button>
                <button
                  type="button"
                  onClick={() => setIsEditing(false)}
                  className="px-4 py-2 border border-slate-300 text-slate-600 rounded-lg hover:bg-slate-50 transition"
                >
                  Cancel
                </button>
              </div>
            </form>
          ) : (
            /* VIEW PROFILE MODE */
            <div className="mt-6 space-y-6">
              {/* Quote Display */}
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-100">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1">
                  Quote
                </p>
                <p className="text-slate-700 italic">
                  {quote ? `"${quote}"` : "No quote added yet."}
                </p>
              </div>

              {/* Hobby Display */}
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1">
                  Hobby
                </p>
                <p className="text-slate-800 font-medium">
                  {hobby || "No hobby added yet."}
                </p>
              </div>

              {/* Clickable Social Media Buttons */}
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-3">
                  Social Media Links
                </p>
                <div className="flex flex-wrap gap-2">
                  {Object.entries(socials).map(([platform, link]) => {
                    if (!link.trim()) return null;
                    return (
                      <a
                        key={platform}
                        href={formatUrl(link)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 px-4 py-2 bg-blue-50 hover:bg-blue-600 text-blue-600 hover:text-white font-medium text-sm rounded-lg capitalize transition duration-200"
                      >
                        {platform} ↗
                      </a>
                    );
                  })}

                  {Object.values(socials).every((val) => !val.trim()) && (
                    <p className="text-sm text-slate-500">
                      No social links added. Click &quot;Edit Profile&quot; to add yours.
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}