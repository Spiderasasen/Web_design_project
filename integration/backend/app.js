import express from "express";
import cors from "cors";
import {createAccount, getAllAccounts} from "./services/accountServices.js";
import {apiCreateAccount, apiDeleteAccount, apiGetAllAccounts, apiGetLanguages,
    apiGetOneAccount, apiGetRepositories, apiUpdateAccount, apiSaveRepository} from "./controller/accountController.js";

//only creating the example account when there is no saved account file
if(getAllAccounts().length === 0){
    createAccount("bob", "bobWasHere", ["learning_C#", "Company_dataset", "backend_with_datasets"],
        {sql: 50, python: 20, go: 15, "C#": 15});
}

const app = express();
const port = Number(process.env.PORT || 9004);
app.use(cors({origin: function(origin, callback){
    const local = origin && /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);
    const chronos = origin === "http://chronos.cs.elon.edu" || origin === "https://chronos.cs.elon.edu";
    callback(null, !origin || !!local || chronos || origin === process.env.FRONTEND_ORIGIN);
}}));
app.use(express.json({limit: "100kb"}));

const routes = express.Router();
routes.post("/account", apiCreateAccount);
routes.get("/account/:accountId", apiGetOneAccount);
routes.put("/account/:accountId", apiUpdateAccount);
routes.get("/account/:accountId/languages", apiGetLanguages);
routes.get("/account/:accountId/repositories", apiGetRepositories);
routes.post("/account/:accountId/repositories", apiSaveRepository);
routes.put("/account/:accountId/repositories/:repositoryId", apiSaveRepository);
routes.get("/accounts", apiGetAllAccounts);
routes.delete("/account/:accountId", apiDeleteAccount);

//working whether the Chronos proxy removes its prefix or keeps it
app.use("/ddiaz11/api", routes);
app.use("/", routes);

if(process.env.FRONTEND_DIR){
    app.use("/data", (req, res) => res.sendStatus(404));
    app.use("/integration", (req, res) => res.sendStatus(404));
    app.use(express.static(process.env.FRONTEND_DIR, {dotfiles: "deny"}));
}
app.use((req, res) => res.status(404).json({error: "That address was not found."}));
app.use((err, req, res, next) => {
    console.error("Request failed:", err.message);
    res.status(err.status || 500).json({error: "The server could not complete the request."});
});
app.listen(port, () => console.log("Server starting at http://localhost:" + port))
    .on("error", error => console.error(error.message));
