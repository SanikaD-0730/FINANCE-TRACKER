import React from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App.jsx'; // This is the main application component
import './index.css'; 

// Get the root element (defined in index.html)
const container = document.getElementById('root');
const root = createRoot(container);

// Render the application, wrapping App with the BrowserRouter for routing
root.render(
  <React.StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </React.StrictMode>
);
