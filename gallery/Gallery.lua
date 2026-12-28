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

local function build()
    win=UI.createWindow(UIParent,{name="SoaringUIGalleryFrame",w=700,h=438,title="SoaringUI    /    组件图鉴     v"..UI.version})
    ns.gallery=win
    local root=win.body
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
    note(p,192,"开关与筛选    Switch / Checkbox / ToggleChip")
    UI.createSwitch(p,{x=0,y=220,label="自动刷新",value=true})
    UI.createCheckbox(p,{x=160,y=220,label="只看未满",value=true})
    local chip
    chip=UI.createToggleChip(p,{x=320,y=220,label="已收藏",onClick=function() chip:SetChecked(not chip:GetChecked()) end})
    UI.createSlider(p,{x=0,y=280,value=65,w=280})
    p=page(2,"文本与搜索    /    Fields")
    UI.createSearchBox(p,{x=0,y=56,placeholder="搜索活动…"})
    UI.createInput(p,{x=256,y=56,placeholder="队伍名称"})
    UI.createTextArea(p,{x=0,y=112,w=456,h=104,maxLetters=240,maxBytes=720,multiline=true,placeholder="输入备注…"})
    UI.createStatusBadge(p,{x=0,y=242}):SetStatus("已同步","success")
    p=page(3,"浮层与提示    /    Overlays")
    local toast=UI.createToast(p,{x=0,y=240,w=264})
    local dialog=UI.createDialog(root,{title="重置筛选",message="将所有筛选条件恢复为默认值？",
        onConfirm=function() toast:Notify("已重置筛选") end})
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
    local empty=UI.createEmptyState(p,{x=0,y=250,w=466,h=100})
    empty:SetMessage("暂无活动","试试其他筛选条件")
    empty:Show()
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
    p=page(7,"设置    /    Settings")
    UI.createSettingsPanel(p,{x=0,y=42,items={"显示小地图按钮","自动刷新","仅显示可加入的队伍"},values={true,true,false}})
    for i,k in ipairs({"user","usersThree","refresh","gearSix","plus","xRegular","pin","search","star"}) do
        UI.createIcon(p,k,{x=(i-1)*36,y=196,size=16,color="accent"})
    end
    win.samples=attachSamples(page(8,"单项对照    /    Web Preview"))
    win.nav=UI.createSidebar(root,{x=12,y=16,w=140,items={"操作与选择","文本与搜索","浮层与提示","列表与表格","魔兽专属","设计规范","设置与图标","单项对照"},
        onChange=function(i)
            for n,f in ipairs(pages) do f:SetShown(n==i) end
            if i==8 and not win.samples.current then win.samples.selectSample(1) end
        end})
    win.nav:Select(1)
    local footer=UI.createFooter(root,{y=368,h=32})
    UI.createText(footer,{x=14,y=0,h=32,w=600,text="SoaringLabs     /     /sui   打开或关闭      ·      所有操作仅用于预览",style="caption"})
end
SLASH_SOARINGUIGALLERY1="/sui"
SlashCmdList.SOARINGUIGALLERY=function(arg)
    local key=(arg or ""):match("^%s*(.-)%s*$"):lower()
    if key~="" then
        for i,spec in ipairs(ns.samples) do
            if spec.id:lower()==key or spec.label==key then
                if not win then build() end
                win:Show()
                win.nav:Select(8)
                win.samples.selectSample(i)
                return
            end
        end
        print("SoaringUI · /sui Button  /sui SearchBox  /sui Tabs  /sui Dropdown  /sui Tooltip  /sui Dialog")
    elseif not win then build()
    elseif win:IsShown() then win:Hide()
    else win:Show() end
end
