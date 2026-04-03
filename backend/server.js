import dotenv from "dotenv";
import app from "./src/app.js";
import connectDatabase from "./src/config/db.js";
import seedDemoUser from "./src/utils/seedDemoUser.js";

dotenv.config();

const port = process.env.PORT || 5000;

const startServer = async () => {
  await connectDatabase();
  await seedDemoUser();

  app.listen(port, () => {
    console.log(`Backend listening on port ${port}`);
  });
};

startServer().catch((error) => {
  console.error("Failed to start server", error);
  process.exit(1);
});
