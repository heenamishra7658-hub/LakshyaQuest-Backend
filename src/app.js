const express = require("express");
const cors = require("cors");
const cookieParser = require("cookie-parser");
const app = express();
const questionRoutes = require("./routes/question.routes");
const testRoutes = require("./routes/test.routes");
const studyPlanRoutes = require("./routes/studyPlan.routes");
const syllabusRoutes = require("./routes/syllabus.routes");
const aiRoutes = require("./routes/ai.routes");
const interviewRoutes = require("./routes/interview.routes");
const settingsRoutes = require("./routes/settings.routes");

app.use(express.json());
app.use(cors({ origin: "*", credentials: true })); // Allow all origins
app.use(cookieParser());

const userRoutes = require("./routes/user.routes");
//question route
app.use("/api/questions", questionRoutes);
//user route
app.use("/api/users", userRoutes);
//question route
app.use("/api/test", testRoutes);
//studyPlan route
app.use("/api/study-plan", studyPlanRoutes);
//syllabus route
app.use("/api/syllabus", syllabusRoutes);
//ai route
app.use("/api/ai", aiRoutes); //interview route
app.use("/api/interview", interviewRoutes);
//settings route
app.use("/api/settings", settingsRoutes);
module.exports = app;
