const {layouts,isLayout,layoutSource}=require('./layout')
// Metadata is also used to produce executable examples for the Lua fixture tests.
const entries = [
 ['基础控件'],
 ['Button','按钮','触发一项操作。主按钮用于当前界面最重要的动作。',{label:'创建队伍',variant:'primary',w:112,h:28},'onClick'],
 ['IconButton','图标按钮','工具栏中的紧凑操作。',{icon:'refresh',variant:'secondary',w:28,h:28,iconOnly:true},'onClick'],
 ['Tabs','分段选择','在互斥的视图之间切换，选中背景跟随当前选项。',{items:['全部','地下城','团队副本'],width:88,h:28,value:1},'onChange'],
 ['ToggleChip','筛选标签','在筛选工具栏中切换单个条件。',{label:'只看未满',w:112,h:28},'onClick'],
 ['Checkbox','复选框','独立选择一个或多个条件。',{label:'只看未满',value:true,w:150,h:28},'onChange'],
 ['Switch','开关','切换后立即生效的偏好设置。',{label:'自动刷新',value:true,w:150,h:28},'onChange'],
 ['Slider','滑块','拖动滑块，在指定范围内按步长取值。',{min:0,max:100,step:1,value:65,w:220,h:24},'onChange'],
 ['输入与选择'],
 ['SearchBox','搜索框','即时筛选内容，支持清除和 Esc 取消焦点。',{placeholder:'搜索活动…',w:238,h:26},'onChange'],
 ['Input','输入框','录入单行文字，回车提交。',{placeholder:'队伍名称',w:200,h:28},'onSubmit'],
 ['TextArea','多行输入','适合活动说明和备注，支持换行。',{placeholder:'输入备注…',w:300,h:88,maxLetters:240,maxBytes:720,multiline:true},'onChange'],
 ['Dropdown','下拉菜单','选择一项，返回从 1 开始的索引和显示文字。',{items:['所有职责','坦克','治疗','输出'],value:1,w:180,h:28},'onChange'],
 ['反馈与浮层'],
 ['StatusBadge','状态标记','搭配色点和文字，说明同步结果。',{w:140,h:24}],
 ['Tooltip','悬浮提示','移入或聚焦查看补充说明，离开后收起。',{}],
 ['ContextMenu','操作菜单','右键或点击打开当前对象的操作。',{}],
 ['Dialog','对话框','确认重要操作，取消时保持原状。',{title:'重置筛选',message:'将所有筛选条件恢复为默认值？'},'onConfirm'],
 ['Toast','消息提示','提示操作结果，短暂停留后自行消失。',{w:200,h:36,duration:2}],
 ['EmptyState','空状态','没有匹配结果时说明原因和下一步。',{w:300,h:110}],
 ['Loading','加载状态','用旋转图标表达正在刷新。',{size:18,color:'accent'}],
 ['布局'],
 layouts[0],
 ['Header','窗口标题栏','品牌图标、标题和副标题。可加入设置与关闭操作。',{w:392,h:36,title:'活动手册',logo:true,subtitle:'地下城',leftWidth:148}],
 ['Panel','内容面板','容器统一管理底色、边框和内容内边距。',{w:312,h:68,padding:8}],
 ['Section','内容分区','组织标题、说明和自定义内容。',{w:312,h:94,title:'自动刷新',description:'定期更新可加入的队伍。'}],
 ['Divider','分隔线','在相邻内容之间插入水平或垂直分隔线。',{w:280,h:1}],
 ['Window','插件窗口','可拖动标题栏，点击右上角关闭。',{title:'活动列表',w:360,h:152}],
 ['Toolbar','工具栏','顶部集中放置搜索、筛选和常用操作。',{w:370,h:44}],
 ['Sidebar','侧边导航','纵向切换内容分区。',{items:['地下城','团队副本','我的收藏'],w:152,value:1},'onChange'],
 ['Footer','底部状态栏','放置统计和次要操作。',{w:340,h:32,leftText:'共 8 支队伍',rightText:'SoaringUI'}],
 ['数据与设置'],
 ['ListView','滚动列表','只创建可见行与一行缓冲。滚动浏览更多项目。',{items:['黑石深渊','通灵学院','斯坦索姆','厄运之槌','黑石塔','玛拉顿','剃刀高地','祖尔法拉克'],w:260,h:112},'onSelect'],
 ['Table','数据表格','点击表头排序，再次点击切换升降序。',{columns:['队伍','人数','等级'],items:[['霜语',4,60],['暮光',2,55],['晨星',3,58]],w:300,h:112},'onSelect'],
 ['SettingsPanel','设置面板','集中展示多项彼此独立的偏好。',{items:['显示小地图按钮','自动刷新','仅显示可加入的队伍'],values:[true,true,false],w:260},'onChange'],
 ['组合模式'],
 ...layouts.slice(1),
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
function lua(v){
 if(v && typeof v==='object' && !Array.isArray(v))return '{ '+Object.entries(v).map(([k,x])=>k+' = '+lua(x)).join(', ')+' }'
 if(Array.isArray(v))return '{ '+v.map(lua).join(', ')+' }'
 return JSON.stringify(v).replace(/\\u00([\da-f]{2})/gi,(_,hex)=>'\\'+String(parseInt(hex,16)).padStart(3,'0'))
}
function example([id,, ,options,event],skeleton=false){
 let kind=id==='IconButton'?'Button':id
 const o={x:0,y:0,...options}
 if(id==='IconButton'||id==='Button'){
   if(o.pressFeedback===undefined)o.pressFeedback=true
   if(o.icon==='refresh'&&o.pulseOnClick===undefined)o.pulseOnClick=true
 }
 let after='',handler='function(...)\n        -- 在这里处理业务逻辑\n    end'
 if(['ClassIcon','RoleIcon','Loading'].includes(id)&&o.interactive===undefined)o.interactive=true
 if(id==='ContextMenu'&&o.colorMotion===undefined)o.colorMotion='row'
 if(id==='ToggleChip') handler='function() control:SetChecked(not control:GetChecked()) end'
 if(id==='StatusBadge')after='control:SetStatus("已同步", "success")'
 if(id==='RoleCounts')after='control:SetCounts({ TANK=1, HEALER=2, DAMAGER=7 })'
 if(id==='EmptyState')after='control:SetMessage("暂无活动", "试试其他筛选条件")\ncontrol:Show()'
 if(id==='Toast')after='control:Notify("已保存设置")'
 if(id==='Dialog')after='control:Open()'
 if(id==='ContextMenu')after='control:AddItem({ label="收藏", onClick=function() control:Close() end })\ncontrol:AddItem({ label="移除", variant="menuItemDanger", onClick=function() control:Close() end })\ncontrol:Open({ title="队伍操作",titleColor="textPrimary" })'
 if(id==='Toolbar')after='UI.createSearchBox(control, { x=8, y=8, w=190, h=28, placeholder="搜索活动…" })\nUI.createButton(control, { pressFeedback=true,x=208, y=8, w=80, h=28, label="刷新" })'
 if(id==='Panel')after='UI.createText(control.content, { x=0, y=0, w=280, h=52, text="选择一个地下城查看队伍" })'
 if(id==='Section')after='UI.createSwitch(control.content, { x=0, y=0, w=180, h=28, label="启用自动刷新", value=true })'
 let args=Object.entries(o).map(([k,v])=>'    '+k+' = '+lua(v)+',')
 if(event)args.push('    '+event+' = '+handler+',')
 let body='local control\ncontrol = UI.create'+kind+'(parent, {\n'+args.join('\n')+'\n})'
 if(isLayout(id))body=layoutSource(id,options,lua,skeleton)
 if(id==='MinimapButton')body='local control = UI.createMinimapButton({})\ncontrol:SetPoint("RIGHT", Minimap, "RIGHT", 0, 0)'
 if(id==='Tooltip')body='local tip = UI.getTooltip()\nlocal control = UI.createButton(parent, { pressFeedback=true,x=0, y=0, w=108, h=28, label="悬停查看",\n    onEnter=function(b)\n        tip:Begin(b,{animate=true})\n        tip:AddTitle("自动刷新")\n        tip:AddLine("每 15 秒更新活动列表")\n        tip:Finish()\n    end,\n    onLeave=function(b) tip:HideFor(b) end,\n})'
 if(id==='Button'||id==='IconButton'){
   if(options.state==='disabled')after='control:SetControlEnabled(false)'
 }
 return 'local _, ns = ...\nlocal UI = ns.SoaringUI\nlocal parent = UIParent  -- 可替换成自己的容器\n'+body+(after?'\n'+after:'')
}

module.exports = { entries, catalog, iconMap, lua, example }
