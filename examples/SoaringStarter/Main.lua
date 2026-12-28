local _, ns = ...
local UI = ns.SoaringUI
local window = UI.createAppWindow(UIParent, {
    name="SoaringStarterWindow", w=360, h=156,
    header={title="我的插件", logo=true},
    footer={rightText="SoaringUI "..UI.version},
})
local count = 0
window.footer:SetLeftText("准备就绪")
UI.createButton(window.content, {
    x=16, y=16, w=112, h=28, label="记录一次", variant="primary",
    onClick=function()
        count=count+1
        window.footer:SetLeftText("已记录 "..count.." 次")
    end,
})
window:Hide()

SLASH_SOARINGSTARTER1="/suistart"
SlashCmdList.SOARINGSTARTER=function()
    window:SetShown(not window:IsShown())
end
