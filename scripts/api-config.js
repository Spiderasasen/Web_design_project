//using the Chronos API for all account requests
//matching the page protocol avoids mixed-content requests when hosted on HTTPS
const apiProtocol = window.location.protocol === "http:" ? "http:" : "https:";
window.CODEFOLIO_API_URL = apiProtocol + "//chronos.cs.elon.edu/ddiaz11/api";
