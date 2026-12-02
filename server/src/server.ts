import "dotenv/config";

import app from "./app";
import { connectDatabase } from "./config/database";
import { startDeadlineReminderJob } from "./modules/notifications/notification.service";

const PORT = Number(process.env.PORT) || 5000;

const startServer = async (): Promise<void> => {
  try {
    await connectDatabase();

    startDeadlineReminderJob();

    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
      console.log(`Health check: http://localhost:${PORT}/api/health`);
    });
  } catch (error) {
    console.error("Failed to start server:", error);
    process.exit(1);
  }
};

startServer();