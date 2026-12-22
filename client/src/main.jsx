import React from 'react';
import {createRoot} from 'react-dom/client';
import App from './App';
import './styles/global.css';
import './styles/navigation.css';
import './styles/products.css';
import './styles/forms.css';
import './styles/responsive.css';
createRoot(document.getElementById('root')).render(<App/>);
