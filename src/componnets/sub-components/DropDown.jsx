import React from "react";
import { CategoriesData } from "../../data/CategoriesData.js";
import { FaAngleDown } from "react-icons/fa";

const DropDown = () => {
  return (
    <div className="absolute top-full mt-2 w-40 bg-white border border-gray-200 rounded-md shadow-md z-10">
      <ul className="flex flex-col text-sm">
        {CategoriesData.map((category, index) => (
          <li key={index} className="hover:bg-gray-100 px-4 py-2 cursor-pointer flex items-center justify-between">
            <div className="flex items-center gap-2">
              <img src={category.link} alt={category.name} className="w-5 h-5" />
              <span>{category.name}</span>
            </div>
            <FaAngleDown/>
          </li>
        ))}
      </ul>
    </div>
  );
};

export default DropDown;
