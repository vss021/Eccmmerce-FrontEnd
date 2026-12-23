import React from 'react';
import { Link } from 'react-router-dom';

const CategoriesCard = ({categoryName, link}) => {
  return (
    <Link 
      to={`/category/${categoryName.toLowerCase()}`}
      className="group block"
    >
      <div className="flex flex-col items-center justify-center p-4 rounded-lg bg-white hover:bg-gray-50 transition-all duration-300">
        <div className="relative mb-3">
          <div className="absolute inset-0 bg-green-100 rounded-full transform scale-75 group-hover:scale-90 transition-transform duration-300" />
          <img
            src={link}
            alt={categoryName}
            className="relative w-16 h-16 sm:w-20 sm:h-20 object-contain p-3 transition-transform duration-300 group-hover:scale-110"
          />
        </div>
        <h3 className="text-sm sm:text-base font-medium text-gray-800 group-hover:text-green-600 text-center transition-colors duration-300">
          {categoryName}
        </h3>
        <span className="mt-1 text-xs text-gray-500 group-hover:text-green-500 transition-colors duration-300">
          Shop Now
        </span>
      </div>
    </Link>
  );
}

export default CategoriesCard;
