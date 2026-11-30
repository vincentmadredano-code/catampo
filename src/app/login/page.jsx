"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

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

function isPasswordValid(pw) {
  const checks = getPasswordChecks(pw);
  return (
    checks.minLength &&
    checks.hasUpper &&
    checks.hasLower &&
    checks.hasSpecial
  );
}

export default function AuthPage() {
  const [mode, setMode] = useState("login"); // "login" | "register"
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const router = useRouter();

  const passwordChecks = getPasswordChecks(password);

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setErrorMsg("");
    setPassword("");
    setConfirmPassword("");
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setErrorMsg("");

    const usernameError = getUsernameError(username);
    if (usernameError) {
      setErrorMsg(
        mode === "login" ? "Invalid username or password!" : usernameError
      );
      return;
    }

    const users = JSON.parse(localStorage.getItem("users") || "{}");

    if (mode === "login") {
      if (users[username] && users[username].password === password) {
        localStorage.setItem("currentUser", username);
        router.push("/profile");
      } else {
        setErrorMsg("Invalid username or password!");
      }
      return;
    }

    if (!isPasswordValid(password)) {
      setErrorMsg("Please meet all password requirements below.");
      return;
    }

    if (password !== confirmPassword) {
      setErrorMsg("Passwords do not match.");
      return;
    }

    if (users[username]) {
      setErrorMsg("That username is already taken.");
      return;
    }

    users[username] = { password };
    localStorage.setItem("users", JSON.stringify(users));
    localStorage.setItem("currentUser", username);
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
            ? "Please enter your account details."
            : "Create your account on this page."}
        </p>

        {errorMsg && (
          <div className="mb-4 rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-sm text-red-700">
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
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Enter your username"
              className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-slate-800"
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
                mode === "login" ? "Enter your password" : "Create a strong password"
              }
              className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-slate-800"
            />

            {mode === "register" && (
              <ul className="mt-2.5 space-y-1 text-xs">
                <li
                  className={
                    passwordChecks.minLength
                      ? "text-emerald-600 font-semibold"
                      : "text-slate-500"
                  }
                >
                  {passwordChecks.minLength ? "✓" : "•"} At least 8 characters
                </li>
                <li
                  className={
                    passwordChecks.hasUpper
                      ? "text-emerald-600 font-semibold"
                      : "text-slate-500"
                  }
                >
                  {passwordChecks.hasUpper ? "✓" : "•"} At least 1 capital letter (A–Z)
                </li>
                <li
                  className={
                    passwordChecks.hasLower
                      ? "text-emerald-600 font-semibold"
                      : "text-slate-500"
                  }
                >
                  {passwordChecks.hasLower ? "✓" : "•"} At least 1 small letter (a–z)
                </li>
                <li
                  className={
                    passwordChecks.hasSpecial
                      ? "text-emerald-600 font-semibold"
                      : "text-slate-500"
                  }
                >
                  {passwordChecks.hasSpecial ? "✓" : "•"} At least 1 symbol (like . ! @ #)
                </li>
              </ul>
            )}
          </div>

          {mode === "register" && (
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Confirm Password
              </label>
              <input
                type={showPassword ? "text" : "password"}
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter your password"
                className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-slate-800"
              />
            </div>
          )}

          <div className="flex items-center">
            <input
              id="show-pass"
              type="checkbox"
              checked={showPassword}
              onChange={() => setShowPassword(!showPassword)}
              className="mr-2 rounded text-blue-600"
            />
            <label htmlFor="show-pass" className="text-sm text-slate-600">
              Show Password
            </label>
          </div>

          <button
            type="submit"
            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2.5 rounded-lg transition duration-200"
          >
            {mode === "login" ? "Login" : "Create Account"}
          </button>
        </form>

        <p className="text-center text-sm text-slate-600 mt-6">
          {mode === "login" ? (
            <>
              Don&apos;t have an account?{" "}
              <button
                type="button"
                onClick={() => switchMode("register")}
                className="text-blue-600 font-semibold hover:underline"
              >
                Create an account
              </button>
            </>
          ) : (
            <>
              Already have an account?{" "}
              <button
                type="button"
                onClick={() => switchMode("login")}
                className="text-blue-600 font-semibold hover:underline"
              >
                Login
              </button>
            </>
          )}
        </p>
      </div>
    </div>
  );
}