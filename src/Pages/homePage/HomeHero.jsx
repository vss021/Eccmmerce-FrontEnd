import React, { useState } from "react";
import Slider from "react-slick";
import banner1 from "../../assets/banner1.jpg";
import banner2 from "../../assets/banner2.jpg";
import banner3 from "../../assets/banner3.jpg";
import banner4 from "../../assets/banner4.jpg";
import banner5 from "../../assets/banner5.jpg";
import "slick-carousel/slick/slick.css";
import "slick-carousel/slick/slick-theme.css";
import { FaArrowLeft, FaArrowRight } from "react-icons/fa";
import { motion, AnimatePresence } from "framer-motion";

// Custom arrows
const NextArrow = ({ onClick }) => (
  <motion.div
    onClick={onClick}
    className="absolute right-4 top-1/2 transform -translate-y-1/2 z-10 bg-white/80 hover:bg-white p-2 rounded-full shadow-lg cursor-pointer hidden sm:flex items-center justify-center transition-all duration-300 hover:scale-110"
    whileHover={{ x: 5 }}
    whileTap={{ scale: 0.9 }}
  >
    <FaArrowRight className="text-gray-800" size={24}/>
  </motion.div>
);

const PrevArrow = ({ onClick }) => (
  <motion.div
    onClick={onClick}
    className="absolute left-4 top-1/2 transform -translate-y-1/2 z-10 bg-white/80 hover:bg-white p-2 rounded-full shadow-lg cursor-pointer hidden sm:flex items-center justify-center transition-all duration-300 hover:scale-110"
    whileHover={{ x: -5 }}
    whileTap={{ scale: 0.9 }}
  >
    <FaArrowLeft className="text-gray-800" size={24}/>
  </motion.div>
);

const banners = [
  {
    img: banner1,
    alt: "Banner 1",
  },
  {
    img: banner2,
    alt: "Banner 2",
  },
  {
    img: banner3,
    alt: "Banner 3",
  },
  {
    img: banner4,
    alt: "Banner 4",
  },
  {
    img: banner5,
    alt: "Banner 5",
  },
];

const HomeHero = () => {
  const [currentSlide, setCurrentSlide] = useState(0);
  
  const settings = {
    dots: true,
    infinite: true,
    speed: 1000,
    slidesToShow: 1,
    slidesToScroll: 1,
    autoplay: true,
    autoplaySpeed: 3000,
    arrows: true,
    nextArrow: <NextArrow />,
    prevArrow: <PrevArrow />,
    beforeChange: (_, next) => setCurrentSlide(next),
    responsive: [
      {
        breakpoint: 640,
        settings: {
          arrows: false,
          dots: true
        }
      }
    ],
    appendDots: dots => (
      <div className="bottom-5">
        <ul className="flex justify-center gap-2"> {dots} </ul>
      </div>
    ),
    customPaging: i => (
      <div
        className={`w-3 h-3 rounded-full transition-all duration-300 ${
          i === currentSlide ? 'bg-green-500 scale-125' : 'bg-white/50 hover:bg-white'
        }`}
      />
    )
  };

  return (
    <div className="w-full mx-auto relative overflow-hidden bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
        <div className="relative rounded-2xl overflow-hidden shadow-xl bg-white">
          <Slider {...settings}>
            {banners.map((banner, idx) => (
              <div key={idx} className="relative"> {/* Parent div */}
                <div className="aspect-w-16 aspect-h-7 sm:aspect-h-6 md:aspect-h-5"> {/* Aspect ratio container */}
                  <motion.img 
                    src={banner.img}
                    alt={banner.alt}
                    className="w-full h-full object-cover rounded-md"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ duration: 0.8 }}
                  /> {/* Image with motion */}
                  <div className="absolute inset-0 bg-gradient-to-r from-black/20 to-transparent" /> {/* Overlay */}
                </div>
                <motion.div 
                  className="absolute inset-0 flex items-center justify-start p-8 sm:p-12 lg:p-16"
                  initial={{ x: -50, opacity: 0 }}
                  animate={{ x: 0, opacity: 1 }}
                  transition={{ delay: 0.3, duration: 0.5 }}
                > {/* Content container */}
                  <div className="text-white max-w-lg">
                    <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold mb-4 drop-shadow-lg">
                      Discover Amazing Deals
                    </h2>
                    <p className="hidden sm:block text-sm sm:text-base lg:text-lg mb-6 drop-shadow-md">
                      Shop the latest trends at unbeatable prices
                    </p>
                    <button className="bg-white text-gray-900 px-6 py-2 rounded-full font-medium hover:bg-green-500 hover:text-white transition-colors duration-300">
                      Shop Now
                    </button>
                  </div>
                </motion.div>
              </div>
            ))}
          </Slider>
        </div>
      </div>
    </div>
  );
};

export default HomeHero;
