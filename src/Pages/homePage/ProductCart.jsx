import React from 'react';
import { MdOutlineStarPurple500 } from "react-icons/md";

const ProductCart = ({ data }) => {
  return (
    <div className="w-68 bg-white border border-gray-200 rounded-2xl overflow-hidden shadow-md hover:shadow-xl transform hover:-translate-y-1 transition duration-300 ease-in-out">
      
      <img
        src={data.image}
        alt={data.name}
        className="h-48 w-full object-fill"
      />
      
      <div className="p-4">
        <h3 className="text-xl font-semibold text-gray-800 mb-1">{data.name}</h3>
        <p className="text-sm text-gray-500 mb-2">{data.tagline}</p>

        <div className="flex items-center gap-1 text-yellow-500 mb-2">
          <span className="text-md font-medium">{data.rating}</span>
          <MdOutlineStarPurple500 size={18} />
        </div>

        <p className="text-lg font-bold text-indigo-600">₹459</p>
      </div>
    </div>
  );
};

export default ProductCart;
