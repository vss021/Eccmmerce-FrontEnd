import React, { useState, useEffect } from "react";
import { MdOutlineQrCode, MdHeadphones, MdClose } from "react-icons/md";
import { FaAngleDown } from "react-icons/fa";
import DropDown from "./sub-components/DropDown";
import { Link } from "react-router-dom";
import { useSelector, useDispatch } from "react-redux";
import { closeMobileMenu } from "../store/features/mobile/mobileMenuSlice";

const menuItems = [
  {
    name: "Fashion",
    items: ["Men", "Women", "Kids"],
  },
  {
    name: "Electronics",
    items: ["Mobiles", "Laptops", "Cameras", "Accessories"],
  },
  {
    name: "Bags",
    items: ["Handbags", "Backpacks", "Laptop Bags", "Tote Bags"],
  },
  {
    name: "Footwear",
    items: ["Casual Shoes", "Formal Shoes", "Sports Shoes", "Sandals & Slippers"],
  },
  {
    name: "Groceries",
    items: ["Vegetables", "Fruits", "Dairy Products", "Snacks", "Beverages"],
  },
  {
    name: "Beauty",
    items: ["Makeup", "Skincare", "Haircare", "Fragrance"],
  },
  {
    name: "Shop",
    items: [],
  },
];

const NavBar = () => {
  const [activeDropdown, setActiveDropdown] = useState(null);
  const [fixedNavInTop, setFixedNavInTop] = useState(false);
  const [allCategoriesShow, setAllCategoriesShow] = useState(false);
  const dispatch = useDispatch();
  const { isMobileMenuOpen } = useSelector((state) => state.mobileMenu || {});

  useEffect(() => {
    const handleScroll = () => {
      setFixedNavInTop(window.scrollY > 50);
    };

    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Close mobile menu when screen size changes
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth >= 768) {
        dispatch(closeMobileMenu());
      }
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [dispatch]);

  return (
    <nav
      className={`${
        fixedNavInTop
          ? "fixed top-0 left-0 w-full bg-gray-100 shadow-sm z-40"
          : "bg-gray-100 shadow-sm sticky mt-1 z-40 w-full"
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-14">


          {/* Categories Button */}
          <div
            className="hidden md:flex items-center gap-2 bg-green-400 hover:bg-green-500 transition-colors rounded-md p-2 cursor-pointer"
            onClick={() => setAllCategoriesShow(!allCategoriesShow)}
          >
            <MdOutlineQrCode size={18} />
            <span className="text-sm font-medium">Browse All Categories</span>
            <FaAngleDown size={18} />
            {allCategoriesShow && (
              <div className="absolute top-14 left-0 w-64 z-50">
                <DropDown />
              </div>
            )}
          </div>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center space-x-4 flex-1 justify-center">
            <Link to="/" className="nav-link hover:text-green-600">
              Home
            </Link>
            {menuItems.map((item) => (
              <div
                key={item.name}
                className="relative group"
                onMouseEnter={() => setActiveDropdown(item.name)}
                onMouseLeave={() => setActiveDropdown(null)}
              >
                <div className="nav-link flex items-center gap-2 hover:text-green-600">
                  <span>{item.name}</span>
                  {item.items.length > 0 && <FaAngleDown size={16} />}
                </div>

                {activeDropdown === item.name && item.items.length > 0 && (
                  <div className="absolute top-full left-0 mt-1 w-48 bg-white border border-gray-200 rounded-md shadow-lg z-50">
                    <ul className="py-1">
                      {item.items.map((subItem) => (
                        <li
                          key={subItem}
                          className="px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 hover:text-green-600 cursor-pointer"
                        >
                          {subItem}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Support Center */}
          <div className="hidden md:flex items-center gap-2">
            <MdHeadphones size={24} className="text-green-600" />
            <div className="text-sm">
              <div className="font-medium">1900 - 8888-956</div>
              <span className="text-gray-600">24/7 Support</span>
            </div>
          </div>
        </div>

        {/* Mobile Navigation Drawer */}
        <div
          className={`${
            isMobileMenuOpen ? 'block' : 'hidden'
          } md:hidden fixed inset-0 z-50`}
        >
          <div className="fixed inset-0 bg-black bg-opacity-50" onClick={() => dispatch(closeMobileMenu())}></div>
          <div className={`fixed inset-y-0 left-0 w-64 bg-white shadow-xl transform transition-transform duration-300 ease-in-out ${
            isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
          }`}>
            <div className="h-full overflow-y-auto">
              <div className="px-4 py-6 border-b">
                <Link to="/" className="text-xl font-semibold text-green-600" onClick={() => dispatch(closeMobileMenu())}>
                  Home
                </Link>
              </div>
              
              <div className="px-2 py-3">
                {menuItems.map((item) => (
                  <div key={item.name} className="mb-1">
                    <button
                      className="w-full text-left px-3 py-2 rounded-md text-gray-700 hover:bg-gray-100 hover:text-green-600 focus:outline-none"
                      onClick={() => setActiveDropdown(activeDropdown === item.name ? null : item.name)}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium">{item.name}</span>
                        {item.items.length > 0 && <FaAngleDown size={16} />}
                      </div>
                    </button>
                    {activeDropdown === item.name && item.items.length > 0 && (
                      <div className="ml-4 mt-1">
                        {item.items.map((subItem) => (
                          <div
                            key={subItem}
                            className="px-3 py-2 text-sm text-gray-600 hover:bg-gray-50 hover:text-green-600 rounded-md cursor-pointer"
                            onClick={() => dispatch(closeMobileMenu())}
                          >
                            {subItem}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>

              {/* Mobile Support Center */}
              <div className="px-4 py-4 border-t mt-auto">
                <div className="flex items-center gap-2">
                  <MdHeadphones size={20} className="text-green-600" />
                  <div className="text-sm">
                    <div className="font-medium">1900 - 8888-956</div>
                    <span className="text-gray-600">24/7 Support</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </nav>
  );
};

export default NavBar;
