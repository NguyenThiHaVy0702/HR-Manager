const isProduction = import.meta.env.PROD;

const devAppUrl = import.meta.env.VITE_APP_URL || "http://localhost";
const devServerPort = import.meta.env.VITE_SERVER_PORT || "3000";
const devUrl = `${devAppUrl}:${devServerPort}`;

export const BASE_URL = isProduction
  ? import.meta.env.VITE_BASE_URL
  : devUrl;

export default BASE_URL;
