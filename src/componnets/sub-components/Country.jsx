import React, { useState, useEffect } from "react";
import { countryNames } from "../../data/countryName.js";

const Country = ({ onSelect }) => {
  const [searchCountry, setSearchCountry] = useState("");

  const [filteredData, setFilteredData] = useState(countryNames);

  useEffect(() => {

    let data = 0;

    if (searchCountry.length === 0) {
      data = countryNames.filter((country) =>
        country.toLowerCase().includes(searchCountry.toLowerCase())
      );
      console.log("Whole data after Filter");
      console.log(data);

      setFilteredData(data);
    }else{
        data = filteredData.filter((country) => country.toLocaleLowerCase().includes(searchCountry.toLocaleLowerCase()));
        setFilteredData(data);
        console.log("After Filter Data ");
        console.log(data);
    }
  }, [searchCountry]);

  return (
    <div>
      <input
        type="text"
        onChange={(e) => setSearchCountry(e.target.value)}
        placeholder="Search here..."
        name="searchCountry"
        id="searchCountry"
        value={searchCountry}
        className="p-2 m-3 rounded-md cursor-pointer text-sm font-extralight outline-none border border-gray-400 bg-gray-200 w-[85%]"
      />

      <ul className="h-72 overflow-y-auto py-2">
        {filteredData.length > 0 ? (
          filteredData.map((country, index) => (
            <li
              key={index}
              onClick={() => onSelect(country)}
              className="px-4 py-2 hover:bg-blue-100 cursor-pointer text-sm text-gray-700"
            >
              {country}
            </li>
          ))
        ) : (
          <li className="px-4 py-2 text-sm text-gray-400">No match found</li>
        )}
      </ul>
    </div>
  );
};

export default Country;
