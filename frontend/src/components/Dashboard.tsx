import React from 'react';
import { Link } from 'react-router-dom';
import './Dashboard.css';

const Dashboard: React.FC = () => {
  return (
    <div className="dashboard">
      <header className="dashboard-header">
        <h1>Sistema de Seguimiento de Talento</h1>
        <p>Dashboard del Reclutador</p>
      </header>

      <main className="dashboard-main">
        <div className="dashboard-actions">
          <Link to="/add-candidate" className="add-candidate-button">
            <span className="button-icon">+</span>
            <span className="button-text">Añadir Nuevo Candidato</span>
          </Link>
        </div>

        <div className="dashboard-info">
          <p>Bienvenido al sistema de gestión de candidatos.</p>
          <p>Utiliza el botón superior para añadir un nuevo candidato al sistema.</p>
        </div>
      </main>
    </div>
  );
};

export default Dashboard;
