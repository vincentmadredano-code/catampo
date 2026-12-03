"use client";

import React, { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../lib/supabase";

const THEME_STYLES = {
  blue: {
    ring: "ring-blue-500",
    badge: "bg-blue-50 text-blue-700 border-blue-200",
    button: "bg-blue-600 hover:bg-blue-700",
    accent: "text-blue-600",
    gradient: "from-blue-600 to-indigo-600",
  },
  emerald: {
    ring: "ring-emerald-500",
    badge: "bg-emerald-50 text-emerald-700 border-emerald-200",
    button: "bg-emerald-600 hover:bg-emerald-700",
    accent: "text-emerald-600",
    gradient: "from-emerald-600 to-teal-600",
  },
  purple: {
    ring: "ring-purple-500",
    badge: "bg-purple-50 text-purple-700 border-purple-200",
    button: "bg-purple-600 hover:bg-purple-700",
    accent: "text-purple-600",
    gradient: "from-purple-600 to-fuchsia-600",
  },
  rose: {
    ring: "ring-rose-500",
    badge: "bg-rose-50 text-rose-700 border-rose-200",
    button: "bg-rose-600 hover:bg-rose-700",
    accent: "text-rose-600",
    gradient: "from-rose-600 to-pink-600",
  },
  amber: {
    ring: "ring-amber-500",
    badge: "bg-amber-50 text-amber-700 border-amber-200",
    button: "bg-amber-600 hover:bg-amber-700",
    accent: "text-amber-600",
    gradient: "from-amber-500 to-orange-600",
  },
};

const SAFE_PROFILE_COLUMNS =
  "id, username, full_name, status_mood, theme_color, hobbies, favorite_quote, avatar_url, facebook_url, instagram_url, tiktok_url, github_url, twitter_url, last_login";

export default function StudentPortalApp() {
  const router = useRouter();
  const fileInputRef = useRef(null);

  const [currentUser, setCurrentUser] = useState(null);
  const [viewingUsername, setViewingUsername] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  // Edit mode state (only available when viewingUsername === currentUser)
  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [statusMessage, setStatusMessage] = useState({ type: "", text: "" });
  const [formData, setFormData] = useState({
    full_name: "",
    status_mood: "",
    theme_color: "blue",
    hobbies: "",
    favorite_quote: "",
    avatar_url: "",
    facebook_url: "",
    instagram_url: "",
    tiktok_url: "",
    github_url: "",
    twitter_url: "",
  });

  // Classmate directory & search state
  const [classmates, setClassmates] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [showDropdown, setShowDropdown] = useState(false);

  const isOwnProfile = Boolean(currentUser && viewingUsername === currentUser);

  // 1. Check session on mount
  useEffect(() => {
    const savedUser = localStorage.getItem("currentUser");
    if (!savedUser) {
      router.push("/login");
      return;
    }
    setCurrentUser(savedUser);
    setViewingUsername(savedUser);
    fetchAllClassmates();
  }, [router]);

  // 2. Fetch whichever profile is currently selected
  useEffect(() => {
    if (!viewingUsername) return;
    fetchProfile(viewingUsername);
  }, [viewingUsername]);

  async function fetchAllClassmates() {
    const { data, error } = await supabase
      .from("profiles")
      .select("username, full_name, avatar_url, status_mood")
      .order("username", { ascending: true });

    if (!error && data) {
      setClassmates(data);
    }
  }

  async function fetchProfile(targetUsername) {
    setLoading(true);
    setIsEditing(false);
    setStatusMessage({ type: "", text: "" });

    const { data, error } = await supabase
      .from("profiles")
      .select(SAFE_PROFILE_COLUMNS)
      .eq("username", targetUsername)
      .single();

    if (error || !data) {
      // If own profile is missing, clear session and redirect to login
      if (targetUsername === localStorage.getItem("currentUser")) {
        localStorage.removeItem("currentUser");
        router.push("/login");
        return;
      }
      setStatusMessage({ type: "error", text: "Student profile not found." });
      setLoading(false);
      return;
    }

    setProfile(data);
    setFormData({
      full_name: data.full_name || "",
      status_mood: data.status_mood || "",
      theme_color: data.theme_color || "blue",
      hobbies: data.hobbies || "",
      favorite_quote: data.favorite_quote || "",
      avatar_url: data.avatar_url || "",
      facebook_url: data.facebook_url || "",
      instagram_url: data.instagram_url || "",
      tiktok_url: data.tiktok_url || "",
      github_url: data.github_url || "",
      twitter_url: data.twitter_url || "",
    });
    setLoading(false);
  }

  function handleSelectStudent(username) {
    setViewingUsername(username);
    setSearchQuery("");
    setShowDropdown(false);
  }

  function handleLogout() {
    localStorage.removeItem("currentUser");
    router.push("/login");
  }

  function formatUrl(url) {
    if (!url) return "";
    const trimmed = url.trim();
    if (/^https?:\/\//i.test(trimmed)) return trimmed;
    return `https://${trimmed}`;
  }

  // Compress uploaded image to 256x256 JPEG data URL
  function handleImageUpload(e) {
    if (!isOwnProfile) return;
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        const size = 256;
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d");

        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;

        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        const compressedDataUrl = canvas.toDataURL("image/jpeg", 0.8);
        setFormData((prev) => ({ ...prev, avatar_url: compressedDataUrl }));
      };
      img.src = event.target.result;
    };
    reader.readAsDataURL(file);
  }

  async function handleSaveProfile(e) {
    e.preventDefault();
    if (!isOwnProfile) return;

    setSaving(true);
    setStatusMessage({ type: "", text: "" });

    const updates = {
      full_name: formData.full_name.trim() || null,
      status_mood: formData.status_mood.trim() || null,
      theme_color: formData.theme_color || "blue",
      hobbies: formData.hobbies.trim() || null,
      favorite_quote: formData.favorite_quote.trim() || null,
      avatar_url: formData.avatar_url || null,
      facebook_url: formData.facebook_url.trim() || null,
      instagram_url: formData.instagram_url.trim() || null,
      tiktok_url: formData.tiktok_url.trim() || null,
      github_url: formData.github_url.trim() || null,
      twitter_url: formData.twitter_url.trim() || null,
    };

    const { data, error } = await supabase
      .from("profiles")
      .update(updates)
      .eq("username", currentUser)
      .select(SAFE_PROFILE_COLUMNS)
      .single();

    setSaving(false);

    if (error) {
      setStatusMessage({
        type: "error",
        text: "Failed to save profile. Please try again.",
      });
      return;
    }

    setProfile(data);
    setIsEditing(false);
    setStatusMessage({ type: "success", text: "Profile updated!" });
    fetchAllClassmates();
  }

  const filteredClassmates = classmates.filter((student) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    const uname = (student.username || "").toLowerCase();
    const fname = (student.full_name || "").toLowerCase();
    return uname.includes(q) || fname.includes(q);
  });

  const theme =
    THEME_STYLES[
      isEditing ? formData.theme_color : profile?.theme_color || "blue"
    ] || THEME_STYLES.blue;

  const socials = {
    Facebook: profile?.facebook_url,
    Instagram: profile?.instagram_url,
    TikTok: profile?.tiktok_url,
    GitHub: profile?.github_url,
    "X / Twitter": profile?.twitter_url,
  };

  const hasSocials = Object.values(socials).some((link) => link && link.trim());

  if (loading && !profile) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <p className="text-slate-500 font-medium animate-pulse">
          Loading student portal...
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100 py-6 px-4">
      <div className="max-w-xl mx-auto space-y-4">
        {/* Top Bar: Logged-in status + Logout */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 px-4 py-3 flex items-center justify-between gap-3">
          <div className="text-sm text-slate-600 truncate">
            Signed in as{" "}
            <span className="font-semibold text-slate-900">@{currentUser}</span>
          </div>
          <button
            onClick={handleLogout}
            className="text-xs font-semibold text-rose-600 hover:text-rose-700 bg-rose-50 hover:bg-rose-100 px-3 py-1.5 rounded-lg transition cursor-pointer shrink-0"
          >
            Logout
          </button>
        </div>

        {/* Classmate Search Bar */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-4 relative">
          <div className="flex items-center justify-between mb-2">
            <label
              htmlFor="classmate-search"
              className="text-xs font-semibold uppercase tracking-wider text-slate-500"
            >
              Find a Classmate ({classmates.length} students)
            </label>
            {!isOwnProfile && (
              <button
                onClick={() => handleSelectStudent(currentUser)}
                className={`text-xs font-semibold ${theme.accent} hover:underline cursor-pointer`}
              >
                ← Back to My Profile
              </button>
            )}
          </div>

          <div className="relative">
            <input
              id="classmate-search"
              type="text"
              value={searchQuery}
              onFocus={() => setShowDropdown(true)}
              onBlur={() => setTimeout(() => setShowDropdown(false), 180)}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setShowDropdown(true);
              }}
              placeholder="Search by username or full name (e.g. vincent.catampo)..."
              className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:bg-white focus:border-blue-500 focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                Clear
              </button>
            )}
          </div>

          {/* Search Results Dropdown */}
          {showDropdown && (
            <div className="mt-2 max-h-60 overflow-y-auto rounded-xl border border-slate-200 bg-white divide-y divide-slate-100 shadow-lg">
              {filteredClassmates.length === 0 ? (
                <p className="p-3 text-sm text-slate-500 text-center">
                  No matching classmates found.
                </p>
              ) : (
                filteredClassmates.map((student) => {
                  const isSelected = student.username === viewingUsername;
                  const isMe = student.username === currentUser;
                  return (
                    <button
                      key={student.username}
                      type="button"
                      onMouseDown={() => handleSelectStudent(student.username)}
                      className={`w-full px-3.5 py-2.5 text-left flex items-center justify-between gap-3 hover:bg-slate-50 transition cursor-pointer ${
                        isSelected ? "bg-blue-50/60" : ""
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        {student.avatar_url ? (
                          <img
                            src={student.avatar_url}
                            alt={student.username}
                            className="w-8 h-8 rounded-full object-cover border border-slate-200 shrink-0"
                          />
                        ) : (
                          <div className="w-8 h-8 rounded-full bg-slate-200 text-slate-600 flex items-center justify-center text-xs font-bold uppercase shrink-0">
                            {student.username?.[0] || "?"}
                          </div>
                        )}
                        <div className="truncate">
                          <p className="text-sm font-semibold text-slate-900 truncate">
                            {student.full_name || `@${student.username}`}
                            {isMe && (
                              <span className="ml-1.5 text-[11px] font-medium text-blue-600">
                                (You)
                              </span>
                            )}
                          </p>
                          <p className="text-xs text-slate-500 truncate">
                            @{student.username}
                            {student.status_mood
                              ? ` • ${student.status_mood}`
                              : ""}
                          </p>
                        </div>
                      </div>
                      <span className="text-xs font-medium text-slate-400 shrink-0">
                        {isSelected ? "Viewing" : "View →"}
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          )}
        </div>

        {/* Read-Only Banner when viewing a classmate */}
        {!isOwnProfile && profile && (
          <div className="bg-amber-50 border border-amber-200 text-amber-800 rounded-xl px-4 py-2.5 text-xs flex items-center justify-between gap-2">
            <span>
              Viewing <strong>@{profile.username}</strong>&apos;s profile in
              read-only mode.
            </span>
            <button
              onClick={() => handleSelectStudent(currentUser)}
              className="font-semibold underline hover:text-amber-950 shrink-0 cursor-pointer"
            >
              My Profile
            </button>
          </div>
        )}

        {/* Status Toast */}
        {statusMessage.text && (
          <div
            className={`rounded-xl px-4 py-3 text-sm font-medium ${
              statusMessage.type === "error"
                ? "bg-rose-50 text-rose-700 border border-rose-200"
                : "bg-emerald-50 text-emerald-700 border border-emerald-200"
            }`}
          >
            {statusMessage.text}
          </div>
        )}

        {/* Main Profile Card */}
        {profile && (
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
            {/* Banner */}
            <div className={`h-24 bg-gradient-to-r ${theme.gradient}`} />

            <div className="px-6 pb-6">
              {/* Avatar + Action Button */}
              <div className="flex items-end justify-between -mt-12 mb-4 gap-3">
                <div className="relative">
                  {(
                    isEditing ? formData.avatar_url : profile.avatar_url
                  ) ? (
                    <img
                      src={
                        isEditing ? formData.avatar_url : profile.avatar_url
                      }
                      alt={profile.username}
                      className={`w-24 h-24 rounded-full object-cover border-4 border-white shadow-md ring-2 ${theme.ring}`}
                    />
                  ) : (
                    <div
                      className={`w-24 h-24 rounded-full bg-slate-800 text-white flex items-center justify-center text-3xl font-bold uppercase border-4 border-white shadow-md ring-2 ${theme.ring}`}
                    >
                      {profile.username?.[0] || "S"}
                    </div>
                  )}
                </div>

                {/* Only show Edit controls on the logged-in user's own profile */}
                {isOwnProfile && !isEditing && (
                  <button
                    onClick={() => setIsEditing(true)}
                    className={`${theme.button} text-white text-sm font-semibold px-4 py-2 rounded-xl shadow-sm transition cursor-pointer`}
                  >
                    Edit Profile
                  </button>
                )}
              </div>

              {/* VIEW MODE */}
              {!isEditing ? (
                <div className="space-y-5">
                  <div>
                    <h1 className="text-2xl font-bold text-slate-900">
                      {profile.full_name || `@${profile.username}`}
                    </h1>
                    <p className="text-sm text-slate-500">
                      @{profile.username}
                    </p>
                    {profile.status_mood && (
                      <span
                        className={`inline-block mt-2 text-xs font-medium px-3 py-1 rounded-full border ${theme.badge}`}
                      >
                        {profile.status_mood}
                      </span>
                    )}
                  </div>

                  {profile.favorite_quote && (
                    <div className="bg-slate-50 border-l-4 border-slate-300 rounded-r-xl p-3.5">
                      <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1">
                        Favorite Quote
                      </p>
                      <p className="text-sm italic text-slate-700">
                        &ldquo;{profile.favorite_quote}&rdquo;
                      </p>
                    </div>
                  )}

                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1">
                      Hobbies & Interests
                    </p>
                    <p className="text-sm text-slate-700">
                      {profile.hobbies || "No hobbies added yet."}
                    </p>
                  </div>

                  {hasSocials && (
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
                        Social Media Links
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {Object.entries(socials).map(([platform, link]) => {
                          if (!link || !link.trim()) return null;
                          return (
                            <a
                              key={platform}
                              href={formatUrl(link)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className={`text-xs font-semibold px-3 py-1.5 rounded-lg border transition hover:opacity-80 ${theme.badge}`}
                            >
                              {platform} ↗
                            </a>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                /* EDIT MODE (Own Profile Only) */
                <form onSubmit={handleSaveProfile} className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                      Profile Picture
                    </label>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleImageUpload}
                      className="hidden"
                    />
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 px-3 py-2 rounded-lg transition cursor-pointer"
                      >
                        Upload Photo
                      </button>
                      {formData.avatar_url && (
                        <button
                          type="button"
                          onClick={() =>
                            setFormData((prev) => ({ ...prev, avatar_url: "" }))
                          }
                          className="text-xs font-semibold text-rose-600 hover:underline cursor-pointer"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">
                        Full Name
                      </label>
                      <input
                        type="text"
                        value={formData.full_name}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            full_name: e.target.value,
                          })
                        }
                        placeholder="e.g. Vincent Catampo"
                        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">
                        Status / Mood
                      </label>
                      <input
                        type="text"
                        value={formData.status_mood}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            status_mood: e.target.value,
                          })
                        }
                        placeholder="e.g. Ready to code!"
                        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Card Theme Color
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {Object.keys(THEME_STYLES).map((colorKey) => (
                        <button
                          key={colorKey}
                          type="button"
                          onClick={() =>
                            setFormData({ ...formData, theme_color: colorKey })
                          }
                          className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize border cursor-pointer ${
                            formData.theme_color === colorKey
                              ? "border-slate-900 bg-slate-900 text-white"
                              : "border-slate-200 bg-slate-50 text-slate-700"
                          }`}
                        >
                          {colorKey}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Hobbies & Interests
                    </label>
                    <input
                      type="text"
                      value={formData.hobbies}
                      onChange={(e) =>
                        setFormData({ ...formData, hobbies: e.target.value })
                      }
                      placeholder="e.g. Coding, Gaming, Hiking"
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Favorite Quote
                    </label>
                    <textarea
                      rows={2}
                      value={formData.favorite_quote}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          favorite_quote: e.target.value,
                        })
                      }
                      placeholder="Share a favorite quote..."
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
                    />
                  </div>

                  <div className="space-y-2.5 pt-1">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Social Media Links (Optional)
                    </p>
                    {[
                      { key: "facebook_url", label: "Facebook URL" },
                      { key: "instagram_url", label: "Instagram URL" },
                      { key: "tiktok_url", label: "TikTok URL" },
                      { key: "github_url", label: "GitHub URL" },
                      { key: "twitter_url", label: "X / Twitter URL" },
                    ].map(({ key, label }) => (
                      <input
                        key={key}
                        type="text"
                        value={formData[key]}
                        onChange={(e) =>
                          setFormData({ ...formData, [key]: e.target.value })
                        }
                        placeholder={label}
                        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
                      />
                    ))}
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        setIsEditing(false);
                        fetchProfile(currentUser);
                      }}
                      className="px-4 py-2 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={saving}
                      className={`${theme.button} text-white px-5 py-2 rounded-xl text-sm font-semibold shadow-sm transition disabled:opacity-50 cursor-pointer`}
                    >
                      {saving ? "Saving..." : "Save Changes"}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}