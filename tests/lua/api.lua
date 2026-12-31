-- A compatibility floor, intentionally independent of scripts/components.py.
-- Minor releases can add exports without weakening these checks.
dofile("tests/lua/mock.lua")
local globals={}
for k,v in pairs(_G) do globals[k]=v end
local loadUI=assert(loadfile("dist/SoaringUI/SoaringUI.lua"))
local ns={}
loadUI("ExampleHost",ns)
local UI=assert(ns.SoaringUI)
local version=assert(io.open("VERSION"))
assert(UI.version==version:read("*l") and UI.version:match("^1%."))
version:close()
assert(not ns.DS)
for k,v in pairs(_G) do assert(globals[k]==v,"Unexpected global change: "..k) end
for k,v in pairs(globals) do assert(_G[k]==v,"Missing global: "..k) end
local n=0
for name in ([[
    Bar Button Checkbox ClassIcon ClassText ContextMenu Dialog Drawer Dropdown
    Header Icon Input ItemIcon ListView Logo MinimapButton Money OverlayStack
    Popover QualityText RoleCounts RoleIcon RowPool ScrollArea Scrollbar
    SegmentedControl SelectTrigger Sidebar Slider SlidingSegments Surface Switch
    Table Tabs Text TextArea Toast Tooltip Window
]]):gmatch("%S+") do
    assert(type(UI["create"..name])=="function",name)
    n=n+1
end
for name in ([[
    addAccentBar addBorder addCornerTicks addDivider addFill appear classHex classRGB
    colorize disappear fade getTooltip hex raiseOverlay resolveColor rgba setFill
    isReducedMotion setReducedMotion setTextColor transition transitionDialog
]]):gmatch("%S+") do assert(type(UI[name])=="function",name) end
-- Freeze names and shapes. Theme values may be tuned without breaking hosts.
local tokens={
    color=[[
        accent accentBorder accentBright accentDim accentSoft accentTint
        bgColHead bgControl bgControlActive bgControlHover bgControlSubtle bgDropdown
        bgEmblem bgFooter bgFrame bgInput bgShadow bgTitlebar bgToolbar bgTooltip
        borderControl borderControlHover borderCorner borderDropdown borderFocus borderFrame
        borderRow borderRowPinned borderSubtle borderTooltip countText danger dangerBright
        dangerSoft delistedStatus delistedText dimMask ghostBorderHover ghostHover pinBg
        pinBgChecked pinBgHover pinBorder pinBorderRow pinIcon raidAvailable raidDefeated
        rowAccentFresh rowAccentHover rowAccentPinned rowBg rowDelisted rowFresh rowFreshHover
        rowHover rowPinned rowPinnedHover scrollThumb scrollThumbHover scrollTrack segmentGold
        segmentIdle segmentRim success successBg successBorder successBright successHover
        textDisabled textFaint textMuted textPrimary textSecondary tooltipRule transparent warning
    ]],
    type="body caption control meta micro partySize roleCount title",
    size="border controlMd controlSm detailIcon detailRow levelRange roleGap roleIcon roleSlot rowHeight scrollW",
    space="lg md sm xl xs",
    layout="header bar toolbar footer sidebar padding gap sectionTitle",
    motion=[[control menu panel refreshStop refreshTurn row segment tooltip press refreshPulse switch
        check slider dialog drawer toast notice exitFactor]],
    media="refresh usersThree gearSix xRegular plus user logo roleAtlas",
}
for group,names in pairs(tokens) do
    assert(type(UI[group])=="table",group)
    for name in names:gmatch("%S+") do
        local key=group.."."..name
        local value=assert(UI[group][name],key)
        if group=="color" then
            assert(type(value.hex)=="string" and #value.hex==6,key)
            for i=1,4 do assert(value[i]>=0 and value[i]<=1,key) end
        elseif group=="type" then
            assert(type(value.size)=="number" and UI.color[value.color],key)
        elseif group=="media" then
            assert(type(value)==(name=="roleAtlas" and "table" or "string"),key)
        else
            assert(type(value)=="number",key)
        end
    end
end
for _,host in ipairs({"RallyCall","LootBook"}) do
    local consumer={}
    loadUI(host,consumer)
    assert(consumer.DS==consumer.SoaringUI and consumer.DS~=UI)
end
print("PASS v1 public API floor",n,"constructors, helpers, tokens, host aliases and no new globals")
