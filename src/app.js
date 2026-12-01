const path = require('path');
const express = require('express');
const routes = require('./routes');

const app = express();

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Servir archivos HTML, CSS y JavaScript
app.use(express.static(path.join(__dirname, '..', 'public')));

// Rutas de la API
app.use('/solperu', routes);

module.exports = app;