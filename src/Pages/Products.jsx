import React from 'react';
import { Product } from '../data/product.js';
import { FashionCategories } from '../data/product.js';
import ProductCart from './homePage/ProductCart.jsx';
import Slider from "react-slick";

import addBanner1 from "../assets/add1.jpg";
import addBanner2 from "../assets/add2.jpg";
import addBanner3 from "../assets/add3.jpg";
import addBanner4 from "../assets/add4.jpg";
import ProductSlider from './homePage/ProductSlider.jsx';
import ProductHero from './homePage/ProductHero.jsx';
import ProductFooter from './homePage/ProductFooter.jsx';

const Products = () => {
  const banners = [addBanner1, addBanner2, addBanner3, addBanner4];


  return (
    <div className='mt-10 px-10'>

      {/* Popular Products Name */}
      <section className='mt-5 flex justify-between'>
        <h2 className='font-semibold font-mono text-xl'>Popular Products</h2>
        <ul className="flex  gap-6 font-medium mx-auto">
          { 
            Product.map((item, index) => (
              <li key={index} className='text-lg hover:text-blue-600 transition cursor-pointer'>
                {item.name}
              </li>
            ))
          }
        </ul>
      </section>

      {/* Popular Product Cards */}
      <div className="mt-10 flex flex-wrap justify-center gap-6 ">
        {
          FashionCategories.map((data) => (
            <ProductCart data={data} key={data.id} />
          ))
        }
      </div>

      {/* Banner Section */}
      <section className="mt-16">
        <h2 className="font-semibold font-mono text-xl mb-4">Latest Offers</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {
            banners.map((banner, index) => (
              <div key={index} className="overflow-hidden rounded-xl shadow-md hover:shadow-xl transition duration-300">
                <img
                  src={banner}
                  alt={`Banner ${index + 1}`}
                  className="w-full h-40 object-cover hover:scale-105 transition-transform duration-300"
                />
              </div>
            ))
          }
        </div>
      </section>

      <ProductSlider/>

      <ProductHero/>
      <ProductFooter/>

    </div>
  );
};

export default Products;
