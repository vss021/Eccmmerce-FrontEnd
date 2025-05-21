import React from "react";
import "./app.css";
import { BrowserRouter, Routes, Route } from "react-router-dom";



import Header from "./componnets/Header.jsx";
import NavBar from "./componnets/NavBar.jsx";
import AboutPage from "./Pages/FooterPage.jsx";
import Home from "./Pages/Home.jsx";
import SignInPage from "./Pages/SignInPage.jsx";
import SignUpPage from "./Pages/SignUpPage.jsx";
import FooterPage from "./Pages/FooterPage.jsx";




const App = () => {
  return (
    <BrowserRouter>
      {/* Header & NavBar should be outside <Routes> */}
      <header>
        <Header />
        <NavBar />
      </header>

      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/sign-in" element={<SignInPage />} />
        <Route path="/sign-up" element={<SignUpPage />} />
        <Route path="/about" element={<AboutPage />} />
        {/* Add more routes as needed */}
      </Routes>
    <FooterPage/>
    </BrowserRouter>
  );
};

export default App;
