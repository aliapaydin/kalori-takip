import React from 'react';
import { NavLink } from 'react-router-dom';
import { Home, Plus, Activity, BarChart2, User } from 'lucide-react';

const BottomNav = () => (
  <nav className="bottom-nav">
    <NavLink to="/" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`} end>
      <Home size={22} />
      <span>Ana Sayfa</span>
    </NavLink>

    <NavLink to="/add-exercise" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
      <Activity size={22} />
      <span>Egzersiz</span>
    </NavLink>

    <NavLink to="/add-food" className={({ isActive }) => `nav-item nav-item-center ${isActive ? 'active' : ''}`}>
      <Plus size={26} strokeWidth={2.5} />
    </NavLink>

    <NavLink to="/analytics" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
      <BarChart2 size={22} />
      <span>Analiz</span>
    </NavLink>

    <NavLink to="/profile" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
      <User size={22} />
      <span>Profil</span>
    </NavLink>
  </nav>
);

export default BottomNav;
