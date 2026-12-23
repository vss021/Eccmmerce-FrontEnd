import  React, { useEffect, useState } from "react";

import { useSelector, useDispatch } from "react-redux";

import { submitUserSignUp, clearAllSignUpErrors } from "../store/features/auth/signupSlice.js";
import { toast } from "react-toastify";
import { FcGoogle } from "react-icons/fc";
import { BiShow, BiHide } from "react-icons/bi";
import { Link, useNavigate } from "react-router-dom";

const SignUpPage = () => {
  const dispatch = useDispatch();
  const navigateTo = useNavigate();
  const [showPass, setShowPass] = useState(false);

  const [user, setUser] = useState({
    fullName : "",
    phoneNumber: 0,
    email : "",
    password : "",
  });

  const handleUserData = (e) => {
    setUser({
      ...user,
      [e.target.name] : e.target.value
    })
  }

  const submitData = (e) => {
  e.preventDefault();

  if (!user.fullName || !user.email || !user.password) {
    toast.error("Please fill all required fields");
    return;
  }

  dispatch(submitUserSignUp(user));
};



  const {loading, error, message} = useSelector((state)=> state.signup);
  
  useEffect(() => {
    if(error){
      toast.error(error);
      dispatch(clearAllSignUpErrors());
    }
    else if(message){
      toast.success(message);
      navigateTo("/sign-in")
    }
  },[error, message, dispatch, navigateTo]);
  // console.log(user);

  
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
              name = "fullName"
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-1 outline-none"
              required
              onChange={e => handleUserData(e)}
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
              name="email"
              onChange={e => handleUserData(e)}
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
              name="phoneNumber"
              onChange={e => handleUserData(e)}
            />
          </div>

          <div className="relative">
            <input
              type={showPass ? "text" : "password"}
              placeholder="Password"
              className="w-full px-4 py-2 pr-12 border border-gray-300 rounded-lg focus:outline-none focus:ring-1 outline-none"
              required
              aria-label="Password"
              name="password"
              onChange={e => handleUserData(e)}
              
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
            
            onClick={(e) => submitData(e)}
            className="w-full bg-green-600 text-white py-2 rounded-lg hover:bg-green-700 transition"
          >
            {loading ? "Signing up..." : "Sign Up"}
          </button>
        </form>

        <div className="flex items-center justify-center">
          <span className="text-gray-400 text-sm">OR</span>
        </div>

        <button
          type="su"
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
