local _, ns = ...
local UI = ns.SoaringUI
local window = UI.createWindow(UIParent, {
    name="SoaringStarterWindow", w=360, h=156,
})
local header = UI.createHeader(window.body, {
    title="我的插件", onClose=function() window:Close() end,
})
window:BindDrag(header)
local footer = UI.createBar(window.body, {
    y=window.body:GetHeight()-UI.layout.footer, h=UI.layout.footer,
    bg="bgFooter", padding=12, rightWidth=120,
})
local status = UI.createText(footer.left, {style="caption",color="textMuted",text="准备就绪"})
status:SetAllPoints(footer.left)
local version = UI.createText(footer.right, {
    style="caption",align="RIGHT",color="textFaint",text="SoaringUI "..UI.version,
})
version:SetAllPoints(footer.right)
local count = 0
UI.createButton(window.body, {
    x=16, y=header:GetHeight()+16, w=112, h=28, label="记录一次", variant="primary",
    onClick=function()
        count=count+1
        status:SetText("已记录 "..count.." 次")
    end,
})
window:Hide()

SLASH_SOARINGSTARTER1="/suistart"
SlashCmdList.SOARINGSTARTER=function()
    window:SetShown(not window:IsShown())
end
