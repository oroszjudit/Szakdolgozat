import { BrowserRouter as Router, Routes, Route, NavLink } from 'react-router-dom';
import Home from './components/Home.jsx';
import About from './components/About.jsx';
import Cat from './components/Cat.jsx';
import Statistics from './components/Statistics.jsx';
import Timer from './components/Timer.jsx';
import Profile from './components/Profile.jsx';
import SoundToggle from './components/SoundToggle.jsx';
import './App.css';
import 'bootstrap/dist/css/bootstrap.min.css';
import 'bootstrap/dist/js/bootstrap.bundle.min.js';

function App() {
  return (
    <Router>
      <nav className="navbar navbar-expand-lg navbar-dark fixed-top custom-navbar">
        <div className="container">
          <NavLink className="navbar-brand oi-regular text-white" to="/">TICK-TACK</NavLink>
          <button
            className="navbar-toggler"
            type="button"
            data-bs-toggle="collapse"
            data-bs-target="#navbarNav"
            aria-controls="navbarNav"
            aria-expanded="false"
            aria-label="Toggle navigation"
          >
            <span className="navbar-toggler-icon"></span>
          </button>

          <div className="collapse navbar-collapse justify-content-end" id="navbarNav">
            <ul className="navbar-nav">
              <li className="nav-item">
                <NavLink className="nav-link" to="/" end>Home</NavLink>
              </li>
              <li className="nav-item">
                <NavLink className="nav-link" to="/timer">Időzítő</NavLink>
              </li>
              <li className="nav-item">
                <NavLink className="nav-link" to="/cat">Kisállat</NavLink>
              </li>
              <li className="nav-item">
                <NavLink className="nav-link" to="/statistics">Statisztikák</NavLink>
              </li>
              <li className="nav-item">
                <NavLink className="nav-link" to="/profile">Profil</NavLink>
              </li>
              <li className="nav-item">
                <NavLink className="nav-link" to="/about">Rólunk</NavLink>
              </li>
            </ul>
          </div>
        </div>
      </nav>

      <div className="main-content pt-5">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/about" element={<About />} />
          <Route path="/cat" element={<Cat />} />
          <Route path="/statistics" element={<Statistics />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/timer" element={<Timer />} />
        </Routes>
      </div>

      <SoundToggle />
    </Router>
  );
}

export default App;
