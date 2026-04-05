require("dotenv").config();
const app = require("./app");
const { initializeDatabase } = require("./config/database");

const PORT = process.env.PORT || 5500;

initializeDatabase();

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
