import React, { useState } from "react";
import logo from "../assets/logo.jpg";
import { GoSearch } from "react-icons/go";
import { MdOutlineAddLocationAlt, MdOutlineAddShoppingCart, MdMenu } from "react-icons/md";
import { IoMdHeartEmpty } from "react-icons/io";
import { FaAngleDown } from "react-icons/fa";
import Country from "./sub-components/Country.jsx";
import { Link } from "react-router-dom";
import { useSelector, useDispatch } from "react-redux";
import { toggleMobileMenu } from "../store/features/mobile/mobileMenuSlice";

const Header = () => {
  const [showCountryName, setShowCountryName] = useState(false);
  const [selectedCountry, setSelectedCountry] = useState("All");
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.user);
  

  return (
    <header className="bg-white shadow-sm sticky top-0 z-50 w-full">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <div className="flex-shrink-0">
            <Link to="/">
              <img src={logo} alt="logo" className="h-8 w-auto sm:h-10" />
            </Link>
          </div>

          {/* Search Bar - Hide on mobile */}
          <div className="flex-1 max-w-xl mx-4 hidden sm:flex">
            <div className="flex items-center border border-gray-400 rounded-lg overflow-hidden bg-white">
              <input
                type="text"
                placeholder="Search products..."
                className="w-full px-4 py-2 text-sm outline-none"
              />
              <button className="px-4 text-gray-600 hover:text-gray-800 transition-colors">
                <GoSearch size={20} />
              </button>
            </div>
          </div>

          {/* Right Section */}
          <div className="flex items-center space-x-4">
            {/* Location Selector */}
            <div className="relative hidden sm:block">
              <div
                onClick={() => setShowCountryName((prev) => !prev)}
                className="flex items-center space-x-2 px-3 py-2 border border-gray-200 rounded-lg cursor-pointer hover:border-gray-300"
              >
                <MdOutlineAddLocationAlt size={20} className="text-gray-600" />
                <span className="text-sm text-gray-700 hidden sm:inline">{selectedCountry}</span>
                <FaAngleDown size={16} className="text-gray-500" />
              </div>
              {showCountryName && (
                <div className="absolute top-full right-0 mt-1 w-48 bg-white border border-gray-200 rounded-lg shadow-lg">
                  <Country
                    onSelect={(country) => {
                      setSelectedCountry(country);
                      setShowCountryName(false);
                    }}
                  />
                </div>
              )}
            </div>

            {/* Wishlist Icon */}
            <Link to="/wishlist" className="relative p-2 hover:bg-gray-100 rounded-full">
              <IoMdHeartEmpty size={22} />
              {user?.likeCount > 0 && (
                <span className="absolute -top-1 -right-1 bg-green-500 text-white text-xs w-5 h-5 flex items-center justify-center rounded-full">
                  {user.likeCount}
                </span>
              )}
            </Link>

            {/* Cart Icon */}
            <Link to="/cart" className="relative p-2 hover:bg-gray-100 rounded-full">
              <MdOutlineAddShoppingCart size={22} />
              {user?.cartInfo?.cartItemCount > 0 && (
                <span className="absolute -top-1 -right-1 bg-green-500 text-white text-xs w-5 h-5 flex items-center justify-center rounded-full">
                  {user.cartInfo.cartItemCount}
                </span>
              )}
            </Link>

            {/* Menu Icon - Show only on mobile */}
            <button
              className="md:hidden p-2 hover:bg-gray-100 rounded-full"
              onClick={() => dispatch(toggleMobileMenu())}
              aria-label="Toggle menu"
            >
              <MdMenu size={24} className="text-gray-600" />
            </button>

            {/* User Profile/Sign In */}
            {user && user?.avater?.url ? (
              <Link to="/profile" className="p-1 hover:bg-gray-100 rounded-full">
                <img
                  src={user.avater.url}
                  alt="User Avatar"
                  className="w-8 h-8 rounded-full object-cover"
                />
              </Link>
            ) : (
              <Link
                to="/sign-in"
                className="hidden sm:block bg-green-500 hover:bg-green-600 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors"
              >
                Sign In
              </Link>
            )}
          </div>
        </div>

        {/* Mobile Search - Show only on mobile */}
        <div className="sm:hidden pb-2">
          <div className="flex items-center border border-gray-400 rounded-lg overflow-hidden bg-white">
            <input
              type="text"
              placeholder="Search products..."
              className="w-full px-4 py-2 text-sm outline-none"
            />
            <button className="px-4 text-gray-600 hover:text-gray-800 transition-colors">
              <GoSearch size={20} />
            </button>
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;
