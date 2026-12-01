import Account from "../models/Account.js";
import {randomBytes, scryptSync, timingSafeEqual} from "node:crypto";

const accounts = [];
let nextAccountId = 1;

//keeping a hash instead of the actual password
function savingPassword(password){
    const salt = randomBytes(16).toString("hex");
    const hash = scryptSync(password, salt, 64).toString("hex");
    return salt + ":" + hash;
}

export function createAccount(username, password, repositories = [], languages = {}){
    const account = new Account(nextAccountId, username, savingPassword(password), repositories, languages);
    nextAccountId++;
    accounts.push(account);
    return account;
}

export function checkingPassword(account, password){
    const saved = account.accountPassword.split(":");
    const hash = scryptSync(password, saved[0], 64);
    return timingSafeEqual(Buffer.from(saved[1], "hex"), hash);
}

//never sending the password or hash to the frontend
export function publicAccount(account){
    return {
        accountId: account.accountId,
        accountUsername: account.accountUsername,
        accountRepositories: account.accountRepositories,
        accountLanguages: account.accountLanguages
    };
}

export function getOneAccount(accountId){
    return accounts.find(account => Number(accountId) === account.accountId);
}

export function findUsername(username){
    return accounts.find(account => account.accountUsername.toLowerCase() === username.toLowerCase());
}

export function updateAccount(accountId, username, password, repositories, languages){
    const account = getOneAccount(accountId);
    if(!account){
        return undefined;
    }
    account.accountUsername = username;
    if(password){
        account.accountPassword = savingPassword(password);
    }
    account.accountRepositories = repositories;
    account.accountLanguages = languages;
    return account;
}

export function getSections(accountId, section){
    const account = getOneAccount(accountId);
    if(!account){
        return undefined;
    }
    if(section === "r"){
        return account.accountRepositories;
    }
    if(section === "l"){
        return account.accountLanguages;
    }
    return undefined;
}

export function getAllAccounts(){
    return accounts;
}

export function deleteAccount(id){
    const index = accounts.findIndex(account => account.accountId === Number(id));
    if(index === -1){
        return undefined;
    }
    accounts.splice(index, 1);
    return Number(id);
}
