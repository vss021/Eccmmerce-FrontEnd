import React, { useState } from "react";
import { FcGoogle } from "react-icons/fc";
import { BiShow, BiHide } from "react-icons/bi";
import { Link } from "react-router-dom";

const SignUpPage = () => {
  const [showPass, setShowPass] = useState(false);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
      <div className="max-w-md w-full bg-white shadow-lg rounded-xl p-8 space-y-6">
        <h2 className="text-2xl font-bold text-center text-gray-800">
          Create Your Account
        </h2>

        <form className="space-y-4">
          <div>
            <input
              type="name"
              placeholder="Full Name"
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-1 outline-none"
              required
              aria-label="Full Name"
            />
          </div>
          <div>
            <input
              type="email"
              placeholder="Email"
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-1 outline-none"
              required
              aria-label="Email Address"
            />
          </div>

          <div>
            <input
              type="number"
              placeholder="Phone No."
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-1 outline-none"
              aria-label="Phone Number"
              minLength={10}
              required
            />
          </div>

          <div className="relative">
            <input
              type={showPass ? "text" : "password"}
              placeholder="Password"
              className="w-full px-4 py-2 pr-12 border border-gray-300 rounded-lg focus:outline-none focus:ring-1 outline-none"
              required
              aria-label="Password"
            />

            <button
              type="button"
              onClick={() => setShowPass(!showPass)}
              className="absolute inset-y-0 right-3 flex items-center text-gray-600"
              aria-label={showPass ? "Hide Password" : "Show Password"}
            >
              {showPass ? <BiHide size={22} /> : <BiShow size={22} />}
            </button>
          </div>

          <div className="flex justify-end text-sm">
            <Link
              to="/forgot-password"
              className="text-green-600 hover:underline"
            >
              Forgot Password?
            </Link>
          </div>

          <button
            type="submit"
            className="w-full bg-green-600 text-white py-2 rounded-lg hover:bg-green-700 transition"
          >
            Sign Up
          </button>
        </form>

        <div className="flex items-center justify-center">
          <span className="text-gray-400 text-sm">OR</span>
        </div>

        <button
          type="button"
          className="w-full flex items-center justify-center border border-gray-300 py-2 rounded-lg hover:bg-gray-100 transition"
        >
          <FcGoogle className="text-xl mr-2" />
          Sign In with Google
        </button>

        <p className="text-center text-sm text-gray-600">
          Already have an account?{" "}
          <Link
            to="/sign-In"
            className="text-green-600 font-semibold hover:underline"
          >
            Sign In
          </Link>
        </p>
      </div>
    </div>
  );
};

export default SignUpPage;
