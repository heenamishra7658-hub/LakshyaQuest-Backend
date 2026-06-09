const cors = require("cors");
require("dotenv").config();
const app = require("./src/app");
const connectDB = require("./src/config/db");

connectDB();


app.get("/", (req, res) => {
  res.send("Backend is running!");
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
