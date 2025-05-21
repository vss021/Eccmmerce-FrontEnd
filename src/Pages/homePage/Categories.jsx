import React from "react";
import { CategoriesData } from "../../data/CategoriesData.js";
import CategoriesCard from "./CategoriesCard.jsx";

const Categories = () => {
  return (
    <div className=" px-10 mt-3">
      <h2 className=" text-xl font-semibold font-mono">Featured Categories</h2>

      <div className=" flex gap-10 " >
        {CategoriesData.map((category, index) => (
          <CategoriesCard
            key={index}
            categoryName={category.name}
            link={category.link}
          />
        ))}
      </div>
    </div>
  );
};

export default Categories;
