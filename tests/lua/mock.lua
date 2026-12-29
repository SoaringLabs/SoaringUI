local frames={}
local methods={}
function methods:SetValue(v) self.value=v; if self.OnValueChanged then self:OnValueChanged(v) end end
function methods:IsMouseOver() return self.over end
function methods:SetClipsChildren(v) self.clipsChildren=v end
function methods:SetScale(v) self.scale=v end
function methods:GetScale() return self.scale or 1 end
function methods:GetAlpha() return self.alpha or 1 end
function methods:SetAlpha(v) assert(v>=0 and v<=1);self.alpha=v end
function methods:HookScript(k,hook)
    local old=self[k]
    self[k]=function(...) if old then old(...) end; hook(...) end
end
for word in ([[SetPoint ClearAllPoints SetAllPoints SetSize SetWidth SetFrameStrata
    SetOrientation SetMinMaxValues SetValueStep SetObeyStepOnDrag SetThumbTexture SetClampedToScreen SetMovable SetColorTexture SetJustifyH SetJustifyV SetTexture SetTexCoord SetWordWrap SetFont SetFontObject
    SetTextColor SetSpacing SetMaxLines SetEnabled EnableMouse EnableMouseWheel RegisterForDrag RegisterForClicks
    SetMultiLine SetMaxBytes SetFocus SetAutoFocus SetMaxLetters ClearFocus SetNormalTexture SetHighlightTexture SetScrollChild
    RegisterEvent UnregisterEvent AddLine SetOwner SetText StartMoving StopMovingOrSizing]]):gmatch("%S+") do
    methods[word]=function() end
end
function methods:RegisterEvent(name) self.events[name]=true end
function methods:UnregisterEvent(name) self.events[name]=nil end
function methods:IsMovable() return self.movable end
function methods:SetFocus()
    if self.focused then return end
    self.focused=true
    if self.OnEditFocusGained then self:OnEditFocusGained() end
end
function methods:ClearFocus()
    if not self.focused then return end
    self.focused=false
    if self.OnEditFocusLost then self:OnEditFocusLost() end
end
function methods:SetMovable(value) self.movable=value end
function methods:SetClampedToScreen(value) self.clamped=value end
function methods:RegisterForDrag(button) self.dragButton=button end
function methods:StartMoving() self.moving=true end
function methods:StopMovingOrSizing() self.moving=false end
function methods:SetPropagateKeyboardInput(value) self.propagate=value end
function methods:EnableMouse(enabled) self.mouseEnabled=enabled end
function methods:SetTextColor(r,g,b) self.textColor=table.concat({r,g,b},",") end
function methods:SetText(v)
    local previous=self.text or ""
    self.text=v
    -- The first open must also work when an unchanged empty edit emits no event.
    if self.OnTextChanged and not (self.multiLine and previous=="" and v=="") then self:OnTextChanged() end
end
function methods:GetText() return self.text end
function methods:SetMultiLine(value) self.multiLine=value end
function methods:SetMaxLetters(value) self.maxLetters=value end
function methods:SetMaxBytes(value) self.maxBytes=value end
function methods:SetScript(k,f) self[k]=f end
function methods:SetFrameStrata(strata) self.strata=strata end
function methods:GetFrameStrata()
    return self.strata or (self.parent and self.parent:GetFrameStrata()) or "MEDIUM"
end
function methods:SetFrameLevel(level) self.level=level end
function methods:GetFrameLevel()
    return self.level or (self.parent and self.parent:GetFrameLevel()+1) or 0
end
function methods:SetJustifyH(align) self.align=align end
function methods:SetJustifyV(align) self.valign=align end
function methods:SetFont(_,size) self.fontSize=size end
function methods:SetColorTexture(r,g,b,a) self.fill=table.concat({r,g,b,a},",") end
function CreateColor(...) return {...} end
function methods:SetGradient(dir,left,right) self.gradient={dir,left,right} end
function methods:SetAllPoints(target) self.allPoints=target or self.parent end
function methods:SetPoint(...) self.point={...} end
function methods:ClearAllPoints() self.point=nil end
function methods:SetSize(w,h) self.w,self.h=w,h end
function methods:SetWidth(w) self.w=w end
function methods:GetWidth() return self.w or 160 end
function methods:GetStringWidth() return #(self.text or "")*5 end
function methods:SetWordWrap(value) self.wrap=value end
function methods:SetMaxLines(value) self.maxLines=value end
function methods:GetLineHeight() return self.lineHeight or self.fontSize end
function methods:GetStringHeight() return 15 end
function methods:GetEffectiveScale() return 1 end
function methods:GetLeft() return self.left or 10 end
function methods:GetRight() return self:GetLeft()+self:GetWidth() end
function methods:GetTop() return self.top or 500 end
function methods:GetBottom() return self:GetTop()-self:GetHeight() end
function methods:SetParent(p) self.parent=p end
function methods:GetParent() return self.parent end
function methods:SetThickness(v) assert(v>0); self.thickness=v end
function methods:SetStartPoint(...) self.startPoint={...} end
function methods:SetEndPoint(...) self.endPoint={...} end
function methods:SetDesaturated(v) self.desaturated=v end
function methods:SetAtlas(atlas) self.atlas=atlas end
function methods:SetRotation(angle) self.rotation=angle end
function methods:SetVertexColor(r,g,b,a) self.tint={r,g,b,a} end
function methods:SetTexCoord(...) self.coords={...} end
function methods:SetTexture(path) self.texture=path end
function methods:SetHeight(h) self.h=h end
function methods:GetHeight() return self.h or 432 end
function methods:IsOwned() return false end
function methods:SetVerticalScroll(v) self.scroll=v end
function methods:GetVerticalScroll() return self.scroll or 0 end
function methods:Hide()
    if not self.shown then return end
    self.shown=false
    if self.OnHide then self:OnHide() end
end
function methods:Show()
    if self.shown then return end
    self.shown=true
    if self.OnShow then self:OnShow() end
end
function methods:SetShown(v) if v then self:Show() else self:Hide() end end
function methods:IsShown() return self.shown end
function CreateFrame(kind,name,parent)
    local o=setmetatable({kind=kind,parent=parent,name=name,shown=true,events={}},{__index=methods})
    frames[#frames+1]=o
    return o
end
function methods:CreateLine() return CreateFrame("Line",nil,self) end
function methods:CreateTexture() return CreateFrame("Texture",nil,self) end
function methods:CreateFontString() return CreateFrame("Font",nil,self) end
UISpecialFrames,SlashCmdList,RAID_CLASS_COLORS,LOCALIZED_CLASS_NAMES_MALE={},{},{},{MAGE="法师",DRUID="德鲁伊",PRIEST="牧师"}
Minimap,UIParent,GameTooltip=CreateFrame(),CreateFrame(),CreateFrame()
UIParent:SetSize(1440,900)
local displayHeight=2160
function GetPhysicalScreenSize() return displayHeight*16/9,displayHeight end
function methods:GetUnboundedStringWidth() return self.naturalWidth or self:GetStringWidth() end
RAID_CLASS_COLORS.MAGE={colorStr="ff69ccf0"}
RAID_CLASS_COLORS.DRUID={colorStr="ffff7d0a"}
RAID_CLASS_COLORS.PRIEST={colorStr="ffffffff"}
function GetTime() return 0 end
C_Item={GetItemInfoInstant=function() return 6948,nil,nil,nil,134400 end,GetItemInfo=function() return "炉石","item:6948",1 end}
function InCombatLockdown() return false end
return frames
