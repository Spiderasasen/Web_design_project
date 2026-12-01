export default class Account {
    constructor(id, username, password, repositories = [], languages = {}) {
        this.accountId = id;
        this.accountUsername = username;
        this.accountPassword = password;
        this.accountRepositories = repositories;
        this.accountLanguages = languages;
        this.accountLanguageCounts = {};
    }
}
