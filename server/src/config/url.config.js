import dotenv from "dotenv";

dotenv.config();

const isProduction = process.env.NODE_ENV === "production";

const devAppUrl = process.env.APP_URL || "localhost";
const devClientPort = process.env.CLIENT_PORT || "5173";
const devUrl = devAppUrl.startsWith("http")
  ? `${devAppUrl}:${devClientPort}`
  : `http://${devAppUrl}:${devClientPort}`;

export const BASE_URL = isProduction ? process.env.BASE_URL : devUrl;

export default BASE_URL;
