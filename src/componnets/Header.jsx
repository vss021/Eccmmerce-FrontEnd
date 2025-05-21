import React from "react";
import { useState } from "react";

import logo from "../assets/logo.jpg";
import { GoSearch } from "react-icons/go";
import { MdOutlineAddLocationAlt } from "react-icons/md";
import { IoMdHeartEmpty } from "react-icons/io";
import { MdOutlineAddShoppingCart } from "react-icons/md";
import { FaAngleDown } from "react-icons/fa";

import Country from "./sub-components/Country.jsx";
import { Link } from "react-router-dom";

const Header = () => {
  const [showCountryName, setShowCountryName] = useState(false);
  const [selectedCountry, setSelectedCountry] = useState("All");

  return (
    <div className="flex items-center justify-between px-10 py-4 bg-white shadow-sm sticky top-0 z-50 w-full">
      {/* Logo */}
      <div className="flex items-center gap-4">
        <img src={logo} alt="logo" className="h-10 w-auto" />
      </div>

      {/* Search Bar */}
      <div className="flex w-[28rem] items-center border border-gray-400 rounded-sm overflow-hidden bg-white">
        <input
          type="text"
          placeholder="Search..."
          className="w-full px-4 py-2 text-sm  outline-none"
        />
        <button className="px-4 text-gray-600 hover:text-gray-800 transition-colors">
          <GoSearch size={20} />
        </button>
      </div>

      {/* Action Section */}
      <div className="flex items-center gap-8">


        {/* Location Selector */}
        <div className="relative">
          {/* Selector Button */}
          <div
            onClick={() => setShowCountryName((prev) => !prev)}
            className="flex items-center justify-between w-48 px-3 py-2 border border-blue-200 rounded-sm cursor-pointer bg-white"
          >
            <div className="flex items-center">
              <MdOutlineAddLocationAlt size={20} className="text-gray-600" />
              <span className="ml-2 text-sm text-gray-700">
                {selectedCountry}
              </span>
            </div>
            <FaAngleDown size={16} className="text-gray-500" />
          </div>

          {/* Dropdown Content */}
          {showCountryName && (
            <div className="absolute top-full mt-1  bg-white border border-blue-200 rounded-sm shadow-md z-10">
              <Country
                onSelect={(country) => {
                  setSelectedCountry(country);
                  setShowCountryName(false);
                }}
              />
            </div>
          )}
        </div>

        {/* Wishlist */}
        <div className="flex items-center gap-3">
          <div className="relative">
            <IoMdHeartEmpty size={22} className="text-gray-700" />
            <span className="absolute -top-3 -right-2 text-xs font-semibold bg-green-500 text-white px-1.5 py-0.5 rounded-full">
              {0}
            </span>
          </div>
          <span className="text-sm text-gray-800">Wishlist</span>
        </div>

        {/* Cart */}
        <div className="flex items-center gap-3">
          <div className="relative">
            <MdOutlineAddShoppingCart size={22} className="text-gray-700" />
            <span className="absolute -top-3 -right-2 text-xs font-semibold bg-green-500 text-white px-1.5 py-0.5 rounded-full">
              {0}
            </span>
          </div>
          <span className="text-sm text-gray-800">Cart</span>
        </div>

        {/* Sign In Button */}
        <Link to={'/sign-in'} className="bg-green-500 hover:bg-green-600 transition-colors text-white text-sm font-medium px-5 py-2 rounded-lg shadow-sm">
          Sign In
        </Link>
      </div>
    </div>
  );
};

export default Header;
