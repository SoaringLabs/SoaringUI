local _, ns = ...
local UI = ns.SoaringUI
local root = UI.createSurface(UIParent, {w=456, h=224, bg="bgFrame", border="borderFrame"})
root:SetPoint("CENTER")
local stack = UI.createOverlayStack(root)
local drawer = UI.createDrawer(root, {stack=stack, w=208, padding=16})
local dialog = UI.createDialog(root, {stack=stack, w=288, h=136, padding=16, closeOnBackdrop=true})

UI.createText(root, {x=16, y=12, w=200, h=24, text="队伍招募", style="title", color="accentBright"})
UI.createText(root, {x=16, y=42, w=200, h=20, text="地下城 · 3 支队伍", color="textMuted"})
for i, name in ipairs({"黑石深渊", "通灵学院", "斯坦索姆"}) do
    local row = UI.createSurface(root, {x=16, y=68+(i-1)*30, w=212, h=29, bg="bgToolbar"})
    UI.createText(row, {x=10, y=0, w=128, h=29, text=name})
    UI.createText(row, {x=142, y=0, w=60, h=29, align="RIGHT", text=(5-i).." / 5", color="textMuted"})
end
UI.createButton(root, {x=16, y=180, w=96, h=28, label="招募设置",
    onClick=function() drawer:SetOpen(not drawer:IsOpen()) end,
})
local body = drawer.body
UI.createText(body, {x=0, y=0, w=140, h=24, text="招募设置", style="title", color="accentBright"})
UI.createButton(body, {x=152, y=0, w=24, h=24, icon="close", iconOnly=true, variant="ghost",
    onClick=function() drawer:Close() end,
})
local refresh = UI.createSwitch(body, {x=0, y=40, w=168, h=28, label="自动刷新", value=true})
local alert = UI.createSwitch(body, {x=0, y=76, w=168, h=28, label="满员提醒", value=true})
UI.createButton(body, {x=0, y=164, w=104, h=28, label="恢复默认",
    onClick=function() dialog:Open() end,
})

UI.createText(dialog.body, {x=0, y=0, w=256, h=24, text="恢复默认设置", style="title", color="accentBright"})
UI.createText(dialog.body, {x=0, y=26, w=256, h=32, text="保留自动刷新，关闭满员提醒？"})
UI.createButton(dialog.body, {x=88, y=76, w=80, h=28, label="取消",
    onClick=function() dialog:Close() end,
})
UI.createButton(dialog.body, {x=176, y=76, w=80, h=28, label="确定", variant="primary",
    onClick=function()
        if not dialog:Close() then return end
        refresh:SetValue(true)
        alert:SetValue(false)
    end,
})
drawer:Open(true)
return root
