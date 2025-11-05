// src/setupProxy.js
const { createProxyMiddleware } = require("http-proxy-middleware");

module.exports = function (app) {
  console.log("Proxy ORS key read:", !!process.env.REACT_APP_ORS_KEY); // should print true in terminal
  app.use(
    "/api/ors",
    createProxyMiddleware({
      target: "https://api.openrouteservice.org",
      changeOrigin: true,
      pathRewrite: { "^/api/ors": "" },
      onProxyReq: (proxyReq) => {
        const key = process.env.REACT_APP_ORS_KEY || process.env.ORS_KEY;
        if (key) proxyReq.setHeader("Authorization", key);
      },
    })
  );
};
