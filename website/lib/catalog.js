// Metadata is also used to produce executable examples for the Lua fixture tests.
const entries = [
 ['基础控件'],
 ['Text','文本','设置字体样式、颜色、对齐和换行方式。',{text:'黑石深渊 · 招募中',style:'body',size:13,color:'textPrimary',align:'LEFT',valign:'MIDDLE',w:240,h:44,wrap:false,maxLines:2,spacing:2}],
 ['Icon','图标','浏览内置图标，调整尺寸和颜色。',{kind:'gearSix',size:24,color:'accentBright'}],
 ['Button','按钮','触发一项操作。主按钮用于当前界面最重要的动作。',{label:'创建队伍',variant:'primary',w:112,h:28},'onClick'],
 ['Checkbox','复选框','独立选择一个或多个条件。',{variant:'default',label:'只看未满',value:true,w:150,h:28},'onChange'],
 ['Switch','开关','切换后立即生效的偏好设置。',{label:'自动刷新',value:true,w:150,h:28},'onChange'],
 ['Slider','滑块','拖动滑块，在指定范围内按步长取值。',{min:0,max:100,step:1,value:65,w:220,h:24},'onChange'],
 ['输入与选择'],
 ['Input','输入框','可独立设置图标和清除按钮，支持即时筛选与回车提交。',{placeholder:'搜索活动…',icon:'search',clearable:true,fontSize:12,maxLetters:64,w:238,h:26},'onChange'],
 ['TextArea','多行输入','适合活动说明和备注，支持换行。',{placeholder:'输入备注…',w:300,h:88,maxLetters:240,maxBytes:720,multiline:true},'onChange'],
 ['Dropdown','下拉菜单','选择一项，返回从 1 开始的索引和显示文字。',{items:['所有职责','坦克','治疗','输出'],value:1,w:180,h:28},'onChange'],
 ['反馈与浮层'],
 ['Tooltip','悬浮提示','移入或聚焦查看补充说明，离开后收起。',{}],
 ['ContextMenu','操作菜单','右键或点击打开当前对象的操作。',{}],
 ['Dialog','对话框','在父容器上居中显示模态内容。示例只放置一个关闭按钮。',{w:312,h:136,padding:12,bg:'bgFrame',border:'borderDropdown',borderSize:1,corners:true,closeOnEscape:true,closeOnBackdrop:true}],
 ['Toast','消息提示','提示操作结果，短暂停留后自行消失。',{w:200,h:36,duration:2}],
 ['布局'],
 ['Surface','基础容器','自由设置背景、边框、四角装饰和内容内边距。',{w:312,h:112,padding:8,bg:'bgFrame',border:'borderFrame',borderSize:1,corners:true}],
 ['Window','插件窗口','自由安排窗口内容。示例将空白处设为拖动区域，并单独添加关闭按钮。',{w:360,h:152,padding:8,bg:'bgFrame',border:'borderFrame',borderSize:1,corners:true,movable:true}],
 ['Bar','通用栏','左、中、右三个区域，可放置搜索框、状态文字或操作按钮。',{w:370,h:44,leftWidth:168,rightWidth:68,padding:8,bg:'bgToolbar'}],
 ['Header','窗口标题栏','品牌图标、标题和副标题。可加入设置与关闭操作。',{w:392,h:36,title:'活动手册',logo:true,subtitle:'地下城',leftWidth:148}],
 ['导航'],
 ['Tabs','分段选择','在互斥的视图之间切换，选中背景跟随当前选项。',{items:['全部','地下城','团队副本'],width:88,h:28,value:1},'onChange'],
 ['Sidebar','侧边导航','纵向切换内容分区。',{items:['地下城','团队副本','我的收藏'],w:152,value:1},'onChange'],
 ['数据展示'],
 ['ListView','滚动列表','只创建可见行与一行缓冲。滚动浏览更多项目。',{items:['黑石深渊','通灵学院','斯坦索姆','厄运之槌','黑石塔','玛拉顿','剃刀高地','祖尔法拉克'],w:260,h:112},'onSelect'],
 ['Table','数据表格','点击表头排序，再次点击切换升降序。',{columns:['队伍','人数','等级'],items:[['霜语',4,60],['暮光',2,55],['晨星',3,58]],w:300,h:112},'onSelect'],
 ['魔兽专属'],
 ['RoleCounts','职责人数','坦克、治疗、输出，依次显示三组人数。',{w:154,h:28}],
 ['RoleIcon','职责图标','游戏中使用客户端职责图集。',{role:'HEALER',size:24}],
 ['ClassText','职业文字','读取客户端的职业色。',{class:'MAGE',text:'法师 · 霜语',w:140,h:24}],
 ['ClassIcon','职业图标','读取客户端职业图集和纹理坐标。',{class:'MAGE',size:28}],
 ['ItemIcon','物品与链接','游戏内悬停调用原生提示，支持修饰键点击链接。',{item:6948,size:32}],
 ['QualityText','品质文字','根据物品品质显示文字颜色。',{quality:4,text:'史诗装备',w:140,h:24}],
 ['Money','货币','传入铜币总数，按金、银、铜显示。',{value:1283506,gold:"金",silver:"银",copper:"铜",w:180,h:26}],
 ['MinimapButton','小地图按钮','独立的小地图入口，位置由宿主保存。',{}],
]
const catalog=entries.filter(e=>e.length>1)
const iconMap={refresh:'Refresh',plus:'PlusRegular',user:'User',usersThree:'UsersThree',gearSix:'GearSix',xRegular:'XRegular'}
const iconNames=[...Object.keys(iconMap),'chevron','close','check','ring','star','window','delisted','info','list','pin','search']
function lua(v){
 if(v && typeof v==='object' && !Array.isArray(v))return '{ '+Object.entries(v).map(([k,x])=>k+' = '+lua(x)).join(', ')+' }'
 if(Array.isArray(v))return '{ '+v.map(lua).join(', ')+' }'
 return JSON.stringify(v).replace(/\\u00([\da-f]{2})/gi,(_,hex)=>'\\'+String(parseInt(hex,16)).padStart(3,'0'))
}
function example([id,, ,options,event]){
 const o={x:0,y:0,...options}
 if(id==='Button'){
   if(o.pressFeedback===undefined)o.pressFeedback=true
   if(o.icon==='refresh'&&o.pulseOnClick===undefined)o.pulseOnClick=true
 }
 let after='',handler='function(...)\n        -- 在这里处理业务逻辑\n    end'
 if(['ClassIcon','RoleIcon'].includes(id)&&o.interactive===undefined)o.interactive=true
 if(id==='ContextMenu'&&o.colorMotion===undefined)o.colorMotion='row'
 if(id==='RoleCounts')after='control:SetCounts({ TANK=1, HEALER=2, DAMAGER=7 })'
 if(id==='Toast')after='control:Notify("已保存设置")'
 if(id==='Dialog'){
   delete o.x
   delete o.y
   after=`local close = UI.createButton(control.body, {
    w=80, h=28, label="关闭", onClick=function() control:Close() end,
})
close:SetPoint("BOTTOMRIGHT", control.body, "BOTTOMRIGHT", 0, 0)
control:Open()`
 }
 if(id==='ContextMenu')after='control:AddItem({ label="收藏", onClick=function() control:Close() end })\ncontrol:AddItem({ label="移除", variant="menuItemDanger", onClick=function() control:Close() end })\ncontrol:Open({ title="队伍操作",titleColor="textPrimary" })'
 if(id==='Bar')after=`local search = UI.createInput(control.left, {
    icon="search", clearable=true, maxLetters=64,
    w=control.left:GetWidth(), h=28, placeholder="搜索活动…",
})
search:SetPoint("CENTER", control.left, "CENTER", 0, 0)
local count = UI.createText(control.center, {
    text="共 8 项", style="caption", color="textMuted", align="CENTER",
})
count:SetAllPoints(control.center)
local refresh = UI.createButton(control.right, {
    w=control.right:GetWidth(), h=28, label="刷新", pressFeedback=true,
})
refresh:SetPoint("CENTER", control.right, "CENTER", 0, 0)`
 if(id==='Window')after=`control:BindDrag(control.body)
local close = UI.createButton(control.body, {
    w=26, h=26, variant="ghost", icon="xRegular", iconOnly=true,
    pressFeedback=true, onClick=function() control:Close() end,
})
close:SetPoint("TOPRIGHT", control.body, "TOPRIGHT", 0, 0)`
 if(id==='Surface' && o.padding!=null)after='local label = UI.createText(control.content, { text="选择一个地下城查看队伍", valign="TOP" })\nlabel:SetAllPoints(control.content)'
 const constructor=id==='Icon'?'UI.createIcon(parent, '+lua(o.kind)+', {':'UI.create'+id+'(parent, {'
 if(id==='Icon')delete o.kind
 let args=Object.entries(o).map(([k,v])=>'    '+k+' = '+lua(v)+',')
 if(event)args.push('    '+event+' = '+handler+',')
 let body='local control\ncontrol = '+constructor+'\n'+args.join('\n')+'\n})'
 if(id==='MinimapButton')body='local control = UI.createMinimapButton({})\ncontrol:SetPoint("RIGHT", Minimap, "RIGHT", 0, 0)'
 if(id==='Tooltip')body='local tip = UI.getTooltip()\nlocal control = UI.createButton(parent, { pressFeedback=true,x=0, y=0, w=108, h=28, label="悬停查看",\n    onEnter=function(b)\n        tip:Begin(b,{animate=true})\n        tip:AddTitle("自动刷新")\n        tip:AddLine("每 15 秒更新活动列表")\n        tip:Finish()\n    end,\n    onLeave=function(b) tip:HideFor(b) end,\n})'
 if(id==='Button'){
   if(options.state==='disabled')after='control:SetControlEnabled(false)'
 }
 return 'local _, ns = ...\nlocal UI = ns.SoaringUI\nlocal parent = UIParent  -- 可替换成自己的容器\n'+body+(after?'\n'+after:'')
}

const customDropdownExample = `local _, ns = ...
local UI = ns.SoaringUI
local selected = {}
local control = UI.createDropdown(UIParent, {
    x=16, y=16, w=180, h=28, placeholder="选择职责", menuHeight=100,
    buildContent=function(content, trigger)
        for i, role in ipairs({"坦克", "治疗", "输出"}) do
            UI.createCheckbox(content, {
                x=12, y=8+(i-1)*28, w=156, h=28, label=role,
                onChange=function(value)
                    selected[i]=value
                    local count=0
                    for _, checked in pairs(selected) do
                        if checked then count=count+1 end
                    end
                    trigger:SetValue(count>0 and ("已选 "..count.." 项") or nil)
                end,
            })
        end
    end,
})`

const statusExample = `local _, ns = ...
local UI = ns.SoaringUI
local status = UI.createSurface(UIParent, {x=16, y=16, w=140, h=24})
local dot = status:CreateTexture(nil, "OVERLAY")
dot:SetSize(5, 5)
dot:SetPoint("LEFT", 0, 0)
local label = UI.createText(status, {x=11, y=0, w=129, h=24, style="caption"})
local tones = {
    success="success", info="textMuted", busy="accent", warning="warning", danger="danger",
}
local function setStatus(text, tone)
    local color = tones[tone] or tones.info
    UI.setFill(dot, color)
    UI.setTextColor(label, tone=="busy" and "accentBright" or color)
    label:SetText(text or "")
    status:SetShown(text~=nil and text~="")
end
setStatus("已同步", "success")`

const confirmExample = `local _, ns = ...
local UI = ns.SoaringUI
local dialog = UI.createDialog(UIParent, {w=312, h=136, padding=16})
local body = dialog.body
UI.createText(body, {x=0, y=0, w=280, h=24, text="重置筛选", style="title", color="accentBright"})
UI.createText(body, {x=0, y=24, w=280, h=44, text="将所有筛选条件恢复为默认值？", style="body", wrap=true})
UI.createButton(body, {x=112, y=76, w=80, h=28, label="取消",
    onClick=function() dialog:Close() end,
})
UI.createButton(body, {x=200, y=76, w=80, h=28, label="确定", variant="primary",
    onClick=function()
        if dialog:Close() then
            -- 在这里重置筛选
        end
    end,
})
dialog:Open()`

const popoverExample = `local _, ns = ...
local UI = ns.SoaringUI
local pop
local button = UI.createButton(UIParent, {
    x=40, y=40, w=108, h=28, label="查看说明",
    onClick=function() pop:SetOpen(not pop:IsOpen()) end,
})
pop = UI.createPopover(button, {anchor=button, w=164, h=40})
UI.createText(pop, {x=12, y=0, w=140, h=40, text="每 15 秒自动刷新"})`

module.exports = { statusExample, confirmExample, popoverExample, customDropdownExample, entries, catalog, iconMap, iconNames, lua, example }
