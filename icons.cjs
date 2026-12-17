const fs=require('fs')
let icons={}
for(let k of 'palette pen-line eraser lasso-select hand undo-2 redo-2 settings-2 settings plus minus chevron-down check trash-2 cpu download cloud x equal keyboard rotate-ccw maximize scan-line file-plus-2 book-open notebook-pen arrow-up-right arrow-right grid-2x2 circle-help pencil ruler sigma list-ordered loader-circle corner-down-left circle-check panel-right panel-right-close square-dashed copy sun moon'.split(' ')){
 let file='node_modules/lucide-static/icons/'+k+'.svg'
 if(fs.existsSync(file))icons[k]=fs.readFileSync(file,'utf8').replace(/<!--.*-->/,'').replace('stroke-width="2"','stroke-width="1.7"')
 else console.log('Missing',k)
}
fs.writeFileSync('src/assets/icons.js','const icons='+JSON.stringify(icons))
for(let l of ['@fontsource-variable/inter','@fontsource/caveat','lucide-static','katex'])fs.copyFileSync('node_modules/'+l+'/LICENSE','src/assets/'+l.split('/').at(-1)+'-license.txt')
