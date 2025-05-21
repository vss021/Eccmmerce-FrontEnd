import React from 'react';
import { FaTags, FaTruck, FaDollarSign, FaBoxes, FaUndo } from 'react-icons/fa';

const benefits = [
  {
    icon: <FaTags className="text-green-600 text-2xl" />,
    title: "Best prices & offers",
    subtitle: "Orders $50 or more",
  },
  {
    icon: <FaTruck className="text-green-600 text-2xl" />,
    title: "Free delivery",
    subtitle: "Orders $50 or more",
  },
  {
    icon: <FaDollarSign className="text-green-600 text-2xl" />,
    title: "Great daily deal",
    subtitle: "Orders $50 or more",
  },
  {
    icon: <FaBoxes className="text-green-600 text-2xl" />,
    title: "Wide assortment",
    subtitle: "Orders $50 or more",
  },
  {
    icon: <FaUndo className="text-green-600 text-2xl" />,
    title: "Easy returns",
    subtitle: "Orders $50 or more",
  },
];

const ProductFooter = () => {
  return (
    <div className="mt-10 px-4 md:px-10 py-8 bg-gray-50 rounded-2xl shadow-inner">
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-6 text-center">
        {benefits.map((item, index) => (
          <div
            key={index}
            className="flex flex-col items-center bg-white rounded-xl shadow-md p-4 transition-transform hover:-translate-y-1 hover:shadow-lg duration-300"
          >
            <div className="bg-green-100 p-3 rounded-full mb-3">
              {item.icon}
            </div>
            <h3 className="text-base font-semibold text-gray-800">{item.title}</h3>
            <p className="text-xs text-gray-500 mt-1">{item.subtitle}</p>
          </div>
        ))}
      </div>
    </div>
  );
};

export default ProductFooter;
