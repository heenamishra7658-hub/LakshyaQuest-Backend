const mongoose = require("mongoose");

const studyPlanSchema = new mongoose.Schema({
user: { 
  type: String, 
  required: true 
},
  title: { type: String, required: true },
  plan: { type: Object, required: true } 
}, { timestamps: true });

module.exports = mongoose.model("StudyPlan", studyPlanSchema);