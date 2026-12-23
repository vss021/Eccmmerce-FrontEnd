import React, { useState } from "react";
import Slider from "react-slick";
import addBanner1 from "../../assets/add1.jpg";
import addBanner2 from "../../assets/add2.jpg";
import addBanner3 from "../../assets/add3.jpg";
import addBanner4 from "../../assets/add4.jpg";
import "slick-carousel/slick/slick.css";
import "slick-carousel/slick/slick-theme.css";
import { FaArrowLeft, FaArrowRight, FaShoppingCart, FaStar, FaRegStar } from "react-icons/fa";
import { motion, AnimatePresence } from "framer-motion";

// Custom arrows
const NextArrow = ({ onClick }) => (
  <motion.div
    whileHover={{ scale: 1.1 }}
    whileTap={{ scale: 0.9 }}
    onClick={onClick}
    className="absolute right-2 top-1/2 transform -translate-y-1/2 z-10 bg-white/90 backdrop-blur-sm p-3 rounded-full shadow-lg cursor-pointer hover:bg-green-50 transition-colors duration-300"
  >
    <FaArrowRight className="text-green-600" size={20} />
  </motion.div>
);

const PrevArrow = ({ onClick }) => (
  <motion.div
    whileHover={{ scale: 1.1 }}
    whileTap={{ scale: 0.9 }}
    onClick={onClick}
    className="absolute left-2 top-1/2 transform -translate-y-1/2 z-10 bg-white/90 backdrop-blur-sm p-3 rounded-full shadow-lg cursor-pointer hover:bg-green-50 transition-colors duration-300"
  >
    <FaArrowLeft className="text-green-600" size={20} />
  </motion.div>
);

const ProductSlider = () => {
  const [hoveredIndex, setHoveredIndex] = useState(null);

  const banners = [
    {
      image: addBanner1,
      title: "Smart Watch",
      description: "Track your fitness goals",
      price: "$49.99",
      originalPrice: "$69.99",
      rating: 4.5,
      reviews: 120,
      discount: "28% OFF"
    },
    {
      image: addBanner2,
      title: "Wireless Earbuds",
      description: "Active Noise Cancellation",
      price: "$29.99",
      originalPrice: "$39.99",
      rating: 4.8,
      reviews: 85,
      discount: "25% OFF"
    },
    {
      image: addBanner3,
      title: "Bluetooth Speaker",
      description: "Premium Sound Quality",
      price: "$39.99",
      originalPrice: "$49.99",
      rating: 4.7,
      reviews: 150,
      discount: "20% OFF"
    },
    {
      image: addBanner4,
      title: "VR Headset",
      description: "Immersive Experience",
      price: "$89.99",
      originalPrice: "$119.99",
      rating: 4.6,
      reviews: 95,
      discount: "25% OFF"
    }
  ];

  // Double the banners array for continuous scrolling
  const extendedBanners = [...banners, ...banners];

  const settings = {
    dots: true,
    infinite: true,
    speed: 500,
    slidesToShow: 4,
    slidesToScroll: 1,
    arrows: true,
    nextArrow: <NextArrow />,
    prevArrow: <PrevArrow />,
    autoplay: true,
    autoplaySpeed: 3000,
    pauseOnHover: true,
    responsive: [
      {
        breakpoint: 1536,
        settings: {
          slidesToShow: 4,
          arrows: true
        }
      },
      {
        breakpoint: 1280,
        settings: {
          slidesToShow: 3,
          arrows: true
        }
      },
      {
        breakpoint: 1024,
        settings: {
          slidesToShow: 2,
          arrows: true,
          dots: true
        }
      },
      {
        breakpoint: 768,
        settings: {
          slidesToShow: 2,
          arrows: false,
          dots: true
        }
      },
      {
        breakpoint: 640,
        settings: {
          slidesToShow: 1,
          arrows: false,
          dots: true,
          autoplay: false
        }
      }
    ],
  };

  const renderStars = (rating) => {
    const fullStars = Math.floor(rating);
    const hasHalfStar = rating % 1 !== 0;
    return (
      <div className="flex items-center gap-0.5">
        {[...Array(5)].map((_, index) => (
          <span key={index} className="text-yellow-400">
            {index < fullStars ? (
              <FaStar size={14} />
            ) : index === fullStars && hasHalfStar ? (
              <FaStar size={14} className="text-yellow-400/50" />
            ) : (
              <FaRegStar size={14} />
            )}
          </span>
        ))}
      </div>
    );
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6 }}
      className="mt-6 sm:mt-8 md:mt-10 mx-3 sm:mx-4 md:mx-6 lg:mx-8"
    >
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-4 sm:mb-6 px-1">
        <motion.h2 
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.3 }}
          className="text-xl sm:text-2xl md:text-3xl font-bold text-gray-800 mb-2 sm:mb-0"
        >
          Featured Products
        </motion.h2>
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          className="text-green-600 hover:text-green-700 font-semibold text-sm sm:text-base flex items-center gap-2"
        >
          View All <span className="text-lg">→</span>
        </motion.button>
      </div>

      <div className="flex flex-col lg:flex-row gap-4 sm:gap-6">
        {/* Slider */}
        <div className="w-full lg:w-4/5">
          <div className="relative px-1">
            <Slider {...settings}>
              {extendedBanners.map((item, index) => (
                <motion.div 
                  key={index}
                  className="px-1 sm:px-2 pb-4"
                  onHoverStart={() => setHoveredIndex(index)}
                  onHoverEnd={() => setHoveredIndex(null)}
                >
                  <motion.div 
                    className="bg-white rounded-xl sm:rounded-2xl overflow-hidden shadow-md hover:shadow-xl transition-all duration-300"
                    whileHover={{ y: -5 }}
                  >
                    {/* Product Image */}
                    <div className="relative overflow-hidden aspect-square">
                      <motion.img
                        src={item.image}
                        alt={item.title}
                        className="w-full h-full object-cover"
                        whileHover={{ scale: 1.1 }}
                        transition={{ duration: 0.3 }}
                      />
                      {item.discount && (
                        <div className="absolute top-2 sm:top-3 left-2 sm:left-3 bg-red-500 text-white text-xs font-bold px-2 py-1 rounded-full">
                          {item.discount}
                        </div>
                      )}
                      <AnimatePresence>
                        {hoveredIndex === index && (
                          <motion.div 
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            className="absolute inset-0 bg-black/40 flex items-center justify-center"
                          >
                            <motion.button
                              whileHover={{ scale: 1.1 }}
                              whileTap={{ scale: 0.9 }}
                              className="bg-white text-gray-900 px-4 sm:px-6 py-1.5 sm:py-2 rounded-full text-sm sm:text-base font-medium hover:bg-green-500 hover:text-white transition-colors duration-300 flex items-center gap-2"
                            >
                              <FaShoppingCart size={16} />
                              <span className="hidden sm:inline">Quick Add</span>
                            </motion.button>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>

                    {/* Product Details */}
                    <div className="p-3 sm:p-4">
                      <h3 className="text-base sm:text-lg font-semibold text-gray-800 mb-1 line-clamp-1">
                        {item.title}
                      </h3>
                      <p className="text-xs sm:text-sm text-gray-500 mb-2 line-clamp-1">
                        {item.description}
                      </p>

                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-1">
                          {renderStars(item.rating)}
                          <span className="text-xs text-gray-500">({item.reviews})</span>
                        </div>
                      </div>

                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-base sm:text-lg font-bold text-gray-900">{item.price}</p>
                          <p className="text-xs sm:text-sm text-gray-500 line-through">{item.originalPrice}</p>
                        </div>
                        <motion.button
                          whileHover={{ scale: 1.1 }}
                          whileTap={{ scale: 0.9 }}
                          className="bg-green-500 hover:bg-green-600 text-white p-1.5 sm:p-2 rounded-full shadow-lg transition-colors duration-300"
                        >
                          <FaShoppingCart size={16} className="sm:w-[18px] sm:h-[18px]" />
                        </motion.button>
                      </div>
                    </div>
                  </motion.div>
                </motion.div>
              ))}
            </Slider>
          </div>
        </div>

        {/* Side Banner */}
        <motion.div 
          className="w-full lg:w-1/5 relative overflow-hidden rounded-xl sm:rounded-2xl shadow-lg"
          whileHover={{ scale: 1.02 }}
          transition={{ duration: 0.3 }}
        >
          <div className="relative h-[200px] sm:h-[250px] lg:h-full min-h-[300px] overflow-hidden rounded-xl sm:rounded-2xl">
            <img
              src="https://api.spicezgold.com/download/file_1734525767798_NewProject(35).jpg"
              alt="Side Ad"
              className="w-full h-full object-cover transition-transform duration-300 hover:scale-110"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent flex items-end p-4 sm:p-6">
              <div className="text-white">
                <h3 className="text-lg sm:text-xl font-bold mb-1 sm:mb-2">Special Offer</h3>
                <p className="text-xs sm:text-sm mb-3 sm:mb-4">Get 20% off on your first purchase</p>
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  className="bg-white text-gray-900 px-4 sm:px-6 py-1.5 sm:py-2 text-sm sm:text-base rounded-full font-medium hover:bg-green-500 hover:text-white transition-colors duration-300"
                >
                  Shop Now
                </motion.button>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </motion.div>
  );
};

export default ProductSlider;
