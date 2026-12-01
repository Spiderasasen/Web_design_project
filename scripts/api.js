//when hosting the API elsewhere, put its address in api-config.js
const apiAddress = window.CODEFOLIO_API_URL === undefined ?
    (window.location.port === "9004" ? "" : "http://localhost:9004") : window.CODEFOLIO_API_URL;

async function callingBackend(path, method = "GET", body){
    //a plain GET does not need a content type or login token
    const headers = {};
    if(body !== undefined){
        headers["Content-Type"] = "application/json";
    }
    let response;
    try{
        response = await fetch(apiAddress + path, {
            method: method,
            headers: headers,
            body: body === undefined ? undefined : JSON.stringify(body)
        });
    }
    catch(err){
        throw new Error("Could not connect to the backend. Check that it is running and that the API address is correct.");
    }
    if(response.status === 204){
        return null;
    }
    let result;
    try{
        result = await response.json();
    }
    catch(err){
        const error = new Error("The server returned " + response.status + " instead of account JSON. Check the account ID and API address.");
        error.status = response.status;
        throw error;
    }
    if(!response.ok){
        const error = new Error(result.error || "The request did not work.");
        error.status = response.status;
        throw error;
    }
    return result;
}

function savingAccount(account){
    sessionStorage.setItem("accountId", String(account.accountId));
    sessionStorage.setItem("username", account.accountUsername);
    //keeping the array format used by the existing language functions
    sessionStorage.setItem("language", JSON.stringify([account.accountLanguages]));
    sessionStorage.setItem("repository", JSON.stringify(account.accountRepositories));
}

function clearingAccount(){
    for(const key of ["token", "accountId", "username", "language", "repository"]){
        sessionStorage.removeItem(key);
    }
}

async function loadingAccount(){
    const accountId = sessionStorage.getItem("accountId");
    if(!accountId){
        clearingAccount();
        return null;
    }
    try{
        const account = await callingBackend("/account/" + encodeURIComponent(accountId));
        savingAccount(account);
        return account;
    }
    catch(err){
        if(err.status === 404){
            clearingAccount();
            throw new Error("That account was not found. Open another account.");
        }
        throw err;
    }
}

//older Chronos backends update repositories through the existing account PUT route
async function savingRepositoryRequest(repositoryId, details){
    const accountId = sessionStorage.getItem("accountId");
    if(!accountId){
        throw new Error("Please log in again before adding a repository.");
    }
    const accountPath = "/account/" + encodeURIComponent(accountId);
    let path = accountPath + "/repositories";
    if(repositoryId) path += "/" + repositoryId;
    try{
        return await callingBackend(path, repositoryId ? "PUT" : "POST", details);
    }
    catch(err){
        if(err.status !== 404) throw err;
    }

    //first checking that the account exists, rather than hiding a missing account
    let account;
    try{
        account = await callingBackend(accountPath);
    }
    catch(err){
        if(err.status === 404){
            throw new Error("Your account was not found. Please log out and log in again.");
        }
        throw err;
    }
    const repositories = [];
    let nextId = 1;
    for(const saved of account.accountRepositories){
        if(typeof saved === "object" && saved.repositoryId >= nextId) nextId = saved.repositoryId + 1;
    }
    for(const saved of account.accountRepositories){
        if(typeof saved === "string"){
            repositories.push({repositoryId: nextId++, name: saved, description: "", languages: []});
        }
        else{
            repositories.push({...saved, repositoryId: saved.repositoryId || nextId++, languages: saved.languages || []});
        }
    }
    let repository = repositoryId ? repositories.find(item => item.repositoryId === repositoryId) : null;
    if(repositoryId && !repository){
        throw new Error("That repository was not found. Refresh the page and try again.");
    }
    if(repositories.some(item => item.repositoryId !== repositoryId && item.name.toLowerCase() === details.name.toLowerCase())){
        throw new Error("A repository with that name already exists.");
    }
    if(!repository){
        repository = {repositoryId: nextId++};
        repositories.push(repository);
    }
    repository.name = details.name;
    repository.description = details.description;
    repository.languages = [];
    for(const language of details.languages){
        let name = language;
        for(const saved of repositories){
            const existing = saved.languages.find(item => item.toLowerCase() === name.toLowerCase());
            if(existing) name = existing;
        }
        if(!repository.languages.some(item => item.toLowerCase() === name.toLowerCase())) repository.languages.push(name);
    }
    const counts = Object.create(null);
    let total = 0;
    for(const saved of repositories){
        for(const language of saved.languages){
            counts[language] = (counts[language] || 0) + 1;
            total++;
        }
    }
    const languages = Object.create(null);
    for(const language of Object.keys(counts)) languages[language] = Math.round(counts[language] / total * 1000) / 10;

    //keeping the other account fields unchanged for the original update controller
    const body = {
        accountUsername: account.accountUsername,
        accountRepositories: repositories,
        accountLanguages: languages
    };
    if(account.accountPassword !== undefined) body.accountPassword = account.accountPassword;
    try{
        return await callingBackend(accountPath, "PUT", body);
    }
    catch(err){
        if(err.status === 404 || err.status === 405){
            throw new Error("Chronos could not find the account update route. Upload the backend app and controller files, then restart Node.");
        }
        throw err;
    }
}
