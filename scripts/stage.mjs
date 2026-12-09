import {mkdir,copyFile,readdir} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
export const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
export const files=['index.html','archive/index.html','.nojekyll','assets/app.js','assets/navigation.js','assets/redesign.css','assets/ttt_logo.png','assets/profile_logo.png','assets/data.js','assets/style.css','assets/favicon.svg','files/program-data.json','files/影片比較.csv','files/每五分鐘.csv','files/常用語.csv','files/話題.csv'];
export async function stage(){
  const target=path.join(root,'.wrangler','public','ttt');
  const existing=await readdir(path.dirname(target)).catch(e=>{if(e.code==='ENOENT')return [];throw e;});
  if(existing.some(name=>name!=='ttt'))throw new Error('Unexpected directory in deployment stage');
  for(const file of files){
    const dest=path.join(target,file);await mkdir(path.dirname(dest),{recursive:true});
    await copyFile(path.join(root,'dist',file),dest);
  }
  console.log(`Staged ${files.length} public files under /ttt/`);
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url))await stage();
