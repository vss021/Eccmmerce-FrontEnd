import React from 'react';
import hero from '../../assets/hero.png';
import { IoMdSend } from "react-icons/io";

const ProductHero = () => {
  return (
    <div className="mt-10 flex flex-col md:flex-row gap-6 bg-[#d9ffed] items-center justify-between p-6 md:p-10  md:h-64 rounded-2xl shadow-lg">
      
      {/* Left Content */}
      <div className="flex-1 space-y-4">
        <h3 className="text-2xl md:text-3xl font-bold text-gray-800">
          Stay home & get your daily needs from our shop
        </h3>

        <h4 className="text-lg text-gray-600">
          Start your daily shopping with <span className="font-semibold text-green-600">Nest Mart</span>
        </h4>

        {/* Subscription Form */}
        <div className="flex items-center bg-white rounded-full px-4 py-2 shadow-md w-full md:w-3/4">
          <IoMdSend className="text-gray-500 text-xl mr-2" />
          <input
            type="email"
            placeholder="Enter your email"
            className="flex-1 outline-none text-sm"
          />
          <button className="bg-green-500 hover:bg-green-600 text-white px-4 py-1.5 rounded-full text-sm font-semibold transition">
            Subscribe
          </button>
        </div>
      </div>

      {/* Hero Image */}
      <div className="flex-1 flex justify-center">
        <img src={hero} alt="hero" className="h-64 md:h-60 w-auto" />
      </div>
    </div>
  );
};

export default ProductHero;
