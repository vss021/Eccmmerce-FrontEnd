import React,{useState} from 'react';
import { toast } from 'react-toastify';
import {useDispatch, useSelector} from 'react-redux';
import { submitUserresetPass, clearAllresetPassErrors} from "../store/features/auth/resetPassSlice.js";

const ForgotPass = () => {
  const [email, setEmail] = useState("");
  const {loading, error, message} = useSelector((state) => state.resetPass);
  const dispatch = useDispatch();

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!email) {
      toast.error("Please enter your email address");
      return;
    }
    dispatch(submitUserresetPass(email));
    
  };

  if(error){
    toast.error(error);
    dispatch(clearAllresetPassErrors());
  }
  
  if(message){
    toast.success(message);
  }



  return (
    <div className=" h-screen flex items-center justify-center bg-gray-100 px-4">
      <div className="w-full max-w-md bg-white p-8 rounded-2xl shadow-xl">
        <h2 className="text-2xl font-bold text-gray-800 mb-6 text-center">Forgot Password?</h2>
        
        <p className="text-sm text-gray-600 mb-6 text-center">
          Enter your email and we’ll send you a link to reset your password.
        </p>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <input
            type="email"
            placeholder="Enter your email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full p-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
          />

          <button
            type="submit"
            className="w-full bg-blue-600 text-white py-3 rounded-xl hover:bg-blue-700 transition"
          >
            {loading ? "Sending Mail" : "Send Reset Link"}
          </button>
        </form>

        <div className="mt-4 text-center text-sm text-gray-600">
          Remembered your password?{" "}
          <a href="/sign-in" className="text-blue-600 hover:underline">
            Sign In
          </a>
        </div>
      </div>
    </div>
  );
}

export default ForgotPass;
