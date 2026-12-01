import {createAccount, getSections, getAllAccounts, deleteAccount, getOneAccount,
    updateAccount, findUsername, savingRepository} from "../services/accountServices.js";

function checkingDetails(body, creating){
    if((creating || body.accountUsername !== undefined) &&
        (typeof body.accountUsername !== "string" || !/^[A-Za-z0-9]+(-[A-Za-z0-9]+)*$/.test(body.accountUsername) || body.accountUsername.length > 39)){
        return "Enter a username using letters, numbers, and single hyphens.";
    }
    if((creating || body.accountPassword !== undefined) &&
        (typeof body.accountPassword !== "string" || body.accountPassword.length < 1 || body.accountPassword.length > 128)){
        return "Enter a password of up to 128 characters.";
    }
    //new project links are added through the repository routes
    if(body.accountRepositories !== undefined && (!Array.isArray(body.accountRepositories) ||
        !body.accountRepositories.every(name => typeof name === "string" && name.trim().length > 0))){
        return "Use the repository form to add projects and their languages.";
    }
    if(body.accountLanguages !== undefined && (!body.accountLanguages || typeof body.accountLanguages !== "object" || Array.isArray(body.accountLanguages) ||
        !Object.values(body.accountLanguages).every(amount => typeof amount === "number" && Number.isFinite(amount) && amount >= 0 && amount <= 100))){
        return "Languages must contain percentages from 0 to 100.";
    }
    return null;
}

export function apiCreateAccount(req, res){
    const body = req.body || {};
    const error = checkingDetails(body, true);
    if(error) return res.status(400).json({error: error});
    if(findUsername(body.accountUsername)) return res.status(409).json({error: "That username is already taken."});
    res.status(201).json(createAccount(body.accountUsername, body.accountPassword, body.accountRepositories, body.accountLanguages));
}

export function apiGetOneAccount(req, res){
    const account = getOneAccount(req.params.accountId);
    if(!account) return res.status(404).json({error: "No account found."});
    res.json(account);
}

export function apiGetLanguages(req, res){
    const languages = getSections(req.params.accountId, "l");
    if(languages === undefined) return res.status(404).json({error: "No account found."});
    res.json(languages);
}

export function apiGetRepositories(req, res){
    const repositories = getSections(req.params.accountId, "r");
    if(repositories === undefined) return res.status(404).json({error: "No account found."});
    res.json(repositories);
}

export function apiUpdateAccount(req, res){
    const account = getOneAccount(req.params.accountId);
    if(!account) return res.status(404).json({error: "No account found."});
    const body = req.body || {};
    const error = checkingDetails(body, false);
    if(error) return res.status(400).json({error: error});
    const existing = body.accountUsername ? findUsername(body.accountUsername) : null;
    if(existing && existing.accountId !== account.accountId) return res.status(409).json({error: "That username is already taken."});
    res.json(updateAccount(account.accountId, body.accountUsername, body.accountPassword, body.accountRepositories, body.accountLanguages));
}

export function apiGetAllAccounts(req, res){
    res.json(getAllAccounts());
}

export function apiDeleteAccount(req, res){
    if(deleteAccount(req.params.accountId) === undefined) return res.status(404).json({error: "No account found."});
    res.sendStatus(204);
}

export function apiSaveRepository(req, res){
    const account = getOneAccount(req.params.accountId);
    if(!account) return res.status(404).json({error: "No account found."});
    const body = req.body || {};
    if(typeof body.name !== "string" || !body.name.trim() || body.name.trim().length > 100){
        return res.status(400).json({error: "Enter a repository name of up to 100 characters."});
    }
    if(body.description !== undefined && (typeof body.description !== "string" || body.description.length > 500)){
        return res.status(400).json({error: "Keep the description under 500 characters."});
    }
    if(!Array.isArray(body.languages) || body.languages.length < 1 || body.languages.length > 20 ||
        !body.languages.every(language => typeof language === "string" && language.trim().length > 0 && language.trim().length <= 40)){
        return res.status(400).json({error: "Enter between 1 and 20 language names, up to 40 characters each."});
    }
    const duplicate = account.accountRepositories.find(repository => repository.name.toLowerCase() === body.name.trim().toLowerCase() &&
        repository.repositoryId !== Number(req.params.repositoryId));
    if(duplicate) return res.status(409).json({error: "A repository with that name already exists."});
    const updated = savingRepository(account.accountId, req.params.repositoryId, body.name, body.description || "", body.languages);
    if(!updated) return res.status(404).json({error: "No repository found."});
    res.status(req.params.repositoryId ? 200 : 201).json(updated);
}
