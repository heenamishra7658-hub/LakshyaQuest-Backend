const { ClerkExpressRequireAuth } = require('@clerk/clerk-sdk-node');

const protect = [
  ClerkExpressRequireAuth(),
  (req, res, next) => {
    req.user = { id: req.auth.userId };
    next();
  }
];

module.exports = { protect };