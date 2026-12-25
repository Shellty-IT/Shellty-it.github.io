const path = require("node:path");

module.exports = (routePath) => `/og/${path.posix.basename(routePath)}.jpg`;
