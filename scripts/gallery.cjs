// Compile the catalog's Lua examples into the developer addon, never the runtime.
const {catalog,example,lua}=require('../website/lib/catalog.js')
const result=['-- Generated from website/lib/catalog.js. One lazily constructed sample per component.','local _, ns = ...','local UI = ns.SoaringUI','ns.samples = {']
for (const entry of catalog) {
  const [id,label,,o]=entry
  const [,,parent,...lines]=example(entry).split('\n')
  if(!parent.startsWith('local parent = UIParent')) throw Error('Unexpected example header')
  const w=o.w??o.size??({Tabs:o.width*o.items?.length+4,Tooltip:108,MinimapButton:30,Dialog:460,ContextMenu:460})[id]
  const h=o.h??o.size??({Sidebar:o.items?.length*30,SettingsPanel:16+o.items?.length*32,Tooltip:28,MinimapButton:30,Dialog:196,ContextMenu:196})[id]
  if(!Number.isFinite(w)||!Number.isFinite(h))throw Error('Missing dimensions for '+id)
  result.push('  { id='+lua(id)+', label='+lua(label)+', w='+w+', h='+h+', create=function(parent)')
  // Keep the minimap example local to the gallery, including its frame level.
  if(id==='MinimapButton')result.push('    local Minimap=parent')
  result.push(...lines.map(line=>'    '+line))
  if(id==='MinimapButton')result.push('    control:SetParent(parent)','    control:SetFrameStrata("HIGH")','    control:SetFrameLevel(parent:GetFrameLevel()+1)')
  result.push('    return control','  end },')
}
result.push('}')
process.stdout.write(result.join('\n')+'\n')
