import React from 'react';
import HomeHero from './homePage/HomeHero.jsx';
import Categories from './homePage/Categories.jsx';
import Products from './Products.jsx';

// import { useDispatch, useSelector } from 'react-redux';

const Home = () => {
  

  return (
    <>
        <HomeHero />
        <Categories />
        <Products />
    </>
  );
}

export default Home;
