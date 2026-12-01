import {randomBytes} from "node:crypto";
import {createAccount, getSections, deleteAccount, getOneAccount, updateAccount,
    findUsername, checkingPassword, publicAccount} from "../services/accountServices.js";

const sessions = new Map();
const sessionLength = 8 * 60 * 60 * 1000;

//checking the token before allowing access to account data
export function requireAccount(req, res, next){
    const token = (req.headers.authorization || "").replace(/^Bearer /, "");
    const session = sessions.get(token);
    if(!session || session.expires <= Date.now()){
        sessions.delete(token);
        return res.status(401).json({error: "Please log in again."});
    }
    const account = getOneAccount(session.accountId);
    if(!account){
        sessions.delete(token);
        return res.status(401).json({error: "Please log in again."});
    }
    if(req.params.accountId && Number(req.params.accountId) !== account.accountId){
        return res.status(403).json({error: "You can only access your own account."});
    }
    req.account = account;
    req.sessionToken = token;
    next();
}

function validAccount(body, creating){
    const username = body.accountUsername;
    const password = body.accountPassword;
    if(typeof username !== "string" || !/^[A-Za-z0-9]+(-[A-Za-z0-9]+)*$/.test(username) || username.length > 39){
        return "Use a username of up to 39 letters, numbers, and single hyphens between words.";
    }
    if((creating || password !== undefined) && (typeof password !== "string" || password.length < 8 || password.length > 128)){
        return "Use a password between 8 and 128 characters.";
    }
    const repositories = body.accountRepositories;
    if(repositories !== undefined && (!Array.isArray(repositories) || !repositories.every(repo => typeof repo === "string" && repo.trim().length > 0))){
        return "Repositories must be an array of names.";
    }
    const languages = body.accountLanguages;
    if(languages !== undefined && (!languages || typeof languages !== "object" || Array.isArray(languages) ||
        !Object.values(languages).every(amount => typeof amount === "number" && Number.isFinite(amount) && amount >= 0 && amount <= 100))){
        return "Languages must be an object with percentages between 0 and 100.";
    }
    return null;
}

export function apiLogin(req, res){
    const body = req.body || {};
    if(typeof body.accountUsername !== "string" || typeof body.accountPassword !== "string" || body.accountPassword.length > 128){
        return res.status(400).json({error: "Enter your username and password."});
    }
    const account = findUsername(body.accountUsername.trim());
    if(!account || !checkingPassword(account, body.accountPassword)){
        return res.status(401).json({error: "Username or password was not found. Please try again."});
    }
    for(const [key, session] of sessions){
        if(session.expires <= Date.now()) sessions.delete(key);
    }
    const token = randomBytes(32).toString("hex");
    sessions.set(token, {accountId: account.accountId, expires: Date.now() + sessionLength});
    res.json({token: token, account: publicAccount(account)});
}

export function apiLogout(req, res){
    sessions.delete(req.sessionToken);
    res.sendStatus(204);
}

export function apiCreateAccount(req, res){
    const body = req.body || {};
    const error = validAccount(body, true);
    if(error) return res.status(400).json({error: error});
    if(findUsername(body.accountUsername)){
        return res.status(409).json({error: "That username is already taken."});
    }
    const account = createAccount(body.accountUsername, body.accountPassword, body.accountRepositories, body.accountLanguages);
    res.status(201).json(publicAccount(account));
}

export function apiGetOneAccount(req, res){
    res.json(publicAccount(req.account));
}

export function apiGetLanguages(req, res){
    res.json(getSections(req.account.accountId, "l"));
}

export function apiGetRepositories(req, res){
    res.json(getSections(req.account.accountId, "r"));
}

export function apiUpdateAccount(req, res){
    const body = req.body || {};
    const error = validAccount(body, false);
    if(error) return res.status(400).json({error: error});
    const existing = findUsername(body.accountUsername);
    if(existing && existing.accountId !== req.account.accountId){
        return res.status(409).json({error: "That username is already taken."});
    }
    const account = updateAccount(req.account.accountId, body.accountUsername, body.accountPassword,
        body.accountRepositories === undefined ? req.account.accountRepositories : body.accountRepositories,
        body.accountLanguages === undefined ? req.account.accountLanguages : body.accountLanguages);
    res.json(publicAccount(account));
}

//the testing list only returns the signed in account
export function apiGetAllAccounts(req, res){
    res.json([publicAccount(req.account)]);
}

export function apiDeleteAccount(req, res){
    deleteAccount(req.account.accountId);
    for(const [token, session] of sessions){
        if(session.accountId === req.account.accountId) sessions.delete(token);
    }
    res.sendStatus(204);
}
