import express from "express";
import cors from "cors";
import {createAccount} from "./services/accountServices.js";
import {apiCreateAccount, apiDeleteAccount, apiGetAllAccounts, apiGetLanguages,
    apiGetOneAccount, apiGetRepositories, apiUpdateAccount, apiLogin, apiLogout,
    requireAccount} from "./controller/accountController.js";

createAccount("bob", "bobWasHere", ["learning_C#", "Company_dataset", "backend_with_datasets"],
    {sql: 50, python: 20, go: 15, "C#": 15});

const app = express();
const port = Number(process.env.PORT || 9004);
app.use(cors({origin: function(origin, callback){
    const local = origin && /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);
    callback(null, !origin || !!local || origin === process.env.FRONTEND_ORIGIN);
}}));
app.use(express.json({limit: "100kb"}));

app.post("/login", apiLogin);
app.post("/logout", requireAccount, apiLogout);
app.get("/session", requireAccount, apiGetOneAccount);
app.post("/account", apiCreateAccount);
app.get("/account/:accountId", requireAccount, apiGetOneAccount);
app.put("/account/:accountId", requireAccount, apiUpdateAccount);
app.get("/account/:accountId/languages", requireAccount, apiGetLanguages);
app.get("/account/:accountId/repositories", requireAccount, apiGetRepositories);
app.get("/accounts", requireAccount, apiGetAllAccounts);
app.delete("/account/:accountId", requireAccount, apiDeleteAccount);

//optional: serve the frontend from the same address as the backend
if(process.env.FRONTEND_DIR){
    app.use("/data", (req, res) => res.sendStatus(404));
    app.use("/integration", (req, res) => res.sendStatus(404));
    app.use(express.static(process.env.FRONTEND_DIR, {dotfiles: "deny"}));
}
app.use((req, res) => res.status(404).json({error: "That address was not found."}));
app.use((err, req, res, next) => {
    if(err instanceof SyntaxError){
        return res.status(400).json({error: "The request body must be valid JSON."});
    }
    console.error("Request failed:", err.message);
    res.status(err.status || 500).json({error: "The server could not complete the request."});
});

app.listen(port, () => console.log("Server starting at http://localhost:" + port))
    .on("error", error => console.error(error.message));
