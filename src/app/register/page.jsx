"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

function validateUsername(input) {
  const value = input.trim();

  // 1. Must be at least 4 characters
  if (value.length < 4) {
    return "Username must be at least 4 characters long.";
  }

  // 2. Reject repeated characters like "aaaa"
  if (/^(.)\1+$/.test(value)) {
    return "Invalid username. Do not use repeated characters.";
  }

  // 3. Block keyboard mash / gibberish lists
  const gibberishList = [
    "asdf", "asdfgh", "qwerty", "zxcv", "zxcvbn",
    "test", "admin", "user", "abcd", "1234", "12345",
    "gfgffgfgf", "gfgf"
  ];
  if (gibberishList.includes(value.toLowerCase())) {
    return "Invalid username. Please enter a proper name.";
  }

  // 4. Require realistic structure: either Full Name (Words with spaces) 
  // OR a proper alphanumeric username containing at least one vowel
  const isFullName = /^[A-Za-z]{2,}(?:\s+[A-Za-z]{2,})+$/.test(value);
  const isProperUsername =
    /^(?=.*[A-Za-z])[A-Za-z0-9._-]{4,20}$/.test(value) && /[aeiouAEIOU]/.test(value);

  if (!isFullName && !isProperUsername) {
    return "Invalid username. Enter your real First & Last Name or a valid username.";
  }

  return "";
}

export default function RegisterPage() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const router = useRouter();

  const handleRegister = (e) => {
    e.preventDefault();
    const cleanUsername = username.trim();

    const validationError = validateUsername(cleanUsername);
    if (validationError) {
      setError(validationError);
      return;
    }

    if (password.length < 4) {
      setError("Password must be at least 4 characters long.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    const users = JSON.parse(localStorage.getItem("users") || "{}");

    if (users[cleanUsername]) {
      setError("This username is already taken. Please choose another.");
      return;
    }

    users[cleanUsername] = { password };
    localStorage.setItem("users", JSON.stringify(users));

    setError("");
    alert("Account created successfully!");
    router.push("/login");
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-4">
      <div className="bg-white/95 backdrop-blur-md p-8 rounded-2xl shadow-2xl w-full max-w-md border border-slate-200">
        <h1 className="text-2xl font-bold text-slate-800 text-center mb-2">
          Create an Account
        </h1>
        <p className="text-sm text-slate-500 text-center mb-6">
          Enter a valid username or real name to register.
        </p>

        {error && (
          <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-red-600 text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleRegister} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Username
            </label>
            <input
              type="text"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="e.g., Vincent Catampo"
              className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-slate-800"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Password
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Create a password"
              className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-slate-800"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Confirm Password
            </label>
            <input
              type="password"
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter your password"
              className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-slate-800"
            />
          </div>

          <button
            type="submit"
            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2.5 rounded-lg transition"
          >
            Create Account
          </button>
        </form>

        <p className="text-center text-sm text-slate-600 mt-6">
          Already have an account?{" "}
          <Link href="/login" className="text-blue-600 font-semibold hover:underline">
            Login
          </Link>
        </p>
      </div>
    </div>
  );
}