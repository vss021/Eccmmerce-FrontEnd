import React, { useState, useEffect } from "react";
import { MdOutlineQrCode } from "react-icons/md";
import { FaAngleDown } from "react-icons/fa";
import { MdHeadphones } from "react-icons/md";
import DropDown from "./sub-components/DropDown";
import { Link } from "react-router-dom";



const NavBar = () => {
  const [fashionShow, setFashionShow] = useState(false);
  const [electronicShow, setElectronics] = useState(false);
  const [bagsShow, setBagesShow] = useState(false);
  const [footwearShow, setFootwearShow] = useState(false);
  const [groceriesShow, setGroceriesShow] = useState(false);
  const [beautyShow, setBeautyShow] = useState(false);
  const [fixedNavInTop, setFixedNavInTop] = useState(false);
  const [allCategoriesShow, setAllCategoriesShow] = useState(false);


  useEffect(
    () => {
      const handleScroll = () => {
        if(window.window.scrollY > 50){
          setFixedNavInTop(true);
        }else{
          setFixedNavInTop(false);
        }
      };


      // Event Listener 
      window.addEventListener("scroll", handleScroll);

      // clean-up
      return () => window.removeEventListener("scroll", handleScroll);
    }, []);
  





  return (
    <nav className= {`${fixedNavInTop === true ? "fixed top-0 left-0 flex items-center justify-between px-10 bg-gray-100 shadow-sm  z-50 w-full" : "flex items-center justify-between px-10 bg-gray-100 shadow-sm sticky mt-1  z-50 w-full"  }`} >


      <div className=" flex items-center gap-2  bg-green-400 rounded-md p-2 cursor-pointer"
        onClick={() => setAllCategoriesShow(!allCategoriesShow)}
      >
        <MdOutlineQrCode size={18} />
        <span className=" text-sm font-extralight">Browse All Categories</span>
        <FaAngleDown size={18} />

        {/* DropMenu */}
        {
          allCategoriesShow && (
              <DropDown/>
          )
        }
      </div>

      <div className="flex items-center font-mono text-sm gap-2 cursor-pointer">
        <Link to="/" className="font-mono text-sm py-5 px-3 hover:bg-white cursor-pointer ">
          Home
        </Link>

        <div
          className="flex items-center gap-2 font-mono text-sm py-5 px-3 hover:bg-white cursor-pointer "
          onMouseEnter={() => setFashionShow(true)}
          onMouseLeave={() => setFashionShow(false)}
        >
          <span>Fashion</span>
          <FaAngleDown size={18} />

          {/* Dropdown Menu */}
          {fashionShow && (
            <div className="absolute top-full  mt-2 w-40 bg-white border border-gray-200 rounded-md shadow-md z-10">
              <ul className="flex flex-col text-sm">
                <li className="hover:bg-gray-100 px-4 py-2 cursor-pointer">
                  Men
                </li>
                <li className="hover:bg-gray-100 px-4 py-2 cursor-pointer">
                  Women
                </li>
                <li className="hover:bg-gray-100 px-4 py-2 cursor-pointer">
                  Kids
                </li>
              </ul>
            </div>
          )}
        </div>

        <div
          className="flex items-center gap-2 font-mono text-sm py-5 px-3 hover:bg-white cursor-pointer "
          onMouseEnter={() => setElectronics(true)}
          onMouseLeave={() => setElectronics(false)}
        >
          <span>Electronics</span>
          <FaAngleDown size={18} />

          {/* Dropdown */}
          {electronicShow && (
            <div className="absolute top-full  mt-2 w-40 bg-white border border-gray-200 rounded-md shadow-md z-10">
              <ul className="flex flex-col text-sm">
                <li className="hover:bg-gray-100 px-4 py-2 cursor-pointer">
                  Mobiles
                </li>
                <li className="hover:bg-gray-100 px-4 py-2 cursor-pointer">
                  Laptops
                </li>
                <li className="hover:bg-gray-100 px-4 py-2 cursor-pointer">
                  Cameras
                </li>
                <li className="hover:bg-gray-100 px-4 py-2 cursor-pointer">
                  Accessories
                </li>
              </ul>
            </div>
          )}
        </div>

        <div
          className="flex items-center gap-2 font-mono text-sm py-5 px-3 hover:bg-white cursor-pointer "
          onMouseEnter={() => setBagesShow(true)}
          onMouseLeave={() => setBagesShow(false)}
        >
          <span>Bags</span>
          <FaAngleDown size={18} />
          {/* bages dropmenu */}

          {/* Dropdown Menu */}
          {bagsShow && (
            <div className="absolute top-full  mt-2 w-40 bg-white border border-gray-200 rounded-md shadow-md z-10">
              <ul className="flex flex-col text-sm">
                <li className="px-4 py-2 hover:bg-gray-100 cursor-pointer">
                  Handbags
                </li>
                <li className="px-4 py-2 hover:bg-gray-100 cursor-pointer">
                  Backpacks
                </li>
                <li className="px-4 py-2 hover:bg-gray-100 cursor-pointer">
                  Laptop Bags
                </li>
                <li className="px-4 py-2 hover:bg-gray-100 cursor-pointer">
                  Tote Bags
                </li>
              </ul>
            </div>
          )}
        </div>

        <div
          className="flex items-center gap-2 font-mono text-sm py-5 px-3 hover:bg-white cursor-pointer "
          onMouseEnter={() => setFootwearShow(true)}
          onMouseLeave={() => setFootwearShow(false)}
        >
          <span>Footwear</span>
          <FaAngleDown size={18} />
          {/* Dropdown */}
          {footwearShow && (
            <div className="absolute top-full  mt-2 w-40 bg-white border border-gray-200 rounded-md shadow-md z-10">
              <ul className="flex flex-col text-sm text-gray-800">
                <li className="px-4 py-2 hover:bg-gray-100 cursor-pointer">
                  Casual Shoes
                </li>
                <li className="px-4 py-2 hover:bg-gray-100 cursor-pointer">
                  Formal Shoes
                </li>
                <li className="px-4 py-2 hover:bg-gray-100 cursor-pointer">
                  Sports Shoes
                </li>
                <li className="px-4 py-2 hover:bg-gray-100 cursor-pointer">
                  Sandals & Slippers
                </li>
              </ul>
            </div>
          )}
        </div>

        <div
          className="flex items-center gap-2 font-mono text-sm py-5 px-3 hover:bg-white cursor-pointer "
          onMouseEnter={() => setGroceriesShow(true)}
          onMouseLeave={() => setGroceriesShow(false)}
        >
          <span>Groceries</span>
          <FaAngleDown size={18} />

          {/* Dropdown Content */}
          {groceriesShow && (
            <div className="absolute top-full  mt-2 w-40 bg-white border border-gray-200 rounded-md shadow-md z-10">
              <ul className="flex flex-col text-sm text-gray-800">
                <li className="px-4 py-2 hover:bg-gray-100 cursor-pointer">
                  Vegetables
                </li>
                <li className="px-4 py-2 hover:bg-gray-100 cursor-pointer">
                  Fruits
                </li>
                <li className="px-4 py-2 hover:bg-gray-100 cursor-pointer">
                  Dairy Products
                </li>
                <li className="px-4 py-2 hover:bg-gray-100 cursor-pointer">
                  Snacks
                </li>
                <li className="px-4 py-2 hover:bg-gray-100 cursor-pointer">
                  Beverages
                </li>
              </ul>
            </div>
          )}
        </div>

        <div
          className="flex items-center gap-2 font-mono text-sm py-5 px-3 hover:bg-white cursor-pointer "
          onMouseEnter={() => setBeautyShow(true)}
          onMouseLeave={() => setBeautyShow(false)}
        >
          <span>Beauty</span>
          <FaAngleDown size={18} />

          {beautyShow && (
            <div className="absolute top-full  mt-2 w-40 bg-white border border-gray-200 rounded-md shadow-md z-10">
              <ul className="flex flex-col text-sm text-gray-800">
                <li className="px-4 py-2 hover:bg-gray-100 cursor-pointer">
                  Makeup
                </li>
                <li className="px-4 py-2 hover:bg-gray-100 cursor-pointer">
                  Skincare
                </li>
                <li className="px-4 py-2 hover:bg-gray-100 cursor-pointer">
                  Haircare
                </li>
                <li className="px-4 py-2 hover:bg-gray-100 cursor-pointer">
                  Fragrance
                </li>
              </ul>
            </div>
          )}
        </div>

        <div className="flex items-center gap-2 font-mono text-sm py-5 px-3 hover:bg-white cursor-pointer ">
          <span>Shop</span>
          <FaAngleDown size={18} />
        </div>
      </div>

      <div className="flex gap-2 items-center">
        <MdHeadphones size={28} />
        <div className=" font-extralight text-sm">
          <div>1900 - 8888-956</div>
          <span>24/7 Support Center</span>
        </div>
      </div>
    </nav>
  );
};

export default NavBar;
