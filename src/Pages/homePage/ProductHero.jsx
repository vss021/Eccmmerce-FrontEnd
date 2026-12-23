import React, { useState } from 'react';
import hero from '../../assets/hero.png';
import { IoMdSend } from "react-icons/io";
import { motion } from 'framer-motion';

const ProductHero = () => {
  const [email, setEmail] = useState('');
  const [isHovered, setIsHovered] = useState(false);

  const handleSubscribe = (e) => {
    e.preventDefault();
    // Add subscription logic here
    setEmail('');
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6 }}
      className="mt-6 sm:mt-8 md:mt-10 mx-4 sm:mx-6 md:mx-8 overflow-hidden relative bg-gradient-to-br from-[#d9ffed] to-[#f0fff7] rounded-xl sm:rounded-2xl shadow-lg"
    >
      <div className="absolute inset-0 bg-grid-pattern opacity-5"></div>
      
      <div className="relative flex flex-col lg:flex-row gap-6 sm:gap-8 items-center justify-between p-4 sm:p-8 md:p-10 lg:p-12 xl:p-16">
        {/* Left Content */}
        <motion.div 
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.3, duration: 0.6 }}
          className="flex-1 space-y-4 sm:space-y-6 w-full lg:max-w-xl order-2 lg:order-1"
        >
          <h3 className="text-2xl sm:text-3xl md:text-4xl xl:text-5xl font-bold text-gray-800 leading-tight text-center lg:text-left">
            Stay home & get your daily 
            <span className="text-green-600"> needs</span> from our shop
          </h3>

          <h4 className="text-base sm:text-lg md:text-xl text-gray-600 text-center lg:text-left">
            Start your daily shopping with{' '}
            <span className="font-semibold text-green-600 relative inline-block">
              Nest Mart
              <motion.span
                className="absolute bottom-0 left-0 w-full h-0.5 bg-green-600"
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ delay: 0.8, duration: 0.6 }}
              />
            </span>
          </h4>

          {/* Subscription Form */}
          <form 
            onSubmit={handleSubscribe}
            className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 sm:gap-4 w-full max-w-lg mx-auto lg:mx-0"
          >
            <div className="relative flex items-center bg-white rounded-full px-4 py-2 sm:py-3 shadow-md w-full group">
              <IoMdSend className="text-gray-500 text-lg sm:text-xl mr-2 sm:mr-3 transform transition-transform group-hover:rotate-12 flex-shrink-0" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email"
                className="w-full outline-none text-sm sm:text-base placeholder:text-gray-400"
                required
              />
            </div>
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              className="bg-green-500 hover:bg-green-600 text-white px-6 sm:px-8 py-2 sm:py-3 rounded-full text-sm sm:text-base font-semibold transition-colors duration-300 shadow-lg hover:shadow-green-200 w-full sm:w-auto flex-shrink-0"
            >
              Subscribe
            </motion.button>
          </form>
        </motion.div>

        {/* Hero Image */}
        <motion.div 
          className="flex-1 flex justify-center items-center w-full lg:w-auto order-1 lg:order-2"
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.5, duration: 0.6 }}
          onHoverStart={() => setIsHovered(true)}
          onHoverEnd={() => setIsHovered(false)}
        >
          <motion.img
            src={hero}
            alt="hero"
            className="w-full max-w-[280px] sm:max-w-[320px] md:max-w-[360px] lg:max-w-[400px] xl:max-w-[480px] h-auto object-contain filter drop-shadow-xl"
            animate={{ y: isHovered ? -10 : 0 }}
            transition={{ type: "spring", stiffness: 300 }}
          />
        </motion.div>
      </div>
    </motion.div>
  );
};

export default ProductHero;
