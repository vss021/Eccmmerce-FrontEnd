import React from "react";
import logo from "../assets/logo.jpg";
import { FaMapMarkerAlt, FaPhone, FaEnvelope, FaClock } from "react-icons/fa";

const footerLinks = {
  "Company Info": [
    "About Us",
    "Careers",
    "Press Releases",
    "Blog",
  ],
  "Help & Support": [
    "Contact Us",
    "FAQs",
    "Order Tracking",
    "Returns & Refunds",
  ],
  "Customer Service": [
    "Delivery Information",
    "Privacy Policy",
    "Terms & Conditions",
    "Product Recall",
  ],
  "Popular Categories": [
    "Fresh Produce",
    "Dairy & Eggs",
    "Bakery Items",
    "Snacks & Beverages",
  ],
};

const FooterPage = () => {
  return (
    <div className="bg-gray-50 py-10 px-6 md:px-16">
      {/* Top Info Section */}
      <div className="flex flex-col md:flex-row items-start gap-8 mb-12">
        <div className="flex-shrink-0 max-w-sm">
          <img src={logo} alt="Nest Logo" className="h-6 w-auto mb-4" />
          <p className="text-lg font-semibold text-gray-800 mb-3">
            Your favorite grocery store at your fingertips.
          </p>
          <div className="space-y-2 text-gray-700 text-sm">
            <div className="flex items-start gap-2">
              <FaMapMarkerAlt className="text-green-600 mt-1" />
              <p>5171 W Campbell Ave, Kent, Utah 53127, United States</p>
            </div>
            <div className="flex items-center gap-2">
              <FaPhone className="text-green-600" />
              <p>(+91) 540-025-1245</p>
            </div>
            <div className="flex items-center gap-2">
              <FaEnvelope className="text-green-600" />
              <p>support@nestmart.com</p>
            </div>
            <div className="flex items-center gap-2">
              <FaClock className="text-green-600" />
              <p>Open: 10:00 AM – 6:00 PM, Mon – Sat</p>
            </div>
          </div>
        </div>

        {/* Footer Link Sections */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8 w-full">
          {Object.entries(footerLinks).map(([section, links], index) => (
            <div key={index}>
              <h5 className="text-md font-semibold mb-3 text-gray-800">{section}</h5>
              {links.map((link, idx) => (
                <p
                  key={`${section}-${idx}`}
                  className="text-sm text-gray-600 hover:text-green-600 cursor-pointer mb-1"
                >
                  {link}
                </p>
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* Bottom Line */}
      <p className=" border-1 " />
      <p className="text-center text-xs text-gray-500 mt-10 ">
        &copy; {new Date().getFullYear()} Nest Mart. All rights reserved.
      </p>
    </div>
  );
};

export default FooterPage;
