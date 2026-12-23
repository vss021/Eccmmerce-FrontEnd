import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { verifyUserOTP, clearOtpVerifyErrors } from '../store/features/otp/otpVerify';
import { toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

const OtpVerifyPage = () => {
  const { email } = useParams();
  const [userOtp, setUserOtp] = useState('');
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const { loading, error, message } = useSelector((state) => state.otpVerify);

  const handleOtpSubmit = (e) => {
    e.preventDefault();
    if (userOtp.length !== 6) {
      toast.warn("Please enter a valid 6-digit OTP.");
      return;
    }

    dispatch(verifyUserOTP({ email, userOtp }));
  };

  useEffect(() => {
    if (error) {
      toast.error(error);
      dispatch(clearOtpVerifyErrors());
    }

    if (message) {
      toast.success(message);
      navigate('/sign-in');
    }
  }, [error, message, dispatch, navigate]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
      <div className="max-w-md w-full bg-white shadow-lg rounded-xl p-8 space-y-6">
        <h2 className="text-2xl font-bold text-center text-gray-800">OTP Verification</h2>
        <p className="text-center text-sm text-gray-600">
          Enter the 6-digit OTP sent to <span className="font-medium">{decodeURIComponent(email)}</span>
        </p>

        <form onSubmit={handleOtpSubmit} className="space-y-4">
          <input
            type="text"
            maxLength="6"
            placeholder="Enter OTP"
            className="w-full text-center tracking-widest text-xl px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
            value={userOtp}
            onChange={(e) => setUserOtp(e.target.value)}
          />

          <button
            type="submit"
            className="w-full bg-green-600 text-white py-2 rounded-lg hover:bg-green-700 transition"
            disabled={loading}
          >
            {loading ? 'Verifying...' : 'Verify OTP'}
          </button>
        </form>

        <p className="text-center text-sm text-gray-600">
          Didn’t receive the code?{' '}
          <span className="text-green-600 font-medium cursor-pointer hover:underline">Resend</span>
        </p>
      </div>
    </div>
  );
};

export default OtpVerifyPage;
