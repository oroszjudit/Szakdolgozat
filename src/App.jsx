import { BrowserRouter as Router, Routes, Route, Link } from 'react-router-dom';
import Home from './components/Home.jsx';
import About from './components/About.jsx';
import Cat from './components/Cat.jsx';
import Statistics from './components/Statistics.jsx';
import Timer from './components/Timer.jsx';
import Profile from './components/Profile.jsx';
import './App.css';

function App() {
  return (
    <Router>
      <nav className="navbar navbar-expand-lg navbar-dark fixed-top custom-navbar">
  <div className="container">
    <ul className="navbar-nav d-flex justify-content-between flex-grow-1">
      <li className="nav-item">
        <Link className="nav-link" to="/">Home</Link>
      </li>
      <li className="nav-item">
        <Link className="nav-link" to="/timer">Időzítő</Link>
      </li>
      <li className="nav-item">
        <Link className="nav-link" to="/cat">Kisállat</Link>
      </li>
      <li className="nav-item">
        <Link className="nav-link" to="/statistics">Statisztikák</Link>
      </li>
      <li className="nav-item">
        <Link className="nav-link" to="/profile">Profil</Link>
      </li>
      <li className="nav-item">
        <Link className="nav-link" to="/about">Rólunk</Link>
      </li>
    </ul>
  </div>
</nav>


      <div className="main-content">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/about" element={<About />} />
          <Route path="/cat" element={<Cat />} />
          <Route path="/statistics" element={<Statistics />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/timer" element={<Timer />} />
        </Routes>
      </div>
    </Router>
  );
}

export default App;
