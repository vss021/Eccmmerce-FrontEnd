import React from 'react';
import { FaTags, FaTruck, FaDollarSign, FaBoxes, FaUndo } from 'react-icons/fa';
import { motion } from 'framer-motion';

const benefits = [
  {
    icon: <FaTags className="text-2xl" />,
    title: "Best prices & offers",
    subtitle: "Orders $50 or more",
    color: "bg-rose-100 text-rose-600"
  },
  {
    icon: <FaTruck className="text-2xl" />,
    title: "Free delivery",
    subtitle: "24/7 amazing services",
    color: "bg-blue-100 text-blue-600"
  },
  {
    icon: <FaDollarSign className="text-2xl" />,
    title: "Great daily deal",
    subtitle: "When you sign up",
    color: "bg-green-100 text-green-600"
  },
  {
    icon: <FaBoxes className="text-2xl" />,
    title: "Wide assortment",
    subtitle: "Mega Discounts",
    color: "bg-purple-100 text-purple-600"
  },
  {
    icon: <FaUndo className="text-2xl" />,
    title: "Easy returns",
    subtitle: "Within 30 days",
    color: "bg-amber-100 text-amber-600"
  }
];

const container = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1
    }
  }
};

const item = {
  hidden: { y: 20, opacity: 0 },
  show: { 
    y: 0, 
    opacity: 1,
    transition: {
      type: "spring",
      stiffness: 100
    }
  }
};

const ProductFooter = () => {
  return (
    <div className="mt-10 px-4 md:px-10 py-8 bg-white/50 backdrop-blur-sm rounded-2xl shadow-lg">
      <motion.div 
        className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-6 text-center"
        variants={container}
        initial="hidden"
        whileInView="show"
        viewport={{ once: true, margin: "-100px" }}
      >
        {benefits.map((benefit, index) => (
          <motion.div
            key={index}
            variants={item}
            whileHover={{ y: -8, transition: { type: "spring", stiffness: 400 } }}
            className="flex flex-col items-center bg-white rounded-2xl shadow-md p-6 hover:shadow-xl transition-shadow duration-300"
          >
            <div className={`${benefit.color} p-4 rounded-2xl mb-4 transform transition-transform duration-300 group-hover:scale-110`}>
              {benefit.icon}
            </div>
            <h3 className="text-base font-semibold text-gray-800 mb-1">{benefit.title}</h3>
            <p className="text-xs text-gray-500">{benefit.subtitle}</p>
          </motion.div>
        ))}
      </motion.div>
    </div>
  );
};

export default ProductFooter;
