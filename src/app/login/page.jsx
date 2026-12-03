"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

const BLOCKED_WORDS = [
  "asdf", "asdfg", "qwerty", "zxcv", "zxcvb",
  "test", "admin", "user", "root", "1234", "12345"
];

function getUsernameError(input) {
  const trimmed = (input || "").trim();
  if (trimmed.length < 3) {
    return "Username must be at least 3 characters.";
  }
  if (/(.)\1{2,}/.test(trimmed)) {
    return "Avoid 3 or more repeated characters in a row.";
  }
  if (BLOCKED_WORDS.includes(trimmed.toLowerCase())) {
    return "Please enter a different username.";
  }
  return null;
}

function getPasswordChecks(pw) {
  const value = pw || "";
  return {
    minLength: value.length >= 8,
    hasUpper: /[A-Z]/.test(value),
    hasLower: /[a-z]/.test(value),
    hasSpecial: /[^A-Za-z0-9]/.test(value),
  };
}

async function hashPassword(password) {
  const encoder = new TextEncoder();
  const data = encoder.encode(password);
  const hashBuffer = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export default function AuthPage({ initialMode = "login" }) {
  const router = useRouter();
  const [mode, setMode] = useState(initialMode);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [loading, setLoading] = useState(false);

  const passwordChecks = getPasswordChecks(password);
  const allPasswordValid =
    passwordChecks.minLength &&
    passwordChecks.hasUpper &&
    passwordChecks.hasLower &&
    passwordChecks.hasSpecial;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg("");

    const cleanUsername = username.trim();

    if (mode === "login") {
      if (!cleanUsername || !password) {
        setErrorMsg("Please enter both username and password.");
        return;
      }

      setLoading(true);
      const pwHash = await hashPassword(password);

      const { data: user, error } = await supabase
        .from("profiles")
        .select("username, password_hash")
        .eq("username", cleanUsername)
        .maybeSingle();

      if (error) {
        setLoading(false);
        setErrorMsg("Database error: " + error.message);
        return;
      }

      if (!user || user.password_hash !== pwHash) {
        setLoading(false);
        setErrorMsg("Invalid username or password!");
        return;
      }

      await supabase
        .from("profiles")
        .update({ last_login: new Date().toISOString() })
        .eq("username", cleanUsername);

      localStorage.setItem("currentUser", cleanUsername);
      router.push("/profile");
      return;
    }

    // Register validation
    const usernameError = getUsernameError(cleanUsername);
    if (usernameError) {
      setErrorMsg(usernameError);
      return;
    }

    if (!allPasswordValid) {
      setErrorMsg("Password must meet all requirements below.");
      return;
    }

    if (password !== confirmPassword) {
      setErrorMsg("Passwords do not match.");
      return;
    }

    setLoading(true);

    const { data: existingUser } = await supabase
      .from("profiles")
      .select("username")
      .eq("username", cleanUsername)
      .maybeSingle();

    if (existingUser) {
      setLoading(false);
      setErrorMsg("That username is already taken.");
      return;
    }

    const pwHash = await hashPassword(password);

    const { error: insertError } = await supabase.from("profiles").insert([
      {
        username: cleanUsername,
        password_hash: pwHash,
      },
    ]);

    if (insertError) {
      setLoading(false);
      setErrorMsg("Registration failed: " + insertError.message);
      return;
    }

    localStorage.setItem("currentUser", cleanUsername);
    router.push("/profile");
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-4">
      <div className="bg-white/95 backdrop-blur-md p-8 rounded-2xl shadow-2xl w-full max-w-md border border-slate-200">
        <h1 className="text-2xl font-bold text-slate-800 text-center mb-2">
          {mode === "login" ? "Welcome Back" : "Create an Account"}
        </h1>
        <p className="text-sm text-slate-500 text-center mb-6">
          {mode === "login"
            ? "Sign in with your registered account"
            : "Register a new student portal account"}
        </p>

        {errorMsg && (
          <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-red-600 text-sm font-medium">
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Username
            </label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Enter username"
              className="w-full px-4 py-2.5 rounded-lg border border-slate-300 text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Password
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
              className="w-full px-4 py-2.5 rounded-lg border border-slate-300 text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {mode === "register" && (
            <>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Confirm Password
                </label>
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Confirm password"
                  className="w-full px-4 py-2.5 rounded-lg border border-slate-300 text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <ul className="text-xs space-y-1 bg-slate-50 p-3 rounded-lg border border-slate-200">
                <li className={passwordChecks.minLength ? "text-emerald-600 font-semibold" : "text-slate-500"}>
                  {passwordChecks.minLength ? "✓" : "•"} At least 8 characters
                </li>
                <li className={passwordChecks.hasUpper ? "text-emerald-600 font-semibold" : "text-slate-500"}>
                  {passwordChecks.hasUpper ? "✓" : "•"} At least 1 uppercase letter
                </li>
                <li className={passwordChecks.hasLower ? "text-emerald-600 font-semibold" : "text-slate-500"}>
                  {passwordChecks.hasLower ? "✓" : "•"} At least 1 lowercase letter
                </li>
                <li className={passwordChecks.hasSpecial ? "text-emerald-600 font-semibold" : "text-slate-500"}>
                  {passwordChecks.hasSpecial ? "✓" : "•"} At least 1 special character
                </li>
              </ul>
            </>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 px-4 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-semibold rounded-lg transition cursor-pointer"
          >
            {loading
              ? mode === "login"
                ? "Signing in..."
                : "Creating account..."
              : mode === "login"
              ? "Login"
              : "Register"}
          </button>
        </form>

        <div className="mt-6 text-center text-sm text-slate-600">
          {mode === "login" ? (
            <>
              Don&apos;t have an account?{" "}
              <button
                type="button"
                onClick={() => {
                  setMode("register");
                  setErrorMsg("");
                }}
                className="text-blue-600 font-semibold hover:underline cursor-pointer"
              >
                Register
              </button>
            </>
          ) : (
            <>
              Already have an account?{" "}
              <button
                type="button"
                onClick={() => {
                  setMode("login");
                  setErrorMsg("");
                }}
                className="text-blue-600 font-semibold hover:underline cursor-pointer"
              >
                Login
              </button>
            </>
          )}
        </div>

        <div className="mt-4 text-center">
          <Link href="/" className="text-xs text-slate-400 hover:text-slate-600">
            ← Back to Home
          </Link>
        </div>
      </div>
    </div>
  );
}