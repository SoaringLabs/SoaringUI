-- Exercise each constructor in a fresh namespace with only its own dependencies.
local frames = dofile("tests/lua/mock.lua")
local ns, name = {}, arg[2]
assert(loadfile(arg[1]))("Standalone", ns)
local ui = ns.SoaringUI
local create = assert(ui["create"..name], name)
local function advance(dt)
    for _, f in ipairs(frames) do
        local visible = f
        while visible and visible:IsShown() do visible = visible:GetParent() end
        if not visible and f.OnUpdate then f:OnUpdate(dt) end
    end
end
local o = {w=240, h=84, width=60, items={"One","Two"}, labels={"A","B"},
    class="MAGE", role="TANK", interactive=true, quality=1, item=6948,
    logo=true, onSettings=function() end, clearable=true, text="Test"}
if name=="OverlayStack" then
    local stack = create(UIParent)
    assert(not ui.createSurface and not stack:Top() and not stack:Dismiss())
elseif name=="RowPool" then
    local pool = create(UIParent,{count=2,
        create=function(parent) return CreateFrame("Frame",nil,parent) end,
        bind=function(row,item) row.label=item end})
    pool:Update({"a","b","c"},2)
    assert(pool.rows[1].label=="b" and pool:Get(pool.rows[2])=="c")
    pool:Clear()
    assert(not pool:Get(pool.rows[2]))
elseif name=="Drawer" then
    local panel = create(UIParent,{w=240,h=84})
    panel:Open()
    advance(1)
    assert(panel.body and panel:IsOpen() and panel.face.point[4]==0)
    panel:OnKeyDown("ESCAPE")
    advance(1)
    assert(not panel:IsShown() and not ui.createOverlayStack)
elseif name=="Scrollbar" then
    local track = create(UIParent,{h=120,visible=4,total=10})
    assert(not ui.createScrollArea and track:GetValue()==0)
    track:Wheel(-1)
    assert(track:GetValue()==1)
elseif name=="Icon" then
    assert(create(UIParent,"check",{}))
    assert(not pcall(create,UIParent,"refresh",{}))
elseif name=="MinimapButton" then
    assert(ui.createLogo and ui.media.usersThree and ui.media.logo==ui.media.usersThree)
    local mini = assert(create())
    assert(mini.icon.texture==ui.media.usersThree)
elseif name=="Tooltip" then
    assert(not ui.createButton and not ui.createPopover)
    local tip = assert(create())
    local owner = ui.createSurface(UIParent, {w=80, h=24})
    tip:Begin(owner, {anchor="RIGHT"})
    tip:AddTitle("Title")
    tip:AddDivider()
    tip:AddLine("Detail", "textSecondary", {wrap=true})
    tip:AddColumns({{at=0, width=80}, {at=0.5, width=60, align="RIGHT"}}, {"Left", "Right"})
    tip:Finish()
    assert(tip:IsShown() and tip:IsOwned(owner))
    tip:HideFor(owner)
    assert(not tip:IsShown() and not tip:IsOwned(owner))
    assert(ui.getTooltip() == ui.getTooltip())
elseif name=="Logo" then
    assert(ui.media.usersThree and ui.media.logo==ui.media.usersThree)
    local logo = assert(create(UIParent,16))
    assert(logo.texture==ui.media.usersThree)
else
    if name=="Table" then o.columns={"Title"}; o.items={{"One"}} end
    local widget = assert(create(UIParent,o))
    if name=="Dialog" then
        assert(not ui.createWindow and not ui.createButton and not ui.createPopover)
        widget:Open()
        assert(widget:Close())
    elseif name=="ContextMenu" then
        assert(not ui.createPopover and not ui.createDialog)
        local clicks = 0
        widget:AddItem({label="Action", hasMeta=true, onClick=function() clicks=clicks+1 end})
        widget:Open({title="Menu", atCursor=false})
        assert(widget:IsOpen() and widget:IsShown())
        widget.items[1]:OnClick()
        assert(clicks==1)
        widget:OnKeyDown("ESCAPE")
        assert(not widget:IsOpen())
        widget.items[1]:OnClick()
        assert(clicks==1)
        advance(1)
        assert(not widget:IsShown())
        widget:Open({title="Menu 2", atCursor=false})
        assert(widget:IsOpen())
        widget._outside:OnEvent("GLOBAL_MOUSE_DOWN")
        assert(not widget:IsOpen())
        advance(1)
        assert(not widget:IsShown())
        widget:Open({title="Menu 3", atCursor=false})
        widget:Close()
        assert(not widget:IsOpen())
        advance(1)
        assert(not widget:IsShown())
    elseif name=="Popover" then
        assert(not ui.createContextMenu and not ui.createDropdown and not ui.createButton)
        widget:Open()
        assert(widget:IsOpen() and widget:IsShown())
        widget.over = true
        widget._outside:OnEvent("GLOBAL_MOUSE_DOWN")
        assert(widget:IsOpen())
        widget.over = false
        widget._outside:OnEvent("GLOBAL_MOUSE_DOWN")
        assert(not widget:IsOpen())
        advance(1)
        assert(not widget:IsShown())
        widget:SetOpen(true, true)
        assert(widget:IsOpen() and widget:IsShown())
        widget:OnKeyDown("ESCAPE")
        assert(not widget:IsOpen())
        advance(1)
        assert(not widget:IsShown())
        widget:Open()
        widget:Close()
        assert(not widget:IsOpen())
        advance(1)
        assert(not widget:IsShown())
    elseif name=="Checkbox" then
        assert(not ui.createSwitch and not ui.createButton)
        assert(not widget:GetValue())
        widget:OnClick()
        assert(widget:GetValue())
        local changes = 0
        local chip = assert(create(UIParent, {variant="chip", label="Filter", onChange=function(v)
            changes = changes + 1
            assert(v == (changes == 1))
        end}))
        assert(not chip:GetValue())
        chip:OnEnter()
        chip:OnClick()
        assert(chip:GetValue() and changes==1)
        chip:OnLeave()
        chip:OnClick()
        assert(not chip:GetValue() and changes==2)
        chip:SetValue(true, true)
        assert(chip:GetValue() and changes==2)
    elseif name=="Dropdown" then
        assert(not ui.createContextMenu and not ui.createDialog)
        widget:OnClick()
        assert(widget.menu:IsOpen() and widget.menu:IsShown())
        widget.menu.rows[2]:OnClick()
        assert(widget:GetValue()==2 and not widget.menu:IsOpen() and widget.caption:GetText()=="Two")
        advance(1)
        assert(not widget.menu:IsShown())
        widget:OnClick()
        assert(widget.menu:IsOpen())
        widget.menu:OnKeyDown("ESCAPE")
        assert(not widget.menu:IsOpen())
        local built = 0
        local custom = assert(create(UIParent, {w=140, menuWidth=180, menuHeight=60,
            buildContent=function(body) built=built+1; assert(body:GetWidth()==180) end}))
        custom:OnClick()
        assert(custom.menu:IsOpen() and built==1)
        custom.menu._outside:OnEvent("GLOBAL_MOUSE_DOWN")
        assert(not custom.menu:IsOpen())
    elseif name=="Input" then
        assert(not ui.createTextArea and not ui.createPopover)
        local changed, submitted, escaped = 0, nil, nil
        local field = assert(create(UIParent, {w=200, h=26, icon="search", clearable=true, placeholder="Find",
            onChange=function() changed=changed+1 end,
            onSubmit=function(v) submitted=v end,
            onEscape=function(e) escaped=e end}))
        assert(field.placeholder:IsShown() and not field.clearBtn:IsShown())
        field:SetValue("hello")
        assert(field:GetValue()=="hello" and changed==1 and not field.placeholder:IsShown() and field.clearBtn:IsShown())
        field:SetFocus()
        assert(field.edit.focused)
        field.edit:OnEnterPressed()
        assert(not field.edit.focused and submitted=="hello")
        field:SetFocus()
        field.edit:OnEscapePressed()
        assert(not field.edit.focused and escaped==field.edit)
        field.clearBtn:OnClick()
        assert(field:GetValue()=="" and field.edit.focused and changed==2 and field.placeholder:IsShown())
    elseif name=="Header" then
        assert(not ui.createBar and not ui.createWindow)
        local closed, opened = 0, 0
        local header = assert(create(UIParent, {w=320, title="App", subtitle="Sub", logo=true,
            onClose=function() closed=closed+1 end, onSettings=function() opened=opened+1 end}))
        assert(header.title:GetText()=="App" and header.subtitle:GetText()=="Sub")
        assert(header.logo.texture==ui.media.usersThree and header.settings.icon.mask.texture==ui.media.gearSix)
        header.close:OnClick()
        header.settings:OnClick()
        assert(closed==1 and opened==1)
    elseif name=="Table" then
        assert(ui.createListView and ui.createScrollArea and not ui.createSidebar)
        widget:Sort(1)
    elseif name=="Switch" then
        assert(not ui.createIcon and not ui.createCheckbox)
    end
end
