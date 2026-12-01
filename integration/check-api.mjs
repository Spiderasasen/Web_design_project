import assert from "node:assert/strict";
import {spawn} from "node:child_process";
import {fileURLToPath} from "node:url";
const frontend = fileURLToPath(new URL("../", import.meta.url));
const backendDirectory = process.env.BACKEND_TEST_DIR || "C:/Users/spide/Documents/computer science/html/webdev_backend_project";
const serverArgs = [backendDirectory + "/app.js"];
const server = spawn(process.execPath, serverArgs, {
    cwd: frontend, env: {...process.env, PORT: "19005", FRONTEND_DIR: frontend}, stdio: ["ignore", "pipe", "pipe"]
});
process.on("exit", () => server.kill());
await new Promise((resolve, reject) => {
    const timeout = setTimeout(() => reject(new Error("Test server did not start")), 10000);
    server.once("error", reject);
    server.once("exit", code => reject(new Error("Test server exited: " + code)));
    server.stdout.on("data", output => {
        if(output.toString().includes("Server starting")){
            clearTimeout(timeout);
            resolve();
        }
    });
});
try {
const base = process.env.API_TEST_URL || "http://127.0.0.1:19005";
let passed = 0;
async function request(path, method = "GET", body, token){
    const response = await fetch(base + path, {
        method, headers: {"Content-Type": "application/json", ...(token ? {Authorization: "Bearer " + token} : {})},
        body: body === undefined ? undefined : JSON.stringify(body)
    });
    return {status: response.status, data: response.status === 204 ? null : await response.json()};
}
function equal(actual, expected){assert.deepEqual(actual,expected);passed++;}
function publicOnly(account){equal("accountPassword" in account,false);}
equal((await request("/session")).status,401);
equal((await request("/accounts")).status,401);
equal((await request("/login","POST",{accountUsername:"bob",accountPassword:"wrong"})).status,401);
const login = await request("/login","POST",{accountUsername:"Bob",accountPassword:"bobWasHere"});
equal(login.status,200);publicOnly(login.data.account);
const token = login.data.token;
const id = login.data.account.accountId;
equal((await request("/session","GET",undefined,token)).data.accountUsername,"bob");
equal((await request(`/account/${id}/languages`,"GET",undefined,token)).data,{sql:50,python:20,go:15,"C#":15});
equal((await request(`/account/${id}/repositories`,"GET",undefined,token)).data.length,3);
equal((await request(`/account/${id}`,"GET",undefined,"fake-token")).status,401);
const newUser = "integration-" + Date.now();
const details = {accountUsername:newUser,accountPassword:"test-password-only"};
const created = await request("/account","POST",details);
equal(created.status,201);publicOnly(created.data);
equal(created.data.accountRepositories,[]);equal(created.data.accountLanguages,{});
equal((await request("/account","POST",details)).status,409);
equal((await request("/account","POST",{accountUsername:"bad",accountPassword:"tiny"})).status,400);
const other = await request("/login","POST",details);
equal(other.status,200);
const otherId = other.data.account.accountId;
const otherToken = other.data.token;
equal((await request(`/account/${otherId}`,"GET",undefined,token)).status,403);
equal((await request(`/account/${id}`,"GET",undefined,otherToken)).status,403);
const updated = await request(`/account/${otherId}`,"PUT",{...details,accountRepositories:["my-project"],accountLanguages:{Python:100}},otherToken);
equal(updated.status,200);equal(updated.data.accountRepositories,["my-project"]);publicOnly(updated.data);
equal((await request("/session","GET",undefined,otherToken)).data.accountLanguages,{Python:100});
equal((await request(`/account/${otherId}`,"PUT",{...details,accountLanguages:{Python:-2}},otherToken)).status,400);
const list = await request("/accounts","GET",undefined,otherToken);
equal(list.data.length,1);publicOnly(list.data[0]);
equal((await request(`/account/${otherId}`,"DELETE",undefined,otherToken)).status,204);
equal((await request("/session","GET",undefined,otherToken)).status,401);
const afterDelete = await request("/account","POST",{accountUsername:newUser+"-next",accountPassword:"test-password-only"});
equal(afterDelete.status,201);assert(afterDelete.data.accountId>otherId);passed++;
const cleanupLogin = await request("/login","POST",{accountUsername:newUser+"-next",accountPassword:"test-password-only"});
await request(`/account/${afterDelete.data.accountId}`,"DELETE",undefined,cleanupLogin.data.token);
equal((await request("/logout","POST",undefined,token)).status,204);
equal((await request("/session","GET",undefined,token)).status,401);
const preflight=await fetch(base+"/login",{method:"OPTIONS",headers:{Origin:"http://localhost:8000","Access-Control-Request-Method":"POST","Access-Control-Request-Headers":"content-type,authorization"}});
equal(preflight.headers.get("access-control-allow-origin"),"http://localhost:8000");
const page=await fetch(base+"/index.html");equal(page.status,200);
equal((await fetch(base+"/scripts/api.js")).status,200);
equal((await fetch(base+"/data/accounts.json")).status,404);
equal((await fetch(base+"/integration/backend/app.js")).status,404);
console.log(`Passed ${passed} assertions against the running backend, including login, account isolation, CRUD, logout, CORS, and static files.`);

} finally { server.kill(); }
