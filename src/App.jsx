import React, { useEffect } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { Provider, useDispatch } from "react-redux";
import { ToastContainer } from "react-toastify";
import store from "./store/store.js";
import { getUserData } from "./store/features/user/userSlice";
import "./app.css";

// Lazy load components for better performance
const Header = React.lazy(() => import("./componnets/Header.jsx"));
const NavBar = React.lazy(() => import("./componnets/NavBar.jsx"));
const Home = React.lazy(() => import("./Pages/Home.jsx"));
const SignInPage = React.lazy(() => import("./Pages/SignInPage.jsx"));
const SignUpPage = React.lazy(() => import("./Pages/SignUpPage.jsx"));
const FooterPage = React.lazy(() => import("./Pages/FooterPage.jsx"));
const ForgotPass = React.lazy(() => import("./Pages/ForgotPass.jsx"));
const OtpVerifyPage = React.lazy(() => import("./Pages/OtpVerifyPage.jsx"));
const UserProfile = React.lazy(() => import("./Pages/UserProfile.jsx"));

// Route configuration
const routes = [
  { path: "/", element: <Home /> },
  { path: "/profile", element: <UserProfile /> },
  { path: "/sign-in", element: <SignInPage /> },
  { path: "/sign-up", element: <SignUpPage /> },
  { path: "/otp-verify/:email", element: <OtpVerifyPage /> },
  { path: "/forgot-password", element: <ForgotPass /> },
  { path: "/about", element: <FooterPage /> }
];

const Loading = ({ message = 'Loading...' }) => {
  return (
    <div className="fixed inset-0 flex flex-col items-center justify-center min-h-screen bg-white/90 backdrop-blur-sm z-50">
      <div className="w-16 h-16 border-4 border-gray-200 border-t-blue-500 rounded-full animate-spin"></div>
      <p className="mt-4 text-lg font-medium text-gray-700">{message}</p>
    </div>
  );
};

const MainApp = () => {
  const dispatch = useDispatch();
  
  useEffect(() => {
    dispatch(getUserData());
  }, [dispatch]);

  return (
    <React.Suspense fallback={<Loading>Loading...</Loading>}>
      <header>
        <Header />
        <NavBar />
      </header>
      <ToastContainer 
        position="top-right" 
        theme="dark" 
        limit={3}
        autoClose={3000}
      />
      
      <Routes>
        {routes.map(({ path, element }) => (
          <Route key={path} path={path} element={element} />
        ))}
      </Routes>
      <FooterPage />
    </React.Suspense>
  );
};

const App = () => (
  <Provider store={store}>
    <BrowserRouter>
      <MainApp />
    </BrowserRouter>
  </Provider>
);

export default App;
