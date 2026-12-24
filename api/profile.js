const { PROFILE_SUMMARY } = require("../profile");

module.exports = async (req, res) => {
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  return res.status(200).json(PROFILE_SUMMARY);
};
