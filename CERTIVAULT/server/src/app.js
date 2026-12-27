const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const { clientUrl } = require('./config');

const app = express();
app.use(helmet());
app.use(cors({ origin: clientUrl }));
app.use(express.json());

app.use('/api/auth', require('./auth').router);
app.use('/api/certificates', require('./certificates'));

app.use((err, req, res, next) => {
  const status = err.name === 'MulterError' ? 400 : err.status || 500;
  if (status === 500) console.error(err);
  res.status(status).json({ message: status === 500 ? 'Server error' : err.message });
});

module.exports = app;
