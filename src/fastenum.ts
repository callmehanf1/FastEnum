/* eslint-disable no-console */
import axios from 'axios';
import fs from 'fs';
import path from 'path';

const OUTPUT_FILE = 'recon_subdomins.txt';

function readSet(filePath: string): Set<string> {
  if (!fs.existsSync(filePath)) return new Set();
  return new Set(
    fs.readFileSync(filePath, 'utf-8')
      .split('\n')
    .map((l: string) => l.trim())
      .filter(Boolean),
  );
}

async function fromCrtSh(domain: string): Promise<string[]> {
  const url = `https://crt.sh/?q=%25.${domain}&output=json`;
  const { data } = await axios.get(url);
  const results = new Set<string>();

  data.forEach((entry: any) => {
    entry.name_value.split('\n').forEach((d: string) => {
      if (d.includes(domain)) results.add(d.trim());
    });
  });

  return [...results];
}

async function fromAlienVault(domain: string): Promise<string[]> {
  const url = `https://otx.alienvault.com/api/v1/indicators/domain/${domain}/passive_dns`;
  const { data } = await axios.get(url);
  return data.passive_dns.map((item: any) => item.hostname);
}

export async function fastEnum(domain: string, outputDir: string) {
  const outFile = path.join(outputDir, OUTPUT_FILE);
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

  fs.writeFileSync(outFile, [...existing].join('\n') + '\n');

  console.log(`[FASTENUM] Added ${added} new subdomains`);

  return { added };
}
