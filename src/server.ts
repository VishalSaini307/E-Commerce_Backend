import app from './app';
import connectDatabase from './config/dbConnection';
import env from './config/env';

let server: ReturnType<typeof app.listen> | undefined;

const shutdown = (signal: NodeJS.Signals) => {
  console.log(`${signal} received. Shutting down gracefully.`);

  if (server) {
    server.close(() => {
      process.exit(0);
    });
    return;
  }

  process.exit(0);
};

const startServer = async (): Promise<void> => {
  try {
    await connectDatabase();

    server = app.listen(env.PORT, () => {
      console.log(`Server running on port ${env.PORT}`);
    });
  } catch (error) {
    console.error('Unable to start server:', error);
    process.exit(1);
  }
};

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
process.on('unhandledRejection', (reason) => {
  console.error('Unhandled rejection:', reason);
});

void startServer();
