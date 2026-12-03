"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

export default function ProfilePage() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [bio, setBio] = useState("");
  const [hobbies, setHobbies] = useState("");
  const [facebook, setFacebook] = useState("");
  const [instagram, setInstagram] = useState("");
  const [github, setGithub] = useState("");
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
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-6 flex items-center justify-center">
        <p className="text-white text-lg font-medium">Loading profile...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-6 flex items-center justify-center">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-xl p-8 border border-slate-200">
        <div className="flex justify-between items-center border-b border-slate-200 pb-4 mb-6">
          <div>
            <h1 className="text-2xl font-bold text-slate-800">@{username}</h1>
            <p className="text-sm text-slate-500">Personal Profile & Social Hub</p>
          </div>
          <button
            onClick={handleLogout}
            className="text-sm bg-red-50 text-red-600 hover:bg-red-100 px-4 py-2 rounded-lg font-medium transition"
          >
            Log Out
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
                className="flex-1 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-semibold py-2.5 rounded-lg transition"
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
              <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400">About Me</h2>
              <p className="text-slate-700 mt-1">{bio || "No bio added yet."}</p>
            </div>

            <div>
              <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400">Hobbies</h2>
              <p className="text-slate-700 mt-1">{hobbies || "No hobbies listed yet."}</p>
            </div>

            <div>
              <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-3">
                Social Media Links
              </h2>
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
  );
}