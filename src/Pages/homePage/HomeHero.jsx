import React from "react";
import Slider from "react-slick";
import banner1 from "../../assets/banner1.jpg";
import banner2 from "../../assets/banner2.jpg";
import banner3 from "../../assets/banner3.jpg";
import banner4 from "../../assets/banner4.jpg";
import banner5 from "../../assets/banner5.jpg";
import "slick-carousel/slick/slick.css";
import "slick-carousel/slick/slick-theme.css";
import { FaArrowLeft } from "react-icons/fa";
import { FaArrowRight } from "react-icons/fa";

// Custom arrows
const NextArrow = ({ onClick }) => (
  <div
    onClick={onClick}
    className="absolute right-4 top-1/2 transform -translate-y-1/2 z-10 bg-white p-2 rounded-full shadow-md cursor-pointer"
  >
    <FaArrowRight size={32}/>
  </div>
);

const PrevArrow = ({ onClick }) => (
  <div
    onClick={onClick}
    className="absolute left-4 top-1/2 transform -translate-y-1/2 z-10 bg-white p-2 rounded-full shadow-md cursor-pointer"
  >
    <FaArrowLeft size={32}/>
  </div>
);

const HomeHero = () => {
  const settings = {
    dots: true,
    infinite: true,
    speed: 1000,
    slidesToShow: 1,
    slidesToScroll: 1,
    autoplay: true,
    autoplaySpeed: 2500,
    arrows: true,
    nextArrow: <NextArrow />,
    prevArrow: <PrevArrow />,
  };

  return (
    <div className="w-full h-1/3 px-10 mt-3 mx-auto relative">
      <Slider {...settings}>
        {[banner1, banner2, banner3, banner4, banner5].map((banner, idx) => (
          <div key={idx}>
            <img
              src={banner}
              alt={`Slide ${idx + 1}`}
              className=" object-cover rounded-md shadow-md"
            />
          </div>
        ))}
      </Slider>
    </div>
  );
};

export default HomeHero;
