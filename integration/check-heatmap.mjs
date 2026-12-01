import assert from "node:assert/strict";
import {spawn} from "node:child_process";
import {createRequire} from "node:module";
import {fileURLToPath} from "node:url";
import {existsSync,unlinkSync} from "node:fs";
const require=createRequire(import.meta.url);
const {chromium}=require("C:/Users/spide/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright");
const frontend=fileURLToPath(new URL("../",import.meta.url));
const file=frontend+"integration/heatmap-test-"+Date.now()+".json";
const base="http://127.0.0.1:19008";
const server=spawn(process.execPath,["C:/Users/spide/Documents/computer science/html/webdev_backend_project/app.js"],{
 cwd:frontend,env:{...process.env,PORT:"19008",FRONTEND_DIR:frontend,ACCOUNT_FILE:file},stdio:["ignore","pipe","pipe"]
});
process.on("exit",()=>server.kill());
let browser;
try{
 await new Promise((resolve,reject)=>{
  const timer=setTimeout(()=>reject(new Error("Server did not start")),10000);
  server.once("error",reject);
  server.stdout.on("data",data=>{if(data.toString().includes("Server starting")){clearTimeout(timer);resolve()}});
 });
 browser=await chromium.launch({executablePath:"C:/Program Files/Google/Chrome/Application/chrome.exe",headless:true});
 const context=await browser.newContext({viewport:{width:1360,height:1000}});
 await context.route("**/scripts/api-config.js",route=>route.fulfill({contentType:"application/javascript",body:'window.CODEFOLIO_API_URL="'+base+'";'}));
 const page=await context.newPage();const errors=[];
 page.on("pageerror",err=>errors.push(err.message));
 await page.goto(base+"/heatmap.html");
 assert.equal(await page.locator("#activity-view").inputValue(),"example");
 assert(Number(await page.locator("#activity-total").textContent())>0);
 const years=await page.locator("#activity-year option").evaluateAll(options=>options.map(option=>Number(option.value)));
 for(const year of years){
  await page.locator("#activity-year").selectOption(String(year));
  const days=(Date.UTC(year+1,0,1)-Date.UTC(year,0,1))/86400000;
  assert.equal(await page.locator("button.heat-cell").count(),days);
  const first=await page.locator("#heatmap > *").evaluateAll(elements=>elements.findIndex(element=>element.tagName==="BUTTON"));
  assert.equal(first,new Date(Date.UTC(year,0,1)).getUTCDay());
 }
 await page.locator("#activity-view").selectOption("personal");
 assert.equal(await page.locator("#activity-total").textContent(),"0");
 await page.locator("#log-activity").click();
 assert.equal(await page.locator("#activity-year").inputValue(),String(years[0]));
 assert.equal(await page.locator("#activity-total").textContent(),"1");
 assert.equal(await page.locator("#activity-days").textContent(),"1");
 assert.equal(await page.locator("#activity-streak").textContent(),"1 day");
 await page.locator("#log-activity").click();
 assert.equal(await page.locator("#activity-total").textContent(),"2");
 const selected=page.locator('.heat-cell[aria-pressed="true"]');
 assert.equal(await selected.getAttribute("data-level"),"2");
 await selected.focus();await selected.press("ArrowUp");
 assert.equal(await page.locator('#heatmap button[tabindex="0"]').count(),1);
 assert((await page.locator("#activity-details").textContent()).includes("0 activities"));
 await page.locator("#undo-activity").click();
 assert.equal(await page.locator("#activity-total").textContent(),"1");
 await page.reload();
 assert.equal(await page.locator("#activity-view").inputValue(),"personal");
 assert.equal(await page.locator("#activity-total").textContent(),"1");
 await page.locator("#activity-view").selectOption("example");
 assert.equal(await page.locator("#undo-activity").isDisabled(),true);
 await page.locator("#log-activity").click();
 assert.equal(await page.locator("#activity-total").textContent(),"2");
 await page.evaluate(()=>{sessionStorage.setItem("accountId","1");sessionStorage.setItem("username","bob")});
 await page.reload();
 await page.waitForFunction(()=>document.querySelector(".demo-badge").textContent==="@bob");
 assert.equal(await page.locator("#activity-total").textContent(),"0");
 await page.locator("#log-activity").click();
 assert.equal(await page.locator("#activity-total").textContent(),"1");
 await page.reload();assert.equal(await page.locator("#activity-total").textContent(),"1");
 await page.locator("#undo-activity").click();
 assert.equal(await page.locator("#activity-total").textContent(),"0");
 assert.equal(await page.locator("#undo-activity").isDisabled(),true);
 //checking streaks and values against a known saved calendar
 const previous=years[0]-1;
 await page.evaluate(year=>{
  const key=Object.keys(localStorage).find(key=>key.endsWith(":account-1"));
  localStorage.setItem(key,JSON.stringify({[year+"-01-01"]:1,[year+"-01-02"]:2,[year+"-01-03"]:7,[year+"-01-05"]:1}));
 },previous);
 await page.locator("#activity-year").selectOption(String(previous));
 assert.equal(await page.locator("#activity-total").textContent(),"11");
 assert.equal(await page.locator("#activity-days").textContent(),"4");
 assert.equal(await page.locator("#activity-streak").textContent(),"3 days");
 assert((await page.locator("#activity-best-note").textContent()).includes("7 activities"));
 assert.equal(await page.locator('[data-date="'+previous+'-01-03"]').getAttribute("data-level"),"4");
 await page.screenshot({path:frontend+"integration/heatmap-desktop.png",fullPage:true});
 await page.setViewportSize({width:390,height:844});
 assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 await page.screenshot({path:frontend+"integration/heatmap-mobile.png",fullPage:true});
 //a storage failure must not claim that an activity was saved
 await page.evaluate(()=>{Storage.prototype.setItem=function(){throw new Error("Storage blocked")}});
 await page.locator("#log-activity").click();
 assert((await page.locator("#activity-feedback").textContent()).includes("not saved"));
 assert.deepEqual(errors,[]);
 console.log("Heatmap checks passed: calendar alignment and leap years, example/personal views, log/undo, calculated totals and streaks, keyboard selection, persistence, account isolation, storage errors, and mobile overflow. No browser script errors.");
}finally{
 if(browser)await browser.close();
 await new Promise(resolve=>{if(server.exitCode!==null)return resolve();server.once("exit",resolve);server.kill()});
 if(existsSync(file))unlinkSync(file);
 if(existsSync(file+".tmp"))unlinkSync(file+".tmp");
}
