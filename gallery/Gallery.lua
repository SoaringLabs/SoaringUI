local _, ns = ...
local UI=ns.SoaringUI
local win
-- Individual samples use exactly the options shown by the website.
local function attachSamples(page)
    local samples=ns.samples
    local views={}
    local index=1
    local heading=UI.createText(page,{x=0,y=38,w=470,h=24,style="body"})
    local stage=UI.createSurface(page,{x=0,y=74,w=480,h=216,bg="bgFrame",border="borderSubtle"})
    local detail=UI.createText(page,{x=0,y=304,w=266,h=28,style="caption"})
    local function selectSample(i)
        local old=views[index]
        if old then
            UI.getTooltip():HideFor(old.control)
            old:Hide()
        end
        index=(i-1)%#samples+1
        local spec=samples[index]
        heading:SetText(index.." / "..#samples.."     "..spec.label.."    ·    "..spec.id)
        detail:SetText("/sui "..spec.id.."     ·     "..spec.w.." × "..spec.h)
        local host=views[index]
        if not host then
            host=UI.createSurface(stage,{w=spec.w,h=spec.h})
            host:SetPoint("CENTER",0,0)
            host.control=spec.create(host)
            views[index]=host
        else
            host:Show()
            local c=host.control
            if spec.id=="Dialog" then c:Open()
            elseif spec.id=="Toast" then c:Notify("已保存设置")
            elseif spec.id=="ContextMenu" then c:Open({title="队伍操作",titleColor="textPrimary",atCursor=false})
            elseif spec.id:match("Window$") then
                c:ClearAllPoints()
                c:SetPoint("CENTER",host,"CENTER",0,0)
                c:Show()
            end
        end
        page.current=host
    end
    UI.createButton(page,{pressFeedback=true,x=270,y=304,w=64,h=28,label="上一项",onClick=function() selectSample(index-1) end})
    UI.createButton(page,{pressFeedback=true,x=342,y=304,w=64,h=28,label="重看",onClick=function() selectSample(index) end})
    UI.createButton(page,{pressFeedback=true,x=414,y=304,w=64,h=28,label="下一项",onClick=function() selectSample(index+1) end})
    page:SetScript("OnHide",function()
        if page.current then UI.getTooltip():HideFor(page.current.control) end
    end)
    page.selectSample=selectSample
    return page
end

local function attachPatterns(page)
    local views, tabs = {}, nil
    local stage = UI.createSurface(page, {x=0,y=88,w=480,h=246,bg="bgInput"})
    local names = {"Layers", "Rows"}
    local function selectPattern(i)
        tabs:Select(i)
        for n,view in pairs(views) do if n~=i then view:Hide() end end
        if not views[i] then
            views[i] = ns.patterns[names[i]](stage, "SoaringUIGallery", ns)
        else
            views[i]:Show()
        end
    end
    tabs = UI.createTabs(page, {x=0,y=40,width=128,items={"分层关闭","逐行浏览"},onChange=selectPattern})
    return selectPattern
end

local function build()
    win=UI.createWindow(UIParent,{name="SoaringUIGalleryFrame",w=700,h=438})
    ns.gallery=win
    local header=UI.createHeader(win.body,{
        title="SoaringUI    /    组件图鉴     v"..UI.version, leftWidth=440,
        onClose=function() win:Close() end,
    })
    win:BindDrag(header)
    local root=UI.createSurface(win.body,{
        x=0,y=header:GetHeight(),w=win.body:GetWidth(),h=win.body:GetHeight()-header:GetHeight(),
    })
    local pages={}
    local function page(i,title)
        local f=UI.createSurface(root,{x=174,y=16,w=510,h=356})
        pages[i]=f
        UI.createText(f,{x=0,y=0,w=480,h=24,text=title,style="title",color="accent"})
        return f
    end
    local function note(p,y,text)
        UI.createText(p,{x=0,y=y,w=480,h=20,text=text,style="caption"})
    end
    local p=page(1,"操作与选择    /    Controls")
    note(p,36,"按钮    Button")
    for i,v in ipairs({"primary","secondary","ghost","danger"}) do
        UI.createButton(p,{pressFeedback=true,x=(i-1)*108,y=62,w=96,h=28,label=({"创建队伍","刷新","取消","移除"})[i],variant=v})
    end
    note(p,112,"分段选择与下拉菜单    Tabs / Dropdown")
    UI.createTabs(p,{x=0,y=140,items={"全部","地下城","团队副本"}})
    UI.createDropdown(p,{x=286,y=140,items={"所有职责","坦克","治疗","输出"},value=1})
    note(p,192,"开关与筛选    Switch / Checkbox")
    UI.createSwitch(p,{x=0,y=220,label="自动刷新",value=true})
    UI.createCheckbox(p,{x=160,y=220,label="只看未满",value=true})
    UI.createCheckbox(p,{x=320,y=220,w=112,label="已收藏",variant="chip"})
    UI.createButton(p,{x=432,y=62,w=28,h=28,icon="refresh",iconOnly=true,pressFeedback=true,pulseOnClick=true})
    UI.createSlider(p,{x=0,y=280,value=65,w=280})
    p=page(2,"文本与搜索    /    Fields")
    UI.createInput(p,{x=0,y=56,w=238,h=26,icon="search",clearable=true,maxLetters=64,placeholder="搜索活动…"})
    UI.createInput(p,{x=256,y=56,placeholder="队伍名称"})
    UI.createTextArea(p,{x=0,y=112,w=456,h=104,maxLetters=240,maxBytes=720,multiline=true,placeholder="输入备注…"})
    local dot=p:CreateTexture(nil,"OVERLAY")
    dot:SetPoint("TOPLEFT",0,-252)
    dot:SetSize(5,5)
    UI.setFill(dot,"success")
    UI.createText(p,{x=11,y=242,w=129,h=24,style="caption",text="已同步",color="success"})
    p=page(3,"浮层与提示    /    Overlays")
    local toast=UI.createToast(p,{x=0,y=240,w=264})
    local dialog=UI.createDialog(root,{w=312,h=136,padding=16})
    local body=dialog.body
    UI.createText(body,{x=0,y=0,w=280,h=24,text="重置筛选",style="title",color="accentBright"})
    UI.createText(body,{x=0,y=24,w=280,h=44,text="将所有筛选条件恢复为默认值？",style="body",wrap=true})
    UI.createButton(body,{x=112,y=76,w=80,h=28,label="取消",onClick=function() dialog:Close() end})
    UI.createButton(body,{x=200,y=76,w=80,h=28,label="确定",variant="primary",onClick=function()
        if dialog:Close() then toast:Notify("已重置筛选") end
    end})
    local spinner=UI.createIcon(p,"refresh",{x=376,y=57,size=18,color="accent"})
    spinner:SetBusy(true)
    UI.createButton(p,{pressFeedback=true,x=0,y=52,w=108,h=28,label="打开对话框",onClick=function() dialog:Open() end})
    UI.createButton(p,{pressFeedback=true,x=120,y=52,w=108,h=28,label="消息提示",onClick=function() toast:Notify("已保存设置") end})
    local tip=UI.getTooltip()
    UI.createButton(p,{pressFeedback=true,x=240,y=52,w=108,h=28,label="悬停查看",
        onEnter=function(b) tip:Begin(b,{animate=true}); tip:AddTitle("自动刷新"); tip:AddLine("每 15 秒更新活动列表"); tip:Finish() end,
        onLeave=function(b) tip:HideFor(b) end})
    local menu=UI.createContextMenu(p,{colorMotion="row"})
    menu:AddItem({label="收藏",onClick=function() menu:Close(); toast:Notify("已收藏") end})
    menu:AddItem({label="移除",variant="menuItemDanger",onClick=function() menu:Close() end})
    UI.createButton(p,{pressFeedback=true,x=360,y=52,w=108,h=28,label="操作菜单",onClick=function() menu:Open({title="队伍操作",titleColor="textPrimary"}) end})
    p=page(4,"列表与表格    /    Data")
    local data={}
    for i=1,40 do data[i]={"队伍 "..i,i%5+1,10+i} end
    UI.createTable(p,{x=0,y=42,w=466,h=196,columns={"队伍","人数","等级"},items=data})
    local empty=UI.createSurface(p,{x=0,y=250,w=466,h=100})
    UI.addDivider(empty,"HORIZONTAL",{x=219,y=14,length=28,thickness=2,color="accentDim"})
    UI.createText(empty,{x=0,y=26,w=466,h=22,text="暂无活动",style="body",align="CENTER",color="textSecondary"})
    UI.createText(empty,{x=0,y=50,w=466,h=20,text="试试其他筛选条件",style="caption",align="CENTER",color="textFaint"})
    p=page(5,"魔兽专属    /    Warcraft")
    UI.createRoleCounts(p,{x=0,y=52,w=154,h=28}):SetCounts({TANK=1,HEALER=2,DAMAGER=7})
    UI.createClassIcon(p,{x=0,y=114,class="MAGE",interactive=true})
    UI.createClassText(p,{x=36,y=114,w=140,h=24,class="MAGE",text="法师 · 霜语"})
    UI.createItemIcon(p,{x=0,y=170,item=6948})
    UI.createQualityText(p,{x=44,y=170,w=160,h=32,quality=1,text="炉石"})
    UI.createMoney(p,{x=0,y=236,w=240,h=26,value=1283506,gold="金",silver="银",copper="铜"})
    p=page(6,"设计规范    /    Foundation")
    for i,key in ipairs({"bgInput","bgControl","segmentGold","accent","accentBright","success","warning","danger"}) do
        local y=32+i*32
        UI.createSurface(p,{x=0,y=y,w=72,h=22,bg=key,border="borderControl"})
        UI.createText(p,{x=88,y=y,w=260,h=22,text=key.."     #"..UI.hex(key)})
    end
    UI.addDivider(p,"HORIZONTAL",{x=0,y=324,length=360})
    p=page(7,"设置    /    Settings")
    local settings=UI.createSurface(p,{x=0,y=42,w=260,h=112,bg="bgToolbar",border="borderSubtle",padding=8})
    for i,label in ipairs({"显示小地图按钮","自动刷新","仅显示可加入的队伍"}) do
        UI.createSwitch(settings.content,{x=4,y=(i-1)*32,w=236,label=label,value=i~=3})
    end
    for i,k in ipairs({"user","usersThree","refresh","gearSix","plus","xRegular","pin","search","star"}) do
        UI.createIcon(p,k,{x=(i-1)*36,y=196,size=16,color="accent"})
    end
    local section=UI.createSurface(p,{x=0,y=238,w=312,h=94,bg="bgToolbar",border="borderSubtle",padding=8})
    UI.createText(section.content,{x=0,y=0,w=296,h=24,text="活动提醒",style="body",color="accentBright"})
    UI.createText(section.content,{x=0,y=24,w=296,h=18,text="队伍满员时显示提示。",style="caption",color="textMuted"})
    UI.createSwitch(section.content,{x=0,y=46,w=180,h=28,label="启用提醒",value=true})
    win.samples=attachSamples(page(8,"单项对照    /    Web Preview"))
    win.selectPattern=attachPatterns(page(9,"交互范例    /    Patterns"))
    win.nav=UI.createSidebar(root,{x=12,y=16,w=140,items={"操作与选择","文本与搜索","浮层与提示","列表与表格","魔兽专属","设计规范","设置与图标","单项对照","交互范例"},
        onChange=function(i)
            for n,f in ipairs(pages) do f:SetShown(n==i) end
            if i==8 and not win.samples.current then win.samples.selectSample(1) end
            if i==9 then win.selectPattern(win.requestedPattern or 1) end
        end})
    win.nav:Select(1)
    local footer=UI.createBar(root,{y=368,h=32,bg="bgFooter",padding=12})
    UI.createText(footer,{x=14,y=0,h=32,w=600,text="SoaringLabs     /     /sui   打开或关闭      ·      所有操作仅用于预览",style="caption"})
end
SLASH_SOARINGUIGALLERY1="/sui"
SlashCmdList.SOARINGUIGALLERY=function(arg)
    local key=(arg or ""):match("^%s*(.-)%s*$"):lower()
    if key~="" then
        if key=="layers" or key=="rows" then
            if not win then build() end
            win:Show()
            win.requestedPattern = key=="layers" and 1 or 2
            win.nav:Select(9)
            win.requestedPattern = nil
            return
        end
        for i,spec in ipairs(ns.samples) do
            if spec.id:lower()==key or spec.label==key then
                if not win then build() end
                win:Show()
                win.nav:Select(8)
                win.samples.selectSample(i)
                return
            end
        end
        print("SoaringUI · /sui Button  /sui Input  /sui Tabs  /sui Dropdown  /sui Tooltip  /sui Dialog  /sui Layers  /sui Rows")
    elseif not win then build()
    elseif win:IsShown() then win:Hide()
    else win:Show() end
end
