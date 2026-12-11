// Keep this as a direct `process.env.REACT_APP_API_URL` reference so webpack
// DefinePlugin can inline it at build time (optional chaining breaks that).
const API_BASE = process.env.REACT_APP_API_URL || "http://localhost:3007";

export default API_BASE;
