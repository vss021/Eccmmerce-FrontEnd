import React from "react";
import Slider from "react-slick";
import addBanner1 from "../../assets/add1.jpg";
import addBanner2 from "../../assets/add2.jpg";
import addBanner3 from "../../assets/add3.jpg";
import addBanner4 from "../../assets/add4.jpg";
import "slick-carousel/slick/slick.css";
import "slick-carousel/slick/slick-theme.css";
import { FaArrowLeft, FaArrowRight } from "react-icons/fa";

// Custom arrows
const NextArrow = ({ onClick }) => (
  <div
    onClick={onClick}
    className="absolute right-2 top-1/2 transform -translate-y-1/2 z-10 bg-white p-2 rounded-full shadow-md cursor-pointer"
  >
    <FaArrowRight size={20} />
  </div>
);

const PrevArrow = ({ onClick }) => (
  <div
    onClick={onClick}
    className="absolute left-2 top-1/2 transform -translate-y-1/2 z-10 bg-white p-2 rounded-full shadow-md cursor-pointer"
  >
    <FaArrowLeft size={20} />
  </div>
);

const ProductSlider = () => {
  const banners = [
    {
      image: addBanner1,
      title: "Smart Watch",
      description: "Track your fitness",
      price: "$49.99",
    },
    {
      image: addBanner2,
      title: "Wireless Earbuds",
      description: "Noise Cancellation",
      price: "$29.99",
    },
    {
      image: addBanner3,
      title: "Bluetooth Speaker",
      description: "High Quality Sound",
      price: "$39.99",
    },
    {
      image: addBanner4,
      title: "VR Headset",
      description: "Immersive Experience",
      price: "$89.99",
    },
    {
      image: addBanner1,
      title: "Smart Watch",
      description: "Track your fitness",
      price: "$49.99",
    },
    {
      image: addBanner2,
      title: "Wireless Earbuds",
      description: "Noise Cancellation",
      price: "$29.99",
    },
    {
      image: addBanner3,
      title: "Bluetooth Speaker",
      description: "High Quality Sound",
      price: "$39.99",
    },
    {
      image: addBanner4,
      title: "VR Headset",
      description: "Immersive Experience",
      price: "$89.99",
    },
  ];

  const settings = {
    dots: false,
    infinite: false,
    speed: 500,
    slidesToShow: 4,
    slidesToScroll: 1,
    arrows: true,
    nextArrow: <NextArrow />,
    prevArrow: <PrevArrow />,
    autoplay: false,
    responsive: [
      { breakpoint: 1024, settings: { slidesToShow: 3 } },
      { breakpoint: 768, settings: { slidesToShow: 2 } },
      { breakpoint: 480, settings: { slidesToShow: 1 } },
    ],
  };

  return (
    <div className="mt-10">
      <h2 className="text-xl font-semibold mb-4">Featured Products</h2>

      <div className="flex flex-col md:flex-row gap-2 items-start">
        {/* Slider */}
        <div className="w-full md:w-4/5 px-3 relative">
          <Slider {...settings}>
            {banners.map((item, index) => (
              <div key={index} className="h-72 px-1">
                <div className="bg-white rounded-xl p-1 shadow-lg h-full hover:shadow-2xl transition duration-300">
                  <div className="relative overflow-hidden rounded-lg border border-gray-100 shadow-lg">
                    <img
                      src={item.image}
                      alt={`Banner ${index}`}
                      className="w-full h-40 object-cover transform hover:scale-105 transition duration-300"
                    />
                  </div>

                  <div className="mt-2">
                    <h3 className="text-base font-semibold text-gray-800">
                      {item.title}
                    </h3>
                    <p className="text-sm text-gray-500">{item.description}</p>

                    {/* Fake star ratings */}
                    <div className="flex items-center mt-1 text-yellow-400 text-xs">
                      {"★".repeat(4)}
                      <span className="text-gray-300">★</span>
                      <span className="ml-1 text-gray-500">(120)</span>
                    </div>

                    <div className="mt-2 flex items-center justify-between">
                      <p className="text-sm font-bold text-green-600">
                        {item.price}
                      </p>
                      <button className="text-xs bg-blue-500 hover:bg-blue-600 text-white px-3 py-1 rounded-full shadow-sm transition">
                        Add to Cart
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </Slider>
        </div>

        {/* Side Image */}
        <div className="w-full md:w-1/5">
          <img
            src="https://api.spicezgold.com/download/file_1734525767798_NewProject(35).jpg"
            alt="Side Ad"
            className="w-full h-72 object-cover rounded-md shadow"
          />
        </div>
      </div>
    </div>
  );
};

export default ProductSlider;
