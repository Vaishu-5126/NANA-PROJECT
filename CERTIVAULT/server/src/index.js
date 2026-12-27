const mongoose = require('mongoose');
const { port, mongoUri } = require('./config');
const app = require('./app');

mongoose
  .connect(mongoUri)
  .then(() => app.listen(port, () => console.log(`API running on http://localhost:${port}`)))
  .catch((err) => {
    console.error('Could not connect to MongoDB:', err.message);
    process.exit(1);
  });
