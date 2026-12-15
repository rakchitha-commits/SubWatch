require('dotenv').config();
const connectDB = require('./config/db');
const app = require('./app');

const PORT = process.env.PORT || 5000;

if (!process.env.JWT_SECRET) {
  console.error('JWT_SECRET environment variable is required. Copy .env.example to .env and set JWT_SECRET.');
  process.exit(1);
}

const startServer = async () => {
  await connectDB();
  app.listen(PORT, () => {
    console.log(`SubWatch backend running on port ${PORT}`);
  });
};

startServer();
