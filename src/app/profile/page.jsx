"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import StudentScheduleSection from "@/components/StudentScheduleSection";

export default function ProfilePage() {
  const router = useRouter();
  const [userId, setUserId] = useState("");
  const [username, setUsername] = useState("");
  const [bio, setBio] = useState("");
  const [hobbies, setHobbies] = useState("");
  const [facebook, setFacebook] = useState("");
  const [instagram, setInstagram] = useState("");
  const [github, setGithub] = useState("");
  const [showProfileView, setShowProfileView] = useState(false); // false = Home Dashboard, true = Full Profile
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const loadProfile = async () => {
      const currentUser = localStorage.getItem("currentUser");
      if (!currentUser) {
        router.push("/login");
        return;
      }

      const { data: userData, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("username", currentUser)
        .maybeSingle();

      if (error || !userData) {
        localStorage.removeItem("currentUser");
        router.push("/login");
        return;
      }

      setUserId(userData.id);
      setUsername(userData.username);
      setBio(userData.bio || "");
      setHobbies(userData.hobbies || "");
      setFacebook(userData.facebook_url || "");
      setInstagram(userData.instagram_url || "");
      setGithub(userData.github_url || "");
      setLoading(false);
    };

    loadProfile();
  }, [router]);

  const handleSave = async () => {
    setSaving(true);
    const { error } = await supabase
      .from("profiles")
      .update({
        bio,
        hobbies,
        facebook_url: facebook,
        instagram_url: instagram,
        github_url: github,
      })
      .eq("username", username);

    setSaving(false);

    if (error) {
      alert("Error saving profile: " + error.message);
      return;
    }

    setIsEditing(false);
    alert("Profile saved!");
  };

  const handleLogout = () => {
    localStorage.removeItem("currentUser");
    router.push("/login");
  };

  const formatUrl = (url) => {
    if (!url) return "#";
    return url.startsWith("http://") || url.startsWith("https://") ? url : `https://${url}`;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F4F6F9] p-6 flex items-center justify-center">
        <p className="text-slate-700 text-base font-semibold">Loading student portal...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F4F6F9] pb-10">
      {/* Royal Blue Top Header Bar */}
      <header className="bg-[#165DFC] text-white px-4 py-3.5 shadow-md sticky top-0 z-20">
        <div className="max-w-xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            {/* Clickable Top-Left Circular Avatar */}
            <button
              type="button"
              onClick={() => {
                setShowProfileView(!showProfileView);
                setIsEditing(false);
              }}
              title={showProfileView ? "Back to Home" : "View Profile"}
              className="w-10 h-10 rounded-full bg-white text-[#165DFC] font-bold text-base flex items-center justify-center border-2 border-white/80 shadow-sm hover:scale-105 transition uppercase"
            >
              {username ? username.charAt(0) : "S"}
            </button>

            <div>
              <h1 className="text-base font-bold leading-tight">
                {showProfileView ? `@${username}` : "Student Home"}
              </h1>
              <p className="text-xs text-blue-100">
                {showProfileView ? "Tap avatar to return to schedule" : `Welcome, @${username}`}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {showProfileView && (
              <button
                type="button"
                onClick={() => {
                  setShowProfileView(false);
                  setIsEditing(false);
                }}
                className="text-xs bg-white/15 hover:bg-white/25 text-white px-3 py-1.5 rounded-lg font-semibold transition"
              >
                ← Home
              </button>
            )}
            <button
              onClick={handleLogout}
              className="text-xs bg-white text-[#165DFC] hover:bg-blue-50 px-3 py-1.5 rounded-lg font-semibold transition"
            >
              Log Out
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="max-w-xl mx-auto mt-2">
        {!showProfileView ? (
          /* DEFAULT HOME SCREEN: Academic Info + Daily Class Schedule */
          <StudentScheduleSection userId={userId} />
        ) : (
          /* EXISTING PROFILE & SOCIAL HUB VIEW (Preserved 100%) */
          <div className="p-4">
            <div className="bg-white rounded-2xl shadow-sm w-full p-6 border border-gray-200">
              <div className="flex justify-between items-center border-b border-slate-200 pb-4 mb-6">
                <div>
                  <h2 className="text-xl font-bold text-slate-800">@{username}</h2>
                  <p className="text-xs text-slate-500">Personal Profile & Social Hub</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setShowProfileView(false);
                    setIsEditing(false);
                  }}
                  className="text-xs font-semibold text-[#165DFC] bg-[#EFF6FF] hover:bg-blue-100 px-3 py-1.5 rounded-lg transition"
                >
                  Back to Schedule
                </button>
              </div>

              {isEditing ? (
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Bio</label>
                    <input
                      type="text"
                      value={bio}
                      onChange={(e) => setBio(e.target.value)}
                      placeholder="Tell people about yourself..."
                      className="w-full px-4 py-2 border border-slate-300 rounded-lg text-slate-800"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Hobbies</label>
                    <input
                      type="text"
                      value={hobbies}
                      onChange={(e) => setHobbies(e.target.value)}
                      placeholder="e.g., Coding, Gaming, Photography"
                      className="w-full px-4 py-2 border border-slate-300 rounded-lg text-slate-800"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Facebook Link</label>
                    <input
                      type="text"
                      value={facebook}
                      onChange={(e) => setFacebook(e.target.value)}
                      placeholder="https://facebook.com/yourprofile"
                      className="w-full px-4 py-2 border border-slate-300 rounded-lg text-slate-800"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Instagram Link</label>
                    <input
                      type="text"
                      value={instagram}
                      onChange={(e) => setInstagram(e.target.value)}
                      placeholder="https://instagram.com/yourprofile"
                      className="w-full px-4 py-2 border border-slate-300 rounded-lg text-slate-800"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">GitHub Link</label>
                    <input
                      type="text"
                      value={github}
                      onChange={(e) => setGithub(e.target.value)}
                      placeholder="https://github.com/yourprofile"
                      className="w-full px-4 py-2 border border-slate-300 rounded-lg text-slate-800"
                    />
                  </div>

                  <div className="flex gap-3 pt-2">
                    <button
                      onClick={handleSave}
                      disabled={saving}
                      className="flex-1 bg-[#165DFC] hover:bg-blue-700 disabled:opacity-50 text-white font-semibold py-2.5 rounded-lg transition"
                    >
                      {saving ? "Saving..." : "Save Changes"}
                    </button>
                    <button
                      onClick={() => setIsEditing(false)}
                      className="px-4 py-2.5 border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-6">
                  <div>
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">About Me</h3>
                    <p className="text-slate-700 mt-1">{bio || "No bio added yet."}</p>
                  </div>

                  <div>
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">Hobbies</h3>
                    <p className="text-slate-700 mt-1">{hobbies || "No hobbies listed yet."}</p>
                  </div>

                  <div>
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-3">
                      Social Media Links
                    </h3>
                    <div className="flex flex-wrap gap-3">
                      {facebook && (
                        <a
                          href={formatUrl(facebook)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition"
                        >
                          Facebook ↗
                        </a>
                      )}
                      {instagram && (
                        <a
                          href={formatUrl(instagram)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="bg-pink-600 hover:bg-pink-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition"
                        >
                          Instagram ↗
                        </a>
                      )}
                      {github && (
                        <a
                          href={formatUrl(github)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="bg-slate-800 hover:bg-slate-900 text-white px-4 py-2 rounded-lg text-sm font-medium transition"
                        >
                          GitHub ↗
                        </a>
                      )}
                      {!facebook && !instagram && !github && (
                        <p className="text-sm text-slate-500">No social links added yet.</p>
                      )}
                    </div>
                  </div>

                  <button
                    onClick={() => setIsEditing(true)}
                    className="w-full bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold py-2.5 rounded-lg transition mt-4"
                  >
                    Edit Profile & Social Links
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}