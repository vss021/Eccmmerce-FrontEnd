import React from 'react';

const CategoriesCard = ({categoryName, link}) => {
  return (
    <div className="flex items-center justify-center flex-col gap-1 p-3 m-auto cursor-pointer transition-transform duration-300 hover:scale-105 hover:shadow-lg">
  <img
    src={link}
    alt={categoryName}
    className="bg-amber-200 rounded-full p-2 hover:bg-amber-300 transition-colors duration-300"
  />
  <h3 className="font-mono text-xl text-gray-700 hover:text-blue-600 transition-colors duration-300">
    {categoryName}
  </h3>
</div>

  );
}

export default CategoriesCard;
