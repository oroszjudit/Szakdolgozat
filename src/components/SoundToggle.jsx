// components/SoundToggle.jsx
import { useState, useEffect } from "react";
import { FaVolumeUp, FaVolumeMute } from "react-icons/fa";
import "../SoundToggle.css"; // relatív útvonal a /src-ből

function SoundToggle() {
  const [soundEnabled, setSoundEnabled] = useState(true);

  useEffect(() => {
    const saved = localStorage.getItem("soundEnabled");
    if (saved !== null) setSoundEnabled(saved === "true");
  }, []);

  useEffect(() => {
    localStorage.setItem("soundEnabled", soundEnabled);
  }, [soundEnabled]);

  const toggleSound = () => setSoundEnabled(prev => !prev);

  return (
    <button
      onClick={toggleSound}
      className={`sound-toggle ${!soundEnabled ? "muted" : ""}`}
      title={soundEnabled ? "Hang bekapcsolva" : "Hang kikapcsolva"}
    >
      {soundEnabled ? <FaVolumeUp /> : <FaVolumeMute />}
    </button>
  );
}

export default SoundToggle;
