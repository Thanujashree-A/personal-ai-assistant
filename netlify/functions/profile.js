const { PROFILE_SUMMARY } = require("../../profile");

exports.handler = async () => ({
  statusCode: 200,
  headers: {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
  },
  body: JSON.stringify(PROFILE_SUMMARY),
});
