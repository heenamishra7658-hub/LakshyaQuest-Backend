const express = require("express");
const { registerUser, loginUser, logoutUser } = require("../controllers/user.controller");
const { protect } = require("../middlewares/auth.middleware");

const router = express.Router();

router.post("/register", registerUser);
router.post("/login", loginUser);
router.post("/logout", logoutUser); // Ye add kiya


router.get("/profile", protect, (req, res) => {
  res.status(200).json({ message: "You have access!", userId: req.user.id });
});


module.exports = router;