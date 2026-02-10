"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.fastEnum = fastEnum;
/* eslint-disable no-console */
const axios_1 = __importDefault(require("axios"));
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
const OUTPUT_FILE = 'recon_subdomins.txt';
function readSet(filePath) {
    if (!fs_1.default.existsSync(filePath))
        return new Set();
    return new Set(fs_1.default.readFileSync(filePath, 'utf-8')
        .split('\n')
        .map((l) => l.trim())
        .filter(Boolean));
}
async function fromCrtSh(domain) {
    const url = `https://crt.sh/?q=%25.${domain}&output=json`;
    const { data } = await axios_1.default.get(url);
    const results = new Set();
    data.forEach((entry) => {
        entry.name_value.split('\n').forEach((d) => {
            if (d.includes(domain))
                results.add(d.trim());
        });
    });
    return [...results];
}
async function fromAlienVault(domain) {
    const url = `https://otx.alienvault.com/api/v1/indicators/domain/${domain}/passive_dns`;
    const { data } = await axios_1.default.get(url);
    return data.passive_dns.map((item) => item.hostname);
}
async function fastEnum(domain, outputDir) {
    const outFile = path_1.default.join(outputDir, OUTPUT_FILE);
    const existing = readSet(outFile);
    console.log('[FASTENUM] Collecting subdomains...');
    const [crtResults, alienResults] = await Promise.all([
        fromCrtSh(domain).catch(() => []),
        fromAlienVault(domain).catch(() => []),
    ]);
    const discovered = new Set([...crtResults, ...alienResults]);
    let added = 0;
    for (const sub of discovered) {
        if (!existing.has(sub)) {
            existing.add(sub);
            added++;
        }
    }
    fs_1.default.writeFileSync(outFile, [...existing].join('\n') + '\n');
    console.log(`[FASTENUM] Added ${added} new subdomains`);
    return { added };
}
