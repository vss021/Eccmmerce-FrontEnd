import React, { useEffect, useState } from 'react';
import { FcGoogle } from 'react-icons/fc';
import { BiShow, BiHide } from 'react-icons/bi';
import { Link, useNavigate } from 'react-router-dom';
import {useDispatch, useSelector} from "react-redux"
import { toast } from "react-toastify";
import { submitUserSignIn, clearAllSignInErrors, generateOTP} from '../store/features/auth/signinSlice.js';
import { getUserData } from "../store/features/user/userSlice.js";

const SignInPage = () => {

  const dispatch = useDispatch();
  const navigateTo = useNavigate();

  const [showPass, setShowPass] = useState(false);

  const [user, setUser] = useState({
    email : "",
    password : ""
  });

  const {loading, error, message} = useSelector((state) => state.signin);


  const handleChange = (e) => {
    setUser({
      ...user,
      [e.target.name] : e.target.value
    }
    )
  };


  const handleSubmit = (e) => {
    e.preventDefault();
    dispatch(submitUserSignIn(user));
  }


useEffect(() => {
  if (error) {
    toast.error(error);
    dispatch(clearAllSignInErrors());
  } else if (message) {
    if (message === "otp verify") {
      toast.success("OTP verification required");
      dispatch(generateOTP(user.email));
      const encodedEmail = encodeURIComponent(user.email);
      navigateTo(`/otp-verify/${encodedEmail}`);
    } else {
      toast.success(message);
      dispatch(getUserData());
      navigateTo("/");
    }
    dispatch(clearAllSignInErrors()); // ✅ Add ()
  }
}, [error, dispatch, message, navigateTo, user.email]);





  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
      <div className="max-w-md w-full bg-white shadow-lg rounded-xl p-8 space-y-6">
        <h2 className="text-2xl font-bold text-center text-gray-800">Sign In to Your Account</h2>

        <form className="space-y-4">
          <div>
            <input
              type="email"
              placeholder="Email"
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-1 outline-none"
              required
              aria-label="Email Address"
              name='email'
              onChange={(e) => handleChange(e)}
            />
          </div>

          <div className="relative">
            
            <input
              type={showPass ? "text" : "password"}
              placeholder="Password"
              className="w-full px-4 py-2 pr-12 border border-gray-300 rounded-lg focus:outline-none focus:ring-1 outline-none"
              required
              aria-label="Password"
              name='password'
              onChange={(e) => handleChange(e)}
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
            <Link to="/forgot-password" className="text-green-600 hover:underline">
              Forgot Password?
            </Link>
          </div>

          <button
            type="submit"
            onClick={(e) => handleSubmit(e)}
            className="w-full bg-green-600 text-white py-2 rounded-lg hover:bg-green-700 transition"
          >
            {loading ? "Sign-In..." : "Sign-In"}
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
          Don’t have an account?{' '}
          <Link to="/sign-up" className="text-green-600 font-semibold hover:underline">
            Sign Up
          </Link>
        </p>
      </div>
    </div>
  );
};

export default SignInPage;
