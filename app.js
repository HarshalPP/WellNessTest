import express, { urlencoded, json } from 'express';
import helmet from 'helmet';
import cors from 'cors';
import compression from 'compression';
import morgan from 'morgan';
import path from 'path';
import authRoutes from './src/v1/api/index.js';
import { rateLimiter } from './src/v1/api/middlewares/rateLimiter.js';



const app = express();




// CORS setup
app.use(cors({
  origin: '*',
  allowedHeaders: ['Content-Type', 'Authorization']
}));
// Compression and logging
app.use(compression());
app.use(morgan('dev'));



// Security middleware
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      scriptSrc: ["'self'"],
      imgSrc: ["'self'", "data:", "https:"],
    },
  },
}));


// Rate limiting
app.use(rateLimiter);


app.use(urlencoded({ extended: true, limit: '50mb' }));
app.use(json({ limit: '50mb' }));


// Routes //
app.use("/v1/api",authRoutes)


app.get('/', (req, res) => {
  res.status(200).json({ success: true, message: 'API is running!' });
});



app.use((err, req, res, next) => {
  res.status(500).json({ success: false, message: 'Something went wrong!' });
});

export default app;
