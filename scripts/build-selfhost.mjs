import {spawnSync} from 'node:child_process';
import {cpSync,mkdirSync} from 'node:fs';
const result=spawnSync(process.execPath,['node_modules/next/dist/bin/next','build','--webpack'],{stdio:'inherit',env:{...process.env,SEBASTIANO_STANDALONE:'1',NEXT_TELEMETRY_DISABLED:'1'}});
if(result.status!==0)process.exit(result.status||1);
mkdirSync('.next/standalone/.next',{recursive:true});
cpSync('.next/static','.next/standalone/.next/static',{recursive:true});
cpSync('public','.next/standalone/public',{recursive:true});
console.log('Bundle autonomo pronto in .next/standalone');
