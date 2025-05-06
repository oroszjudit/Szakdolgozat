import React from 'react';


const meow = new Audio('/meow.mp3');
const soundEnabled = localStorage.getItem('soundOn') === 'true';
if (soundEnabled) {
  meow.play();
}

const Timer = () => {
  return (
    <div>
      <h1>Welcome to the Timer Page</h1>
    </div>
  );
}

export default Timer;
