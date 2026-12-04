import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import router from './modules/auth/auth.route';
import { errorHandler } from './common/middleware/error-handler';


const app = express();

app.use(helmet());

app.use(cors({
  origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  credentials: true
}));

app.use(express.json({
  limit: '20kb'
}));
app.use('/api/auth', router);

app.get('/api/health', (_req, res) => {
  res.status(200).json({
    success: true,
    message: 'Chat API is running'
  });
});

app.use(errorHandler);

export default app;