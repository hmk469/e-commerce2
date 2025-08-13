import React from "react";
import "./Navbar.css";

// It's a good practice to keep admin-specific assets separate if needed.
// For this example, we'll assume they are in a general assets folder.
import navlogo from "../../assets/nav-logo.svg";
import navProfile from "../../assets/nav-profile.svg";

const Navbar = () => {
  return (
    <div className="navbar">
      <div className="nav-logo">
        <img src={navlogo} alt="Shopper Logo" />
       
      </div>

      <img src={navProfile} className="nav-profile" alt="Admin Profile" />
    </div>
  );
};

export default Navbar;
