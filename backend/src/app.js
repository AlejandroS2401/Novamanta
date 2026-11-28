const express = require('express');
const cors = require('cors');
const routes = require('./routers');

const app = express();
app.use(cors({ origin: (process.env.FRONTEND_URL || 'http://localhost:3000').split(',') }));
app.use(express.json());
app.use('/api', routes);

app.use((_req, res) => res.status(404).json({ error: 'Ruta no encontrada' }));
app.use((err, _req, res, _next) => {
  if (err.status) return res.status(err.status).json({ error: err.message, detalle: err.detalle });
  console.error(err);
  res.status(500).json({ error: 'Error interno del servidor' });
});

module.exports = app;
