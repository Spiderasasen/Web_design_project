import Account from "../models/Account.js";
import {existsSync, readFileSync, mkdirSync, writeFileSync, renameSync} from "node:fs";
import {dirname} from "node:path";
import {fileURLToPath} from "node:url";

//using a JSON file so accounts and projects survive a server restart
const accountFile = process.env.ACCOUNT_FILE || fileURLToPath(new URL("../data/accounts.json", import.meta.url));
const accounts = existsSync(accountFile) ? JSON.parse(readFileSync(accountFile, "utf8")) : [];
let nextAccountId = 1;
for(const account of accounts){
    if(account.accountId >= nextAccountId) nextAccountId = account.accountId + 1;
    account.accountRepositories = changingRepositories(account.accountRepositories || []);
    account.accountLanguageCounts = countingLanguages(account.accountRepositories);
}

function savingAccounts(){
    mkdirSync(dirname(accountFile), {recursive: true});
    writeFileSync(accountFile + ".tmp", JSON.stringify(accounts, null, 2));
    renameSync(accountFile + ".tmp", accountFile);
}

//keeping older repositories that were saved as names
function changingRepositories(repositories){
    const result = [];
    let id = 1;
    for(const repository of repositories){
        if(typeof repository === "string"){
            result.push({repositoryId: id, name: repository, description: "", languages: []});
        }
        else{
            result.push({...repository, repositoryId: id});
        }
        id++;
    }
    return result;
}

function countingLanguages(repositories){
    const counts = Object.create(null);
    for(const repository of repositories){
        for(const language of repository.languages){
            counts[language] = (counts[language] || 0) + 1;
        }
    }
    return counts;
}

function updatingLanguages(account){
    const counts = countingLanguages(account.accountRepositories);
    let total = 0;
    for(const language of Object.keys(counts)) total += counts[language];
    const percentages = Object.create(null);
    for(const language of Object.keys(counts)){
        percentages[language] = Math.round(counts[language] / total * 1000) / 10;
    }
    account.accountLanguages = percentages;
    account.accountLanguageCounts = counts;
}

export function createAccount(username, password, repositories = [], languages = {}){
    const account = new Account(nextAccountId, username, password, changingRepositories(repositories), languages);
    nextAccountId++;
    if(account.accountRepositories.some(repository => repository.languages.length > 0)) updatingLanguages(account);
    accounts.push(account);
    savingAccounts();
    return account;
}

export function getOneAccount(accountId){
    return accounts.find(account => account.accountId === Number(accountId));
}

export function findUsername(username){
    return accounts.find(account => account.accountUsername.toLowerCase() === username.toLowerCase());
}

export function getAllAccounts(){
    return accounts;
}

export function updateAccount(accountId, username, password, repositories, languages){
    const account = getOneAccount(accountId);
    if(!account) return undefined;
    if(username !== undefined) account.accountUsername = username;
    if(password !== undefined) account.accountPassword = password;
    if(repositories !== undefined) account.accountRepositories = changingRepositories(repositories);
    if(languages !== undefined) account.accountLanguages = languages;
    if(account.accountRepositories.some(repository => repository.languages.length > 0)) updatingLanguages(account);
    savingAccounts();
    return account;
}

export function getSections(accountId, section){
    const account = getOneAccount(accountId);
    if(!account) return undefined;
    return section === "r" ? account.accountRepositories : account.accountLanguages;
}

//language names are case-insensitive; Python and python count as one language
export function savingRepository(accountId, repositoryId, name, description, languages){
    const account = getOneAccount(accountId);
    const cleanedLanguages = [];
    for(const language of languages){
        let savedName = language.trim();
        for(const repository of account.accountRepositories){
            const existing = repository.languages.find(item => item.toLowerCase() === savedName.toLowerCase());
            if(existing) savedName = existing;
        }
        if(!cleanedLanguages.some(item => item.toLowerCase() === savedName.toLowerCase())) cleanedLanguages.push(savedName);
    }
    let repository;
    if(repositoryId){
        repository = account.accountRepositories.find(item => item.repositoryId === Number(repositoryId));
        if(!repository) return undefined;
    }
    else{
        let newId = 1;
        for(const item of account.accountRepositories){
            if(item.repositoryId >= newId) newId = item.repositoryId + 1;
        }
        repository = {repositoryId: newId};
        account.accountRepositories.push(repository);
    }
    repository.name = name.trim();
    repository.description = description.trim();
    repository.languages = cleanedLanguages;
    updatingLanguages(account);
    savingAccounts();
    return account;
}

export function deleteAccount(id){
    const index = accounts.findIndex(account => account.accountId === Number(id));
    if(index === -1) return undefined;
    accounts.splice(index, 1);
    savingAccounts();
    return Number(id);
}
