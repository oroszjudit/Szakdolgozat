import { Link, useNavigate } from "react-router-dom";
import { useState, useRef, useEffect } from "react";
import { gsap } from "gsap";
import "../Home.css";
import backgroundImage from "../assets/cat-background.png";

const Home = () => {
  const navigate = useNavigate();
  const [startZoom, setStartZoom] = useState(false);
  const contentRef = useRef(null);
  const tacRef = useRef(null);

  const handleZoomClick = () => {
    setStartZoom(true);
  };

  useEffect(() => {
    if (startZoom && contentRef.current && tacRef.current) {
      const tacRect = tacRef.current.getBoundingClientRect();
      const contentRect = contentRef.current.getBoundingClientRect();

      const originX = ((tacRect.left + tacRect.width / 2) - contentRect.left) / contentRect.width * 100;
      const originY = ((tacRect.top + tacRect.height / 2) - contentRect.top) / contentRect.height * 100;

      gsap.to(contentRef.current, {
        scale: 1200,
        transformOrigin: `${originX}% ${originY}%`,
        duration: 1.8,
        ease: "power3.inOut",
        onComplete: () => navigate("/register"),
      });
    }
  }, [startZoom]);

  return (
    <div
      className="home d-flex align-items-center justify-content-center text-center text-white"
      style={{ backgroundImage: `url(${backgroundImage})`, backgroundSize: "cover", backgroundPosition: "center" }}
    >
      <div className="overlay p-5">
        <div className="container content-inner" ref={contentRef}>
          <h1 className="custom-title tick-text display-3 fw-bold">
            TICK-
            <span className="zoom-target d-inline-block position-relative" ref={tacRef}>
              TAC
            </span>
            K!
          </h1>
          <p className="lead fst-italic mt-3 mb-4 custom-text">
            A sportcsarnok kis lakója megunta, hogy távolról kell figyelnie az okosodó hallgatókat. <br />
            Gyere, segíts neki behozni a lemaradást!
          </p>
          <button onClick={handleZoomClick} className="mirror-button btn btn-lg">
            HADD LÁSSAM!
          </button>
          <div className="mt-4">
            <span>Ismeritek már egymást? </span>
            <Link to="/login" className="login-link">Ugorj be hozzá!</Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Home;
