import {chromium as playwright} from './node_modules/playwright-core/index.mjs';
import chromium from './node_modules/@sparticuz/chromium/build/index.js';
import {spawn,execFile} from 'node:child_process';
import fs from 'node:fs';
const project='/workspace/scratch/de7fb9388f92/rajib-khatry-website';const output=project+'/verification';const root='/workspace/scratch/de7fb9388f92/qa-runtime';
const dev=spawn('node',['node_modules/vite/bin/vite.js','--host','127.0.0.1','--port','3000'],{cwd:project,stdio:'pipe'});
let browser;const results=[];let errors=[];
try{
 let ready=false;for(let i=0;i<60;i++){try{const response=await fetch('http://127.0.0.1:3000');if(response.ok){ready=true;break;}}catch{}await new Promise(r=>setTimeout(r,100));}if(!ready)throw Error('Vite did not respond');
 // Required CLI verification attempt; direct Playwright is the fallback if its daemon is unavailable.
 await new Promise(resolve=>execFile('node',['/root/.npm/_npx/6de2aa2fded2970c/node_modules/agent-browser/bin/agent-browser.js','--executable-path',root+'/chromium','open','http://127.0.0.1:3000'],{timeout:12000,env:{...process.env,LD_LIBRARY_PATH:root,FONTCONFIG_PATH:root+'/fonts'}},(error,stdout,stderr)=>{results.push({check:'agent-browser fallback note',passed:null,detail:(stdout+stderr).slice(0,400)});resolve();}));
 browser=await playwright.launch({executablePath:root+'/chromium',headless:true,args:chromium.args,env:{...process.env,LD_LIBRARY_PATH:root,FONTCONFIG_PATH:root+'/fonts'}});
 const page=await browser.newPage({viewport:{width:1440,height:1000}});page.on('pageerror',e=>errors.push(e.message));
 for(const width of [1440,1024,768,390]){
  await page.setViewportSize({width,height:width<600?844:1000});
  for(const language of ['ne','en']){
   await page.goto('http://127.0.0.1:3000/#home');await page.getByRole('heading',{level:1}).waitFor();await page.getByRole('button',{name:language==='ne'?'NP':'EN',exact:true}).click();
   for(const route of ['home','agendas','bills','media','stories','timeline','constituency']){
    await page.goto('http://127.0.0.1:3000/#'+route);await page.getByRole('heading',{level:1}).waitFor();await page.evaluate(()=>document.fonts.ready);
    const check=await page.evaluate(()=>({overflow:document.documentElement.scrollWidth>innerWidth+1,brokenImages:[...document.images].filter(i=>i.complete&&!i.naturalWidth).map(i=>i.getAttribute('src')),overlay:!!document.querySelector('vite-error-overlay'),inherited:/Ganesh|Morang|गणेश|मोरङ/.test(document.body.innerText)}));
    results.push({check:route,width,language,passed:!check.overflow&&!check.brokenImages.length&&!check.overlay&&!check.inherited,...check});
    if(route==='home'&&language==='ne'&&[1440,390].includes(width))await page.screenshot({path:output+'/home-viewport-'+width+'.png'});
    if(width===1440&&language==='ne')await page.screenshot({path:output+'/'+route+'-desktop.png',fullPage:route==='home'});
    if(width===390&&language==='ne'&&route==='home')await page.screenshot({path:output+'/home-mobile.png',fullPage:true});
   }
  }
 }
 await page.setViewportSize({width:1440,height:1000});await page.goto('http://127.0.0.1:3000/#home');await page.getByRole('button',{name:'EN',exact:true}).click();
 for(const label of ['Committees','Party','Parliament']){await page.getByRole('tablist',{name:'Parliamentary statistics'}).getByRole('tab',{name:label,exact:true}).click();if(await page.getByRole('tablist',{name:'Parliamentary statistics'}).getByRole('tab',{name:label,exact:true}).getAttribute('aria-selected')!=='true')throw Error('Statistics tab failed');}
 for(const label of ['Parliament','News','Writing & photos'])await page.getByRole('tab',{name:label,exact:true}).last().click();
 results.push({check:'home statistics and media tabs',passed:true});
 await page.locator('nav').getByRole('button',{name:'Media',exact:true}).click();await page.locator('.nav-dropdown').getByRole('button',{name:'Media',exact:true}).click();if(!page.url().endsWith('#media'))throw Error('Dropdown navigation failed');await page.reload();await page.getByRole('heading',{name:'Media and published work',exact:true}).waitFor();results.push({check:'dropdown and page refresh',passed:true});
 await page.goto('http://127.0.0.1:3000/#stories');await page.locator('.reference-stories-grid button').first().click();await page.locator('.fixed.inset-0').waitFor();results.push({check:'story detail dialog',passed:true});
 await page.goto('http://127.0.0.1:3000/#agendas');await page.getByRole('textbox').first().fill('fertilizer');if(!(await page.getByText('Timely fertilizer supply',{exact:true}).isVisible()))throw Error('Agenda search failed');results.push({check:'agenda search',passed:true});
 await page.setViewportSize({width:390,height:844});await page.goto('http://127.0.0.1:3000/#home');await page.getByRole('button',{name:'Toggle navigation menu'}).click();await page.locator('nav').getByRole('button',{name:'Stories',exact:true}).click();if(!page.url().endsWith('#stories'))throw Error('Mobile navigation failed');results.push({check:'mobile menu navigation',passed:true});
 await page.goto('http://127.0.0.1:3000/#timeline');await page.getByRole('tab',{name:'Parliamentary',exact:true}).click();await page.getByRole('button',{name:'Next milestone',exact:true}).click();results.push({check:'timeline category and milestone navigation',passed:true});
 await page.goto('http://127.0.0.1:3000/#home');await page.getByRole('button',{name:'Toggle navigation menu'}).click();await page.locator('nav').getByRole('button',{name:'Contact',exact:true}).click();await page.locator('input[type=text]').first().fill('Local QA');await page.locator('input[type=tel]').fill('9800000000');await page.locator('textarea').fill('Verification draft; no submission');const downloadPromise=page.waitForEvent('download');await page.getByRole('button',{name:'Download Draft',exact:true}).click();const download=await downloadPromise;if(download.suggestedFilename()!=='citizen-message.txt')throw Error('Draft download failed');results.push({check:'contact form downloads a local draft',passed:true});
 results.push({check:'runtime errors',passed:errors.length===0,errors});
}catch(error){results.push({check:'verification exception',passed:false,detail:error.stack});}finally{await browser?.close();dev.kill();fs.writeFileSync(output+'/results.json',JSON.stringify(results,null,2));console.log(JSON.stringify({passed:results.filter(x=>x.passed).length,failed:results.filter(x=>!x.passed),screenshots:fs.readdirSync(output).filter(x=>x.endsWith('.png'))},null,2));}
