import { Link } from "react-router-dom";
import "../Home.css";
import backgroundImage from "../assets/cat-background.png";

const Home = () => {
  return (
    <div
      className="home d-flex align-items-center justify-content-center text-center text-white"
      style={{ backgroundImage: `url(${backgroundImage})` }}
    >
      <div className="overlay p-5">
        <div className="container">
        <h1 className="fw-bold custom-title">Tick-<span className="highlight">tac</span><span className="tick-k">k!</span></h1>
        <p className="lead fst-italic mt-3 mb-4 custom-text">
            A sportcsarnok kis lakója megunta, hogy távolról kell figyelnie az okosodó hallgatókat. <br />
            Gyere, segíts neki behozni a lemaradást!
          </p>
          <Link to="/cat" className="btn btn-dark btn-lg me-3">Hadd lássam őt!</Link>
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
