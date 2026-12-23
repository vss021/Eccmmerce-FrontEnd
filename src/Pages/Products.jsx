import React, { useState } from 'react';
import { Product } from '../data/product.js';
import { FashionCategories } from '../data/product.js';
import ProductCart from './homePage/ProductCart.jsx';
import Slider from "react-slick";
import { motion, AnimatePresence } from 'framer-motion';
import { FiFilter, FiGrid, FiList } from 'react-icons/fi';
import { IoMdFunnel } from 'react-icons/io';

import addBanner1 from "../assets/add1.jpg";
import addBanner2 from "../assets/add2.jpg";
import addBanner3 from "../assets/add3.jpg";
import addBanner4 from "../assets/add4.jpg";
import ProductSlider from './homePage/ProductSlider.jsx';
import ProductHero from './homePage/ProductHero.jsx';
import ProductFooter from './homePage/ProductFooter.jsx';

const Products = () => {
  const [selectedCategory, setSelectedCategory] = useState(Product[0]?.name || '');
  const [viewMode, setViewMode] = useState('grid');
  const [showFilters, setShowFilters] = useState(false);

  const banners = [
    { image: addBanner1, title: "Summer Collection", discount: "Up to 40% Off" },
    { image: addBanner2, title: "New Arrivals", discount: "Starting at $29.99" },
    { image: addBanner3, title: "Trending Now", discount: "Limited Time Offer" },
    { image: addBanner4, title: "Special Deals", discount: "Buy 1 Get 1 Free" }
  ];

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className='container mx-auto px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-6 sm:py-8 lg:py-12 max-w-[1920px]'
    >
      {/* Banner Section */}
      <motion.section 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="grid grid-cols-1 md:grid-cols-2 gap-4 lg:gap-6 xl:gap-8 mb-8 sm:mb-12"
      >
        {banners.map((banner, index) => (
          <motion.div
            key={index}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.2 }}
            className="relative overflow-hidden rounded-lg group aspect-[16/9]"
          >
            <motion.img
              src={banner.image}
              alt={`${banner.title} Banner`}
              className="absolute inset-0 w-full h-full object-cover object-center transition-transform duration-700 group-hover:scale-110"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent flex flex-col items-center justify-end pb-8 text-white opacity-0 group-hover:opacity-100 transition-all duration-300 hover:backdrop-blur-[2px]">
              <h3 className="text-3xl font-bold mb-3 transform translate-y-4 group-hover:translate-y-0 transition-transform duration-300">{banner.title}</h3>
              <p className="text-xl bg-green-500/90 px-4 py-2 rounded-full transform translate-y-4 group-hover:translate-y-0 transition-transform duration-300 delay-75">{banner.discount}</p>
            </div>
          </motion.div>
        ))}
      </motion.section>

      {/* Popular Products Header */}
      <motion.section 
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.2 }}
        className='mb-8 sm:mb-12'
      >
        <div className='flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 sm:gap-6'>
          <h2 className='text-2xl sm:text-3xl font-bold text-gray-800'>
            Popular Products
          </h2>

          {/* View Toggle & Filter Buttons */}
          <div className='flex items-center gap-4 self-end'>
            <div className='flex items-center gap-2 bg-white rounded-lg shadow-sm p-1'>
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => setViewMode('grid')}
                className={`p-2 rounded-md transition-colors ${
                  viewMode === 'grid'
                    ? 'bg-green-500 text-white'
                    : 'text-gray-600 hover:bg-gray-100'
                }`}
              >
                <FiGrid size={20} />
              </motion.button>
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => setViewMode('list')}
                className={`p-2 rounded-md transition-colors ${
                  viewMode === 'list'
                    ? 'bg-green-500 text-white'
                    : 'text-gray-600 hover:bg-gray-100'
                }`}
              >
                <FiList size={20} />
              </motion.button>
            </div>
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => setShowFilters(!showFilters)}
              className='flex items-center gap-2 bg-white px-4 py-2 rounded-lg shadow-sm hover:bg-gray-50 transition-colors'
            >
              <FiFilter size={20} />
              <span className='hidden sm:inline'>Filters</span>
            </motion.button>
          </div>
        </div>

        {/* Categories Navigation */}
        <div className='mt-6 relative'>
          <div className='flex items-center gap-2 overflow-x-auto pb-2 scrollbar-hide -mx-4 px-4'>
            {Product.map((item, index) => (
              <motion.button
                key={index}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => setSelectedCategory(item.name)}
                className={`whitespace-nowrap px-4 py-2 rounded-full text-sm font-medium transition-colors ${
                  selectedCategory === item.name
                    ? 'bg-green-500 text-white shadow-md'
                    : 'bg-white text-gray-600 hover:bg-gray-50 shadow-sm'
                }`}
              >
                {item.name}
              </motion.button>
            ))}
          </div>
        </div>
      </motion.section>

      {/* Products Grid */}
      <motion.div 
        layout
        className={`grid gap-4 sm:gap-6 lg:gap-8 ${
          viewMode === 'grid'
            ? 'grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5'
            : 'grid-cols-1'
        }`}
      >
        <AnimatePresence>
          {FashionCategories.map((data) => (
            <motion.div
              key={data.id}
              layout
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              transition={{ duration: 0.3 }}
            >
              <ProductCart data={data} viewMode={viewMode} />
            </motion.div>
          ))}
        </AnimatePresence>
      </motion.div>

      {/* Banner Section */}
      <motion.section 
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ delay: 0.3 }}
        className="my-12 sm:my-16"
      >
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl sm:text-3xl font-bold text-gray-800">Latest Offers</h2>
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            className="text-green-600 hover:text-green-700 font-semibold flex items-center gap-2"
          >
            View All <span className="text-lg">→</span>
          </motion.button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 lg:gap-8">
          {banners.map((banner, index) => (
            <motion.div
              key={index}
              whileHover={{ y: -5 }}
              className="group relative overflow-hidden rounded-2xl shadow-lg aspect-[4/3]"
            >
              <motion.img
                src={banner.image}
                alt={banner.title}
                className="absolute inset-0 w-full h-full object-cover object-center transform transition-transform duration-300 group-hover:scale-110"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent p-4 sm:p-6 flex flex-col justify-end transform translate-y-2 group-hover:translate-y-0 transition-all duration-300">
                <h3 className="text-white font-semibold text-lg sm:text-xl mb-2 opacity-90 group-hover:opacity-100">{banner.title}</h3>
                <p className="text-green-400 font-medium text-sm sm:text-base transform -translate-y-1 opacity-0 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-300 delay-75">{banner.discount}</p>
              </div>
            </motion.div>
          ))}
        </div>
      </motion.section>

      {/* Featured Products Slider */}
      <ProductSlider />

      {/* Hero Section */}
      <ProductHero />

      {/* Benefits Footer */}
      <ProductFooter />
    </motion.div>
  );
};

export default Products;
