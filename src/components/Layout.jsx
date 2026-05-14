import React, { useContext } from 'react';
import { Outlet } from 'react-router-dom';
import { Sun, Moon } from 'lucide-react';
import { AppContext } from '../context/AppContext';
import BottomNav from './BottomNav';

const Layout = () => {
  const { theme, toggleTheme } = useContext(AppContext);

  return (
    <>
      <div className="top-bar-wrapper">
        <div className="top-bar">
          <span className="app-logo">Kalori Takip</span>
          <button className="theme-toggle" onClick={toggleTheme} aria-label="Tema değiştir">
            {theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
          </button>
        </div>
      </div>

      <main className="container">
        <Outlet />
      </main>

      <BottomNav />
    </>
  );
};

export default Layout;
