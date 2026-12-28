const assert=require('node:assert/strict')
const {catalog,example}=require('../../website/lib/catalog.js')
const {spawnSync}=require('node:child_process')
const cases=[...catalog,['Button','','',{label:'"换行\n测试\\路径',w:80,state:'disabled',icon:'user'},'onClick']]
const code=cases.map(e=>'assert(loadstring('+JSON.stringify(example(e))+',"'+e[0]+'"))("Gallery",ns)').join('\n')
const test='dofile("tests/lua/mock.lua")\nlocal ns={}\nassert(loadfile("dist/SoaringUI/SoaringUI.lua"))("Gallery",ns)\n'+code
const r=spawnSync(process.env.LUA||'lua',['-'],{input:test,encoding:'utf8'})
if(r.status)console.error(r.stderr)
assert.equal(r.status,0)
console.log('PASS',catalog.length,'component examples + string escaping')
