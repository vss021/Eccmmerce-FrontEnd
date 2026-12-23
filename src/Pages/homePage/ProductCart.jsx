import React, { useState } from "react";
import {
  MdOutlineStarPurple500,
  MdShoppingCart,
  MdFavoriteBorder,
  MdFavorite,
} from "react-icons/md";
import { motion } from "framer-motion";
import { Link } from "react-router-dom";

const ProductCart = ({ data, viewMode = "grid" }) => {
  const [isLiked, setIsLiked] = useState(false);
  const [isHovered, setIsHovered] = useState(false);

  const formatPrice = (price) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(price || 459);

  return viewMode === "list" ? (
    // -------------------- LIST VIEW --------------------
    <motion.div
      whileHover={{ y: -4 }}
      className="group relative bg-gradient-to-br from-white via-gray-50 to-gray-100 
                 rounded-2xl overflow-hidden shadow-md hover:shadow-lg 
                 transition-all duration-300 flex h-[200px]"
    >
      {/* Image */}
      <div className="relative w-[180px] h-full bg-gray-50 flex items-center justify-center">
        <motion.img
          src={data.image}
          alt={data.name}
          className="h-32 object-contain transition-transform duration-500 group-hover:scale-105"
        />
      </div>

      {/* Content */}
      <div className="flex-1 p-5 flex flex-col justify-between">
        <div className="space-y-2">
          <Link to={`/product/${data.id}`}>
            <h3 className="text-base font-semibold text-gray-800 line-clamp-2 group-hover:text-green-600 transition-colors">
              {data.name}
            </h3>
          </Link>
          <p className="text-xs text-gray-500 line-clamp-1">{data.tagline}</p>

          {/* Rating */}
          <div className="flex items-center gap-2 mt-1">
            <div className="flex items-center gap-1 bg-green-50 text-green-600 px-2 py-0.5 rounded-full text-xs font-medium">
              {data.rating} <MdOutlineStarPurple500 size={14} />
            </div>
            {data.reviews && (
              <span className="text-xs text-gray-400">({data.reviews} reviews)</span>
            )}
          </div>
        </div>

        {/* Price & Actions */}
        <div className="flex items-center justify-between pt-2 border-t">
          <div>
            <p className="text-base font-bold text-gray-900">{formatPrice(data.price)}</p>
            {data.originalPrice && (
              <p className="text-xs text-gray-500 line-through">
                {formatPrice(data.originalPrice)}
              </p>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setIsLiked(!isLiked)}
              className="p-2 rounded-full hover:bg-gray-100 transition-colors"
            >
              {isLiked ? (
                <MdFavorite className="text-red-500" size={20} />
              ) : (
                <MdFavoriteBorder className="text-gray-400" size={20} />
              )}
            </button>
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              className="flex items-center gap-1 bg-green-500 text-white px-4 py-1.5 
                         rounded-full text-sm shadow hover:bg-green-600 transition-colors"
            >
              <MdShoppingCart size={16} />
              Add
            </motion.button>
          </div>
        </div>
      </div>
    </motion.div>
  ) : (
    // -------------------- GRID VIEW --------------------
    <motion.div
      whileHover={{ y: -4 }}
      onHoverStart={() => setIsHovered(true)}
      onHoverEnd={() => setIsHovered(false)}
      className="group relative bg-gradient-to-br from-white via-gray-50 to-gray-100 
                 rounded-2xl overflow-hidden shadow-md hover:shadow-lg 
                 transition-all duration-300 flex flex-col"
    >
      {/* Image */}
      <div className="relative h-44 sm:h-48 overflow-hidden bg-gray-50 flex items-center justify-center">
        {data.discount && (
          <div className="absolute top-3 left-3 bg-red-500 text-white text-xs font-bold px-2 py-0.5 rounded-full shadow">
            {data.discount}% OFF
          </div>
        )}

        {/* Favorite */}
        <button
          onClick={() => setIsLiked(!isLiked)}
          className="absolute top-3 right-3 p-2 rounded-full bg-white/80 hover:bg-white transition-colors"
        >
          {isLiked ? (
            <MdFavorite className="text-red-500" size={18} />
          ) : (
            <MdFavoriteBorder className="text-gray-600" size={18} />
          )}
        </button>

        <Link to={`/product/${data.id}`} className="block w-full h-full">
          <motion.img
            src={data.image}
            alt={data.name}
            className="h-36 object-contain mx-auto transition-transform duration-500"
            animate={{ scale: isHovered ? 1.05 : 1 }}
          />

          {/* Quick Add */}
          <motion.div
            initial={false}
            animate={{ opacity: isHovered ? 1 : 0 }}
            className="absolute inset-0 bg-black/20 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all backdrop-blur-[2px]"
          >
            <button className="bg-white text-gray-900 px-4 py-1.5 rounded-full text-sm font-medium hover:bg-green-500 hover:text-white flex items-center gap-2 shadow">
              <MdShoppingCart size={16} />
              Quick Add
            </button>
          </motion.div>
        </Link>
      </div>

      {/* Content */}
      <div className="flex flex-col flex-1 p-4 gap-2">
        <div>
          <Link
            to={`/product/${data.id}`}
            className="block hover:text-green-600 transition-colors"
          >
            <h3 className="text-sm font-semibold text-gray-800 line-clamp-2">
              {data.name}
            </h3>
          </Link>
          <p className="text-xs text-gray-500 line-clamp-1">{data.tagline}</p>

          {/* Rating */}
          <div className="flex items-center gap-2 mt-1">
            <div className="flex items-center gap-1 bg-green-50 text-green-600 px-2 py-0.5 rounded-full text-xs font-medium">
              {data.rating} <MdOutlineStarPurple500 size={14} />
            </div>
            {data.reviews && (
              <span className="text-xs text-gray-400">({data.reviews})</span>
            )}
          </div>
        </div>

        {/* Price & Cart */}
        <div className="flex items-center justify-between pt-2 border-t mt-auto">
          <div>
            <p className="text-base font-bold text-gray-900">{formatPrice(data.price)}</p>
            {data.originalPrice && (
              <p className="text-xs text-gray-500 line-through">
                {formatPrice(data.originalPrice)}
              </p>
            )}
          </div>
          <motion.button
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.95 }}
            className="text-green-600 hover:text-white hover:bg-green-600 p-2 rounded-full shadow-sm transition-colors"
          >
            <MdShoppingCart size={18} />
          </motion.button>
        </div>
      </div>
    </motion.div>
  );
};

export default ProductCart;
