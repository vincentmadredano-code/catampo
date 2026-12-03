"use client";

import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import StudentScheduleSection from "@/components/StudentScheduleSection";

async function hashPassword(password) {
  const encoder = new TextEncoder();
  const data = encoder.encode(password);
  const hashBuffer = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

const SAFE_PROFILE_COLUMNS =
  "id, username, avatar_url, hobbies, favorite_quote, facebook_url, instagram_url, tiktok_url, github_url, twitter_url";

export default function StudentPortalApp() {
  const [view, setView] = useState("login");
  const [currentUser, setCurrentUser] = useState(null);
  const [currentUserId, setCurrentUserId] = useState(null);
  const [viewingUser, setViewingUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [showScheduleView, setShowScheduleView] = useState(true);

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [inviteCode, setInviteCode] = useState("");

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

  const [isEditing, setIsEditing] = useState(false);
  const [classmates, setClassmates] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [showDropdown, setShowDropdown] = useState(false);

  const isOwnProfile = Boolean(currentUser && viewingUser === currentUser);

  const applyProfileToState = (userData) => {
    setViewingUser(userData.username);
    setProfilePic(userData.avatar_url || "");
    setHobby(userData.hobbies || "");
    setQuote(userData.favorite_quote || "");
    setSocials({
      facebook: userData.facebook_url || "",
      instagram: userData.instagram_url || "",
      tiktok: userData.tiktok_url || "",
      github: userData.github_url || "",
      twitter: userData.twitter_url || "",
    });
  };

  const fetchClassmates = async () => {
    const { data, error } = await supabase
      .from("profiles")
      .select("username, avatar_url, hobbies")
      .order("username", { ascending: true });

    if (!error && data) {
      setClassmates(data);
    }
  };

  const handleSelectProfile = async (targetUsername) => {
    setIsEditing(false);
    setSearchQuery("");
    setShowDropdown(false);
    setShowScheduleView(false);

    const { data: userData, error } = await supabase
      .from("profiles")
      .select(SAFE_PROFILE_COLUMNS)
      .eq("username", targetUsername)
      .maybeSingle();

    if (!error && userData) {
      applyProfileToState(userData);
    }
  };

  useEffect(() => {
    const restoreSession = async () => {
      const savedSession = localStorage.getItem("currentUser");
      if (!savedSession) {
        setLoading(false);
        return;
      }

      const { data: userData, error } = await supabase
        .from("profiles")
        .select(SAFE_PROFILE_COLUMNS)
        .eq("username", savedSession)
        .maybeSingle();

      if (!error && userData) {
        setCurrentUser(userData.username);
        setCurrentUserId(userData.id || userData.username);
        applyProfileToState(userData);
        await fetchClassmates();
        setShowScheduleView(true);
        setView("profile");
      } else {
        localStorage.removeItem("currentUser");
      }
      setLoading(false);
    };

    restoreSession();
  }, []);

  const handleRegister = async (e) => {
    e.preventDefault();
    const cleanUsername = username.trim().toLowerCase();
    if (!cleanUsername || !password.trim()) return;

    if (inviteCode.trim() !== process.env.NEXT_PUBLIC_PORTAL_CODE) {
      alert("Invalid Student Access Code. Please ask your instructor for the code.");
      return;
    }

    const nameFormat = /^[a-z]{2,}\.[a-z]{2,}$/;
    if (!nameFormat.test(cleanUsername)) {
      alert("Username must follow the firstname.lastname format (e.g., juan.delacruz).");
      return;
    }

    if (password.length < 8) {
      alert("Password must be at least 8 characters long.");
      return;
    }

    setSubmitting(true);

    const { data: existingUser } = await supabase
      .from("profiles")
      .select("username")
      .eq("username", cleanUsername)
      .maybeSingle();

    if (existingUser) {
      setSubmitting(false);
      alert("Username already exists! Please choose another.");
      return;
    }

    const pwHash = await hashPassword(password);

    const { data: createdUser, error } = await supabase
      .from("profiles")
      .insert([{ username: cleanUsername, password_hash: pwHash }])
      .select(SAFE_PROFILE_COLUMNS)
      .single();

    setSubmitting(false);

    if (error) {
      alert("Error creating account: " + error.message);
      return;
    }

    localStorage.setItem("currentUser", cleanUsername);
    setCurrentUser(cleanUsername);
    setCurrentUserId(createdUser.id || cleanUsername);
    applyProfileToState(createdUser);
    await fetchClassmates();
    setShowScheduleView(true);
    setIsEditing(false);
    setView("profile");
    setUsername("");
    setPassword("");
    setInviteCode("");
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    const cleanUsername = username.trim().toLowerCase();
    if (!cleanUsername || !password) return;

    setSubmitting(true);
    const pwHash = await hashPassword(password);

    const { data: userData, error } = await supabase
      .from("profiles")
      .select("*")
      .eq("username", cleanUsername)
      .maybeSingle();

    if (error || !userData || userData.password_hash !== pwHash) {
      setSubmitting(false);
      alert("Invalid username or password!");
      return;
    }

    await supabase
      .from("profiles")
      .update({ last_login: new Date().toISOString() })
      .eq("username", cleanUsername);

    setSubmitting(false);
    localStorage.setItem("currentUser", cleanUsername);
    setCurrentUser(cleanUsername);
    setCurrentUserId(userData.id || cleanUsername);
    applyProfileToState(userData);
    await fetchClassmates();
    setShowScheduleView(true);
    setIsEditing(false);
    setView("profile");
    setUsername("");
    setPassword("");
  };

  const handleLogout = () => {
    localStorage.removeItem("currentUser");
    setCurrentUser(null);
    setCurrentUserId(null);
    setViewingUser(null);
    setSearchQuery("");
    setShowScheduleView(true);
    setView("login");
  };

  const handleImageUpload = (e) => {
    if (!isOwnProfile) return;
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onloadend = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        const maxSize = 256;
        let width = img.width;
        let height = img.height;

        if (width > height && width > maxSize) {
          height = Math.round((height * maxSize) / width);
          width = maxSize;
        } else if (height > maxSize) {
          width = Math.round((width * maxSize) / height);
          height = maxSize;
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, width, height);
        setProfilePic(canvas.toDataURL("image/jpeg", 0.8));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    if (!currentUser || !isOwnProfile) return;

    setSubmitting(true);

    const { error } = await supabase
      .from("profiles")
      .update({
        avatar_url: profilePic,
        hobbies: hobby,
        favorite_quote: quote,
        facebook_url: socials.facebook,
        instagram_url: socials.instagram,
        tiktok_url: socials.tiktok,
        github_url: socials.github,
        twitter_url: socials.twitter,
      })
      .eq("username", currentUser);

    setSubmitting(false);

    if (error) {
      alert("Error saving profile: " + error.message);
      return;
    }

    await fetchClassmates();
    setIsEditing(false);
    alert("Profile saved!");
  };

  const formatUrl = (url) => {
    if (!url) return "#";
    return url.startsWith("http://") || url.startsWith("https://")
      ? url
      : `https://${url}`;
  };

  const filteredClassmates = classmates.filter((student) =>
    (student.username || "").toLowerCase().includes(searchQuery.trim().toLowerCase())
  );

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4">
        <p className="text-slate-500 text-sm font-medium">Loading portal...</p>
      </div>
    );
  }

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
                  isLogin ? "Enter your username" : "firstname.lastname"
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
                  isLogin ? "Enter your password" : "Create a password (8+ chars)"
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

            {!isLogin && (
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Student Access Code
                </label>
                <input
                  type="text"
                  required
                  value={inviteCode}
                  onChange={(e) => setInviteCode(e.target.value)}
                  placeholder="Enter class invite code"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-800"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-semibold py-2 px-4 rounded-lg transition duration-200"
            >
              {submitting
                ? isLogin
                  ? "Logging in..."
                  : "Creating account..."
                : isLogin
                ? "Login"
                : "Sign Up"}
            </button>
          </form>

          <p className="text-sm text-center text-slate-600 mt-6">
            {isLogin ? "Don't have an account? " : "Already have an account? "}
            <button
              type="button"
              onClick={() => {
                setView(isLogin ? "register" : "login");
                setUsername("");
                setPassword("");
                setInviteCode("");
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

  return (
    <div className="min-h-screen bg-slate-50 py-10 px-4">
      <div className="max-w-xl mx-auto bg-white rounded-2xl shadow-md border border-slate-100">
        <div className="bg-blue-600 h-28 rounded-t-2xl px-4 pt-3.5 flex items-start justify-between gap-2 relative">
          <div className="relative w-56 sm:w-64 max-w-[60%]">
            <div className="relative flex items-center">
              <svg
                className="w-4 h-4 text-white/80 absolute left-3 pointer-events-none"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M21 21l-4.35-4.35m1.85-5.15a7 7 0 11-14 0 7 7 0 0114 0z"
                />
              </svg>
              <input
                type="text"
                value={searchQuery}
                onFocus={() => setShowDropdown(true)}
                onBlur={() => setTimeout(() => setShowDropdown(false), 180)}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setShowDropdown(true);
                }}
                placeholder="Search classmate..."
                className="w-full pl-9 pr-3 py-1.5 bg-white/20 hover:bg-white/25 focus:bg-white/30 text-white placeholder-white/80 text-xs rounded-lg backdrop-blur-sm focus:outline-none focus:ring-2 focus:ring-white/50 transition"
              />
            </div>

            {showDropdown && (
              <div className="absolute left-0 right-0 mt-1.5 max-h-52 overflow-y-auto rounded-xl border border-slate-200 bg-white divide-y divide-slate-100 shadow-lg z-20">
                {filteredClassmates.length === 0 ? (
                  <p className="p-3 text-xs text-slate-500 text-center">
                    No classmate found.
                  </p>
                ) : (
                  filteredClassmates.map((student) => (
                    <button
                      key={student.username}
                      type="button"
                      onMouseDown={() => handleSelectProfile(student.username)}
                      className={`w-full px-3 py-2 text-left flex items-center justify-between hover:bg-slate-50 transition ${
                        !showScheduleView && student.username === viewingUser
                          ? "bg-blue-50/70"
                          : ""
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <div className="w-6 h-6 rounded-full bg-slate-200 overflow-hidden flex items-center justify-center text-[11px] font-bold text-slate-500 shrink-0">
                          {student.avatar_url ? (
                            <img
                              src={student.avatar_url}
                              alt={student.username}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            student.username?.charAt(0).toUpperCase()
                          )}
                        </div>
                        <span className="text-xs font-medium text-slate-800 truncate">
                          @{student.username}
                          {student.username === currentUser && (
                            <span className="ml-1 text-[11px] text-blue-600">
                              (You)
                            </span>
                          )}
                        </span>
                      </div>
                      <span className="text-[11px] text-slate-400 shrink-0 ml-2">
                        {!showScheduleView && student.username === viewingUser
                          ? "Viewing"
                          : "View"}
                      </span>
                    </button>
                  ))
                )}
              </div>
            )}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={async () => {
                if (showScheduleView) {
                  if (viewingUser !== currentUser && currentUser) {
                    await handleSelectProfile(currentUser);
                  }
                  setShowScheduleView(false);
                } else {
                  setIsEditing(false);
                  setShowScheduleView(true);
                }
              }}
              className="bg-white/20 hover:bg-white/30 text-white text-xs font-medium px-3 py-1.5 rounded-lg backdrop-blur-sm transition"
            >
              {showScheduleView ? "Profile" : "Schedule"}
            </button>

            <button
              onClick={handleLogout}
              className="bg-white/20 hover:bg-white/30 text-white text-xs font-medium px-3 py-1.5 rounded-lg backdrop-blur-sm transition"
            >
              Logout
            </button>
          </div>
        </div>

        {showScheduleView ? (
          <div className="px-4 sm:px-6 pb-8 pt-4">
            <div className="flex items-center justify-between mb-2 px-1">
              <div>
                <h1 className="text-xl font-bold text-slate-800">Student Home</h1>
                <p className="text-xs text-slate-500">
                  Logged in as @{currentUser}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowScheduleView(false)}
                className="bg-blue-50 hover:bg-blue-100 text-blue-600 text-xs font-semibold px-3 py-1.5 rounded-lg transition"
              >
                View Profile →
              </button>
            </div>

            <StudentScheduleSection userId={currentUserId || currentUser} />
          </div>
        ) : (
          <div className="px-8 pb-8">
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
                    {viewingUser?.charAt(0).toUpperCase()}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2">
                {isOwnProfile && !isEditing && (
                  <button
                    onClick={() => setIsEditing(true)}
                    className="bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-medium px-4 py-2 rounded-lg transition"
                  >
                    Edit Profile
                  </button>
                )}

                {!isOwnProfile ? (
                  <button
                    type="button"
                    onClick={() => handleSelectProfile(currentUser)}
                    className="bg-blue-50 hover:bg-blue-100 text-blue-600 text-sm font-medium px-4 py-2 rounded-lg transition"
                  >
                    ← My Profile
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setIsEditing(false);
                      setShowScheduleView(true);
                    }}
                    className="bg-blue-50 hover:bg-blue-100 text-blue-600 text-sm font-medium px-4 py-2 rounded-lg transition"
                  >
                    ← Schedule
                  </button>
                )}
              </div>
            </div>

            <h1 className="text-2xl font-bold text-slate-800">@{viewingUser}</h1>

            {isOwnProfile && isEditing ? (
              <form onSubmit={handleSaveProfile} className="mt-6 space-y-5">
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
                    disabled={submitting}
                    className="flex-1 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-semibold py-2 px-4 rounded-lg transition"
                  >
                    {submitting ? "Saving..." : "Save Profile"}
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
              <div className="mt-6 space-y-6">
                <div className="bg-slate-50 p-4 rounded-xl border border-slate-100">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1">
                    Quote
                  </p>
                  <p className="text-slate-700 italic">
                    {quote ? `"${quote}"` : "No quote added yet."}
                  </p>
                </div>

                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1">
                    Hobby
                  </p>
                  <p className="text-slate-800 font-medium">
                    {hobby || "No hobby added yet."}
                  </p>
                </div>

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
                        {isOwnProfile
                          ? 'No social links added. Click "Edit Profile" to add yours.'
                          : "No social links added yet."}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
